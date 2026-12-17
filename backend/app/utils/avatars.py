"""Profile photo URLs and checks (Michael, 2026-12-17).

A photo is served at /users/{id}/avatar/{version}-{signature}. The version
is the upload time, so a new photo gets a new URL and phones can cache each
one. The signature (an HMAC with SECRET_KEY) means a URL can only come
from the API: someone who isn't signed in can't walk user ids to collect
photos. A signed-in user gets the URL wherever they'd already see that
user's name (GET /users/{id}, leaderboards). The image itself needs no auth
header, which React Native's Image can't send reliably.
"""
import hashlib
import hmac
import os
from datetime import datetime
from typing import Optional

MAX_AVATAR_BYTES = 512 * 1024
# base64 is 4 characters per 3 bytes; checked before decoding.
MAX_AVATAR_BASE64 = (MAX_AVATAR_BYTES + 2) // 3 * 4
_SIGNATURES = (
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"\x89PNG\r\n\x1a\n", "image/png"),
)


def _version(updated_at: datetime) -> int:
    # Milliseconds, so two uploads in the same second still get new URLs.
    return int(updated_at.timestamp() * 1000)


def _signature(user_id: int, version: int) -> str:
    secret = os.getenv("SECRET_KEY")
    if not secret:
        raise RuntimeError("SECRET_KEY is not set")  # never sign with an empty key
    key = secret.encode()
    return hmac.new(key, f"avatar:{user_id}:{version}".encode(), hashlib.sha256).hexdigest()[:32]


def avatar_token(user_id: int, updated_at: Optional[datetime]) -> Optional[str]:
    if updated_at is None:
        return None
    version = _version(updated_at)
    return f"{version}-{_signature(user_id, version)}"


def avatar_url(user_id: int, updated_at: Optional[datetime]) -> Optional[str]:
    token = avatar_token(user_id, updated_at)
    return f"/users/{user_id}/avatar/{token}" if token else None


def token_matches(user_id: int, updated_at: Optional[datetime], token: str) -> bool:
    expected = avatar_token(user_id, updated_at)
    if expected is None or not token.isascii():
        return False
    return hmac.compare_digest(expected.encode(), token.encode())


def image_type(data: bytes) -> Optional[str]:
    """'image/jpeg' / 'image/png' from the file's first bytes, else None."""
    for magic, content_type in _SIGNATURES:
        if data.startswith(magic):
            return content_type
    return None
