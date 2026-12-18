"""Rate limits on failed attempts (Michael, 2026-12-18).

Only failures count - a wrong invite code, a wrong password - never normal
use. A pub's customers usually share one IP on its Wi-Fi, and fifty people
joining with the right code must never lock each other out; someone guessing
codes or passwords racks up failures fast.

Each attempt is counted *before* the database is checked and forgiven if it
turns out to be right, so a burst of simultaneous guesses can't all slip
past the limit.

Counts live in memory: fine while the backend runs as one Railway instance.
With more instances each keeps its own count (limits get looser, never
wrong); move to Redis/Postgres if that ever matters.
"""
import ipaddress
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request

TOO_MANY = "Too many tries. Wait a few minutes and try again."
SWEEP_EVERY = 500  # failures between sweeps of expired keys
MAX_KEY_LENGTH = 320


class FailureLimiter:
    """At most `limit` failures per key in any `window` seconds. A key of
    None (no usable client address) is never limited."""

    def __init__(self, name: str, limit: int, window: int):
        self.name = name
        self.limit = limit
        self.window = window
        self._hits: dict[str, deque] = defaultdict(deque)
        self._since_sweep = 0

    def _key(self, key):
        return None if key is None else str(key)[:MAX_KEY_LENGTH]

    def _prune(self, key: str, now: float) -> deque:
        hits = self._hits.get(key)
        if hits is None:
            return deque()
        while hits and now - hits[0] >= self.window:
            hits.popleft()
        if not hits:
            del self._hits[key]
        return hits

    def _sweep(self, now: float) -> None:
        for key in list(self._hits):
            self._prune(key, now)

    def retry_after(self, key) -> int:
        """Seconds until `key` may try again; 0 if it isn't limited."""
        key = self._key(key)
        if key is None:
            return 0
        now = time.monotonic()
        hits = self._prune(key, now)
        if len(hits) < self.limit:
            return 0
        return max(1, int(self.window - (now - hits[0])) + 1)

    def record_failure(self, key) -> None:
        key = self._key(key)
        if key is None:
            return
        now = time.monotonic()
        self._prune(key, now)
        self._hits[key].append(now)
        self._since_sweep += 1
        if self._since_sweep >= SWEEP_EVERY:
            self._since_sweep = 0
            self._sweep(now)

    def count(self, key) -> int:
        key = self._key(key)
        return 0 if key is None else len(self._prune(key, time.monotonic()))

    def forgive_one(self, key) -> None:
        """Take back the attempt counted before checking - it was right."""
        key = self._key(key)
        hits = self._hits.get(key) if key is not None else None
        if hits:
            hits.pop()
            if not hits:
                del self._hits[key]

    def clear(self, key=None) -> None:
        if key is None:
            self._hits.clear()
        else:
            self._hits.pop(self._key(key), None)

    def check(self, key) -> None:
        """Raise 429 if `key` has failed too often. The app shows its own
        "Too many tries" message for any 429."""
        wait = self.retry_after(key)
        if wait:
            raise HTTPException(status_code=429, detail=TOO_MANY, headers={"Retry-After": str(wait)})

    def attempt(self, key) -> None:
        """check() then count this attempt as a failure; call forgive_one()
        if it succeeds."""
        self.check(key)
        self.record_failure(key)


def client_ip(request: Request):
    """The caller's public IP, or None when there isn't a usable one.

    Prefers X-Real-IP (set by Railway's edge), then the last X-Forwarded-For
    entry (the hop the proxy appended), then the socket address. Anything
    that isn't a public internet address - a private, internal, carrier-NAT
    or malformed value - returns None, which turns the per-IP limits off for
    that request rather than lumping every user into one shared bucket.
    IPv6 addresses are grouped by /64, since one connection gets a whole /64.
    """
    candidates = [request.headers.get("x-real-ip", "")]
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        candidates.append(forwarded.split(",")[-1])
    if request.client:
        candidates.append(request.client.host)
    for raw in candidates:
        raw = (raw or "").strip()
        if not raw:
            continue
        try:
            ip = ipaddress.ip_address(raw)
        except ValueError:
            return None
        if ip.version == 6 and ip.ipv4_mapped:
            ip = ip.ipv4_mapped
        if not ip.is_global:
            return None
        if ip.version == 6:
            return str(ipaddress.ip_network(f"{ip}/64", strict=False))
        return str(ip)
    return None


# Wrong invite codes per IP, across the preview, the landing page and
# joining by code. Generous for typos; a guesser hits it in seconds.
invite_misses = FailureLimiter("invite_misses", limit=30, window=15 * 60)

# Wrong passwords. Per account from one IP is tight (one source guessing);
# per account from anywhere is loose, so nobody can lock someone else out
# just by knowing their email; per IP across accounts stops spraying.
login_failures_by_email_ip = FailureLimiter("login_failures_by_email_ip", limit=10, window=15 * 60)
login_failures_by_email = FailureLimiter("login_failures_by_email", limit=100, window=60 * 60)
login_failures_by_ip = FailureLimiter("login_failures_by_ip", limit=50, window=15 * 60)

ALL_LIMITERS = (invite_misses, login_failures_by_email_ip, login_failures_by_email, login_failures_by_ip)


def email_ip_key(email: str, ip):
    return None if ip is None else f"{email}|{ip}"


def clear_login_failures(email: str) -> None:
    """After a password reset proves the person owns the email."""
    login_failures_by_email.clear(email)
    prefix = f"{email}|"
    for key in [k for k in login_failures_by_email_ip._hits if k.startswith(prefix)]:
        login_failures_by_email_ip.clear(key)


def clear_all() -> None:
    for limiter in ALL_LIMITERS:
        limiter.clear()
