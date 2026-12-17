from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey, LargeBinary, func
from app.models.base import Base

class User(Base):
    __tablename__= "users"

    id = Column(Integer, primary_key=True, index=True)
    userName = Column(String, unique=True, nullable=False)
    email = Column(String, unique=True, nullable=False)
    firstName = Column(String, nullable=False)
    lastName = Column(String, nullable=False)
    password = Column(String, nullable=True)
    google_id = Column(String, unique=True, nullable=True, index=True)
    apple_id = Column(String, unique=True, nullable=True, index=True)
    password_changed_at = Column(DateTime(timezone=True), nullable=True)
    # Forgot-password flow: a short-lived 6-digit code emailed to the user,
    # stored hashed (same as a password) and cleared once used.
    password_reset_code_hash = Column(String, nullable=True)
    password_reset_expires_at = Column(DateTime(timezone=True), nullable=True)
    password_reset_attempts = Column(Integer, nullable=False, default=0, server_default="0")
    # Maps directly to the three toggles on the Notifications settings
    # screen. notifications_enabled is the master switch - the other two
    # are only meaningful when it's on.
    notifications_enabled = Column(Boolean, nullable=False, default=True, server_default="true")
    deadline_reminders_enabled = Column(Boolean, nullable=False, default=True, server_default="true")
    result_notifications_enabled = Column(Boolean, nullable=False, default=True, server_default="true")
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
    # Profile photo (Michael, 2026-12-17). The image itself lives in
    # user_avatars so loading a User never pulls the bytes; this timestamp
    # is enough to build its URL (and changes it on every new photo).
    avatar_updated_at = Column(DateTime(timezone=True), nullable=True)

    @property
    def avatar_url(self):
        from app.utils.avatars import avatar_url
        return avatar_url(self.id, self.avatar_updated_at)


class UserAvatar(Base):
    """One square profile photo per user, already resized by the app."""
    __tablename__ = "user_avatars"

    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    image = Column(LargeBinary, nullable=False)
    content_type = Column(String, nullable=False)
    updated_at = Column(DateTime(timezone=True), nullable=False)
