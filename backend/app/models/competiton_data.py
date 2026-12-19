from sqlalchemy import Column, Integer, String, ForeignKey, UniqueConstraint, DateTime
from sqlalchemy.orm import relationship
from app.models.base import Base

class Competition(Base):
    __tablename__ = "competitions"

    id = Column(Integer, primary_key=True, index=True)
    # external_id identifies the league (e.g. Premier League), not a single
    # season of it - each season gets its own row so historical fixtures stay
    # correctly tied to the season they actually happened in. Uniqueness is
    # therefore per (external_id, season), not on either column alone.
    external_id = Column(Integer, nullable=False, index=True)
    name = Column(String, nullable=False)
    season=Column(Integer)
    country = Column(String)
    type = Column(String)
    logo = Column(String)
    created_at = Column(DateTime)
    updated_at = Column(DateTime)

    __table_args__ = (
        UniqueConstraint("external_id", "season", name="uq_competition_external_season"),
    )

    teams = relationship("Team", back_populates="competition")

class Team(Base):
    __tablename__ = "teams"

    id = Column(Integer, primary_key=True, index=True)
    external_id = Column(Integer,unique=True,nullable=False)
    name = Column(String, nullable=False)
    short_name = Column(String)
    competition_id = Column(Integer, ForeignKey("competitions.id"), nullable=False)
    venue_name = Column(String)  # not always present for smaller/lower-tier clubs in the API
    logo = Column(String)
    created_at = Column(DateTime)
    updated_at = Column(DateTime)

    competition = relationship("Competition", back_populates="teams")

    __table_args__ = (
        UniqueConstraint("name", "competition_id", name="uq_team_name_competition"),
    )

class Fixture(Base):
    __tablename__ = "fixtures"

    id = Column(Integer, primary_key=True, index=True)
    external_id =Column(Integer, unique=True, nullable=False)
    competition_id = Column(Integer, ForeignKey("competitions.id"), nullable=False)
    home_team_id = Column(Integer, ForeignKey("teams.id"), nullable=False)
    away_team_id = Column(Integer, ForeignKey("teams.id"), nullable=False)
    gameweek = Column(Integer, nullable=False)
    kickoff_time = Column(DateTime(timezone=True), nullable=False)
    status=Column(String)
    home_goals=Column(Integer)
    away_goals=Column(Integer)
    referee=Column(String)
    updated_at = Column(DateTime)
    # Live scores from football-data.org (app/services/live_scores.py).
    # `status` above stays API-Football's: results are only processed once
    # it says "FT". home_goals/away_goals carry the live score during play
    # and are overwritten by API-Football's final score at full time.
    fd_match_id = Column(Integer, index=True)  # football-data.org match id, once matched
    live_status = Column(String)  # IN_PLAY | PAUSED (half time) | FINISHED
    live_minute = Column(Integer)
    live_updated_at = Column(DateTime(timezone=True))
    live_second_half_at = Column(DateTime(timezone=True))  # when we saw half time end

    __table_args__ = (
        UniqueConstraint("competition_id", "home_team_id", "away_team_id", "kickoff_time", name="uq_fixture"),
    )

    competition = relationship("Competition")
    home_team = relationship("Team", foreign_keys=[home_team_id])
    away_team = relationship("Team", foreign_keys=[away_team_id])