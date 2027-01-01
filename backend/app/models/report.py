from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, func
from app.models.base import Base


class ContentReport(Base):
    """A member reporting a pool picture or another player's profile photo
    (Michael, 2027-01-01; App Store guideline 1.2). Reviewed through the
    /admin/reports endpoints, which remove the picture or dismiss the report.

    kind 'pool_image' sets pool_id; kind 'avatar' sets user_id (the person
    whose photo it is). image_version is the picture's upload time, so a
    report never carries over to a new picture."""
    __tablename__ = "content_reports"

    id = Column(Integer, primary_key=True, index=True)
    reporter_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    kind = Column(String, nullable=False)
    pool_id = Column(Integer, ForeignKey("pools.id", ondelete="CASCADE"), nullable=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    image_version = Column(DateTime(timezone=True), nullable=False)
    reason = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    # Set when reviewed: 'removed' (the picture was taken down) or 'kept'.
    resolved_at = Column(DateTime(timezone=True), nullable=True)
    resolution = Column(String, nullable=True)
