"""Profile photo URLs and checks (Michael, 2026-12-17).

A photo is served at /users/{id}/avatar/{version}-{signature}. The version
is the upload time, so a new photo gets a new URL and phones can cache each
one forever. The signature (an HMAC with SECRET_KEY) means a URL can only
come from the API - nobody can walk user ids to collect photos - while the
image itself needs no auth header, which React Native's Image can't send
reliably.
"""
import hashlib
import hmac
import os
from datetime import datetime
from typing import Optional

MAX_AVATAR_BYTES = 512 * 1024
_SIGNATURES = (
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"\x89PNG\r\n\x1a\n", "image/png"),
)


def _version(updated_at: datetime) -> int:
    return int(updated_at.timestamp())


def _signature(user_id: int, version: int) -> str:
    key = (os.getenv("SECRET_KEY") or "").encode()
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
    return expected is not None and hmac.compare_digest(expected, token)


def image_type(data: bytes) -> Optional[str]:
    """'image/jpeg' / 'image/png' from the file's first bytes, else None."""
    for magic, content_type in _SIGNATURES:
        if data.startswith(magic):
            return content_type
    return None
