from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Boolean, LargeBinary, UniqueConstraint, func
from sqlalchemy.orm import relationship
from app.models.base import Base
from app.utils.avatars import pool_image_url

class Pool(Base):
    __tablename__ = "pools"

    id = Column(Integer, primary_key=True, index=True)
    session_code = Column(String, nullable=False, unique=True)
    name = Column(String, nullable=False)
    description = Column(String)
    competition_id = Column(Integer, ForeignKey("competitions.id"), nullable=True)# TODO nullable = False
    start_gameweek = Column(Integer, nullable=False)
    max_picks_per_team = Column(Integer, nullable=False, default=2)
    total_lives = Column(Integer, nullable=False, default=3)
    has_lives = Column(Boolean, nullable=False, default=True, server_default="true")
    created_by = Column(Integer, ForeignKey("users.id")) # TODO nullable = False
    is_active = Column(Boolean, nullable=False, default=True, server_default="true")
    # How many "double weeks" each member may play - a gameweek where they
    # pick two teams and score both results. Points-only pools only (always
    # 0 for lives pools); see app.services.double_weeks.
    double_weeks = Column(Integer, nullable=False, default=0, server_default="0")
    # When the admin last set the pool's picture (Michael, 2027-01-01); builds
    # image_url. Null means no picture: the app shows the format icon.
    image_updated_at = Column(DateTime(timezone=True), nullable=True)

    competition = relationship("Competition")
    users_stats = relationship("PoolUserStats", back_populates="pool")

    admin = relationship("User")

    @property
    def participant_count(self) -> int:
        return len(self.users_stats) if self.users_stats else 0

    @property
    def image_url(self):
        return pool_image_url(self.id, self.image_updated_at)


class PoolImage(Base):
    """The pool's picture, already cropped and resized by the app. Its own
    table so loading a pool never loads the image."""
    __tablename__ = "pool_images"

    pool_id = Column(Integer, ForeignKey("pools.id", ondelete="CASCADE"), primary_key=True)
    image = Column(LargeBinary, nullable=False)
    content_type = Column(String, nullable=False)
    updated_at = Column(DateTime(timezone=True), nullable=False)

class PoolUserStats(Base):
    __tablename__ = "pool_user_stats"

    id = Column(Integer, primary_key=True, index=True)
    pool_id = Column(Integer, ForeignKey("pools.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    total_points = Column(Integer, default=0)
    lives_left = Column(Integer, nullable=False)
    eliminated_gameweek = Column(Integer)
    # Admin override of pool.double_weeks for this member (e.g. extra double
    # weeks for someone who joined late). NULL = follow the pool's number.
    double_weeks_override = Column(Integer, nullable=True)
    # When this member pinned the pool to their Home screen (Michael,
    # 2027-01-01); null when not pinned. Per member, so it goes with the row.
    pinned_at = Column(DateTime(timezone=True), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    pool = relationship("Pool", back_populates="users_stats")
    user = relationship("User")

class DoubleWeek(Base):
    """A member has switched on a double week for one gameweek, allowing a
    second pick that week. Rows are removed again if the week closes with
    fewer than two picks, so the row count is always the number used."""
    __tablename__ = "double_weeks"

    id = Column(Integer, primary_key=True, index=True)
    pool_id = Column(Integer, ForeignKey("pools.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    gameweek = Column(Integer, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    __table_args__ = (
        UniqueConstraint("pool_id", "user_id", "gameweek", name="uq_double_week"),
    )
