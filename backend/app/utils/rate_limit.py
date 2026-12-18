"""Rate limits on failed attempts (Michael, 2026-12-18).

Only failures count - a wrong invite code, a wrong password - never normal
use. A pub's customers usually share one IP on its Wi-Fi, and fifty people
joining with the right code must never lock each other out; someone guessing
codes or passwords racks up failures fast.

Counts live in memory: fine while the backend runs as one Railway instance.
With more instances each keeps its own count (limits get looser, never
wrong); move to Redis/Postgres if that ever matters.
"""
import time
from collections import defaultdict, deque

from fastapi import HTTPException, Request


class FailureLimiter:
    """At most `limit` failures per key in any `window` seconds."""

    def __init__(self, name: str, limit: int, window: int):
        self.name = name
        self.limit = limit
        self.window = window
        self._hits: dict[str, deque] = defaultdict(deque)

    def _prune(self, key: str, now: float) -> deque:
        hits = self._hits[key]
        while hits and now - hits[0] >= self.window:
            hits.popleft()
        if not hits:
            self._hits.pop(key, None)
        return hits

    def retry_after(self, key: str) -> int:
        """Seconds until `key` may try again; 0 if it isn't limited."""
        now = time.monotonic()
        hits = self._prune(key, now)
        if len(hits) < self.limit:
            return 0
        return max(1, int(self.window - (now - hits[0])) + 1)

    def record_failure(self, key: str) -> None:
        now = time.monotonic()
        self._prune(key, now)
        self._hits[key].append(now)

    def clear(self, key: str | None = None) -> None:
        if key is None:
            self._hits.clear()
        else:
            self._hits.pop(key, None)

    def check(self, key: str) -> None:
        """Raise 429 if `key` has failed too often. The app shows its own
        "Too many tries" message for any 429."""
        wait = self.retry_after(key)
        if wait:
            raise HTTPException(
                status_code=429,
                detail="Too many tries. Wait a few minutes and try again.",
                headers={"Retry-After": str(wait)},
            )


def client_ip(request: Request) -> str:
    """The caller's IP. Railway's proxy appends the address it saw to
    X-Forwarded-For, so the last entry is the one the client can't forge."""
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        last = forwarded.split(",")[-1].strip()
        if last:
            return last
    return request.client.host if request.client else "unknown"


# Wrong invite codes per IP, across the preview, the landing page and
# joining by code. Generous for typos; a guesser hits it in seconds.
invite_misses = FailureLimiter("invite_misses", limit=30, window=15 * 60)

# Wrong passwords per account, and per IP across all accounts.
login_failures_by_email = FailureLimiter("login_failures_by_email", limit=10, window=15 * 60)
login_failures_by_ip = FailureLimiter("login_failures_by_ip", limit=50, window=15 * 60)

ALL_LIMITERS = (invite_misses, login_failures_by_email, login_failures_by_ip)


def clear_all() -> None:
    for limiter in ALL_LIMITERS:
        limiter.clear()
