"""Profile photo and pool picture URLs and checks (Michael, 2026-12-17;
pool pictures 2027-01-01).

A photo is served at /users/{id}/avatar/{version}-{signature}. The version
is the upload time, so a new photo gets a new URL and phones can cache each
one. The signature (an HMAC with SECRET_KEY) means a URL can only come
from the API: someone who isn't signed in can't walk user ids to collect
photos. A signed-in user gets the URL wherever they'd already see that
user's name (GET /users/{id}, leaderboards). The image itself needs no auth
header, which React Native's Image can't send reliably.

Pool pictures work the same way at /pools/{id}/image/{version}-{signature},
signed under a different label so an avatar token never opens a pool picture.
"""
import base64
import binascii
import hashlib
import hmac
import os
from datetime import datetime
from typing import Optional, Tuple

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


def _signature(label: str, owner_id: int, version: int) -> str:
    secret = os.getenv("SECRET_KEY")
    if not secret:
        raise RuntimeError("SECRET_KEY is not set")  # never sign with an empty key
    key = secret.encode()
    return hmac.new(key, f"{label}:{owner_id}:{version}".encode(), hashlib.sha256).hexdigest()[:32]


def _token(label: str, owner_id: int, updated_at: Optional[datetime]) -> Optional[str]:
    if updated_at is None:
        return None
    version = _version(updated_at)
    return f"{version}-{_signature(label, owner_id, version)}"


def _matches(label: str, owner_id: int, updated_at: Optional[datetime], token: str) -> bool:
    expected = _token(label, owner_id, updated_at)
    if expected is None or not token.isascii():
        return False
    return hmac.compare_digest(expected.encode(), token.encode())


def avatar_token(user_id: int, updated_at: Optional[datetime]) -> Optional[str]:
    return _token("avatar", user_id, updated_at)


def avatar_url(user_id: int, updated_at: Optional[datetime]) -> Optional[str]:
    token = avatar_token(user_id, updated_at)
    return f"/users/{user_id}/avatar/{token}" if token else None


def token_matches(user_id: int, updated_at: Optional[datetime], token: str) -> bool:
    return _matches("avatar", user_id, updated_at, token)


def pool_image_url(pool_id: int, updated_at: Optional[datetime]) -> Optional[str]:
    token = _token("pool", pool_id, updated_at)
    return f"/pools/{pool_id}/image/{token}" if token else None


def pool_image_token_matches(pool_id: int, updated_at: Optional[datetime], token: str) -> bool:
    return _matches("pool", pool_id, updated_at, token)


def decode_upload(image: str) -> Tuple[bytes, str]:
    """The bytes and content type of a base64 upload (a data: URI is fine).
    Raises ImageRejected with the status and message to send back."""
    raw = image.split(",", 1)[-1] if image.startswith("data:") else image
    if len(raw) > MAX_AVATAR_BASE64:
        raise ImageRejected(413, "That photo is too large")
    try:
        data = base64.b64decode(raw, validate=True)
    except (binascii.Error, ValueError):
        raise ImageRejected(400, "That photo couldn't be read")
    if len(data) > MAX_AVATAR_BYTES:
        raise ImageRejected(413, "That photo is too large")
    content_type = image_type(data)
    if not content_type:
        raise ImageRejected(400, "Photos must be JPEG or PNG")
    return data, content_type


class ImageRejected(Exception):
    def __init__(self, status_code: int, detail: str):
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail


def image_type(data: bytes) -> Optional[str]:
    """'image/jpeg' / 'image/png' from the file's first bytes, else None."""
    for magic, content_type in _SIGNATURES:
        if data.startswith(magic):
            return content_type
    return None
