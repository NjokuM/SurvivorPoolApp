from datetime import datetime, timezone
import base64
import binascii
from fastapi import APIRouter, Depends, HTTPException, Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, delete
from app.database import get_db
from app.models.user import User, UserAvatar
from app.models.notification import PushToken
from app.schemas.user_schema import UserOut, ChangePasswordRequest, UpdateProfileRequest, AvatarUpload
from app.utils.avatars import MAX_AVATAR_BASE64, MAX_AVATAR_BYTES, image_type, token_matches
from app.schemas.notification_schema import (
    PushTokenRegister,
    NotificationPreferencesUpdate,
    NotificationPreferencesResponse,
)
from app.crud import user_crud as crud_user
from app.dependencies.security import get_current_user
from app.utils.auth import normalize_email, verify_password, hash_password, create_access_token, create_refresh_token

router = APIRouter(prefix="/users", tags=["Users"])

# Account creation happens exclusively through /signup (auth_router), which
# enforces email/username uniqueness. This duplicate was unauthenticated,
# skipped that validation entirely, and wasn't used by the app - removed
# rather than gated, since there's no legitimate reason to keep it.

@router.get("/{user_id}", response_model=UserOut)
async def get_user(user_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    user = await crud_user.get_user_by_id(user_id, db)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    return user

@router.patch("/me", response_model=UserOut)
async def update_profile(
    body: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Update the caller's username, email and/or name. Only fields sent are changed."""
    if body.userName is not None:
        user_name = body.userName.strip()
        if not user_name:
            raise HTTPException(status_code=400, detail="Username can't be empty")
        if user_name != current_user.userName:
            taken = await db.execute(
                select(User.id).where(User.userName == user_name, User.id != current_user.id)
            )
            if taken.first():
                raise HTTPException(status_code=400, detail="Username already taken")
            current_user.userName = user_name

    if body.email is not None:
        email = normalize_email(body.email)
        if email != normalize_email(current_user.email):
            taken = await db.execute(
                select(User.id).where(func.lower(User.email) == email, User.id != current_user.id)
            )
            if taken.first():
                raise HTTPException(status_code=400, detail="Email already in use")
        current_user.email = email

    if body.firstName is not None:
        current_user.firstName = body.firstName.strip()
    if body.lastName is not None:
        current_user.lastName = body.lastName.strip()

    await db.commit()
    await db.refresh(current_user)
    return current_user


# --------------------- PROFILE PHOTO --------------------- #
# Michael, 2026-12-17. The app crops and resizes the photo to a small square
# JPEG before sending it; the server only checks it's a real image and not
# too big, then stores it. Everyone sees it through the signed avatar_url on
# the user and on leaderboard rows.

@router.put("/me/avatar", response_model=UserOut)
async def upload_avatar(
    body: AvatarUpload,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    raw = body.image.split(",", 1)[-1] if body.image.startswith("data:") else body.image
    if len(raw) > MAX_AVATAR_BASE64:
        raise HTTPException(status_code=413, detail="That photo is too large")
    try:
        data = base64.b64decode(raw, validate=True)
    except (binascii.Error, ValueError):
        raise HTTPException(status_code=400, detail="That photo couldn't be read")
    if len(data) > MAX_AVATAR_BYTES:
        raise HTTPException(status_code=413, detail="That photo is too large")
    content_type = image_type(data)
    if not content_type:
        raise HTTPException(status_code=400, detail="Photos must be JPEG or PNG")

    now = datetime.now(timezone.utc)
    existing = await db.get(UserAvatar, current_user.id)
    if existing:
        existing.image = data
        existing.content_type = content_type
        existing.updated_at = now
    else:
        db.add(UserAvatar(user_id=current_user.id, image=data, content_type=content_type, updated_at=now))
    current_user.avatar_updated_at = now
    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.delete("/me/avatar", response_model=UserOut)
async def remove_avatar(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await db.execute(delete(UserAvatar).where(UserAvatar.user_id == current_user.id))
    current_user.avatar_updated_at = None
    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.get("/{user_id}/avatar/{token}")
async def get_avatar(user_id: int, token: str, db: AsyncSession = Depends(get_db)):
    """No auth header: the signed token in the URL is the permission. A
    stale token (the user has since changed photo) is a 404."""
    user = await db.get(User, user_id)
    if not user or not token_matches(user_id, user.avatar_updated_at, token):
        raise HTTPException(status_code=404, detail="Not found")
    avatar = await db.get(UserAvatar, user_id)
    if not avatar:
        raise HTTPException(status_code=404, detail="Not found")
    return Response(
        content=avatar.image,
        media_type=avatar.content_type,
        headers={"Cache-Control": "private, max-age=31536000, immutable"},
    )


@router.delete("/me")
async def delete_account(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Permanently delete the caller's account and all associated data.
    Required for App Store review (Guideline 5.1.1(v)) - not a
    deactivation, the row and everything tied to it are actually gone."""
    await crud_user.delete_user_account(db, current_user.id)
    return {"message": "Account deleted"}


@router.post("/change-password")
async def change_password(
    body: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.password:
        raise HTTPException(
            status_code=400,
            detail="This account signed up with Google and has no password set",
        )
    if not verify_password(body.current_password, current_user.password):
        raise HTTPException(status_code=400, detail="Current password is incorrect")

    current_user.password = hash_password(body.new_password)
    current_user.password_changed_at = datetime.now(timezone.utc)
    await db.commit()

    # Issue this device a fresh token pair so it stays logged in; every other
    # device's existing tokens were issued before password_changed_at and
    # will be rejected on their next request (see get_current_user).
    return {
        "message": "Password changed successfully",
        "access_token": create_access_token(current_user.id),
        "refresh_token": create_refresh_token(current_user.id),
    }


@router.post("/me/push-token")
async def register_push_token(
    body: PushTokenRegister,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Register (or update) this device's Expo push token. One token per
    user - the most recently registered device is the one that gets
    notified. A device belongs to whoever signed in on it last, so the
    token is taken off any other account that registered it - otherwise
    one phone would keep getting every account's notifications."""
    await db.execute(delete(PushToken).where(
        PushToken.token == body.token, PushToken.user_id != current_user.id,
    ))
    result = await db.execute(select(PushToken).where(PushToken.user_id == current_user.id))
    existing = result.scalar_one_or_none()

    if existing:
        existing.token = body.token
        existing.platform = body.platform
    else:
        db.add(PushToken(user_id=current_user.id, token=body.token, platform=body.platform))

    await db.commit()
    return {"message": "Push token registered"}


@router.put("/me/notification-preferences", response_model=NotificationPreferencesResponse)
async def update_notification_preferences(
    body: NotificationPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if body.notifications_enabled is not None:
        current_user.notifications_enabled = body.notifications_enabled
    if body.deadline_reminders_enabled is not None:
        current_user.deadline_reminders_enabled = body.deadline_reminders_enabled
    if body.result_notifications_enabled is not None:
        current_user.result_notifications_enabled = body.result_notifications_enabled

    await db.commit()
    await db.refresh(current_user)
    return current_user


@router.get("/me/notification-preferences", response_model=NotificationPreferencesResponse)
async def get_notification_preferences(current_user: User = Depends(get_current_user)):
    return current_user
