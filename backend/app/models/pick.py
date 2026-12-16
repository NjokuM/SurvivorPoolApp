from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Enum, UniqueConstraint, func
from sqlalchemy.orm import relationship
from app.models.base import Base
import enum

class PickResultEnum(enum.Enum):
    WIN = "WIN"
    LOSS = "LOSS"
    DRAW = "DRAW"
    NP = "NP"  # No Pick — user didn't submit a pick for the gameweek

class Pick(Base):
    __tablename__ = "picks"

    id = Column(Integer, primary_key=True, index=True)
    pool_id = Column(Integer, ForeignKey("pools.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    team_id = Column(Integer, ForeignKey("teams.id"), nullable=True)
    fixture_id = Column(Integer, ForeignKey("fixtures.id"), nullable=False)
    competition_id = Column(Integer, ForeignKey("competitions.id"), nullable=False)
    home_score = Column(Integer)
    away_score = Column(Integer)
    result = Column(Enum(PickResultEnum))
    points = Column(Integer, default=0)
    # "user" for a normal in-app pick, "admin" for one entered/corrected by
    # the pool's admin (e.g. migrating pre-app history) - lets the UI show
    # which picks weren't made live by the player themselves.
    source = Column(String, nullable=False, default="user", server_default="user")
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        # One pick per team per match: a double week may back both teams in
        # one match (migration d1f3a5b7c9e2), never the same team twice.
        UniqueConstraint("pool_id", "user_id", "fixture_id", "team_id", name="uq_pick_team"),
    )

    pool = relationship("Pool")
    user = relationship("User")
    fixture = relationship("Fixture")