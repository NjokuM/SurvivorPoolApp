from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime

class PoolBase(BaseModel):
    name: str = Field(example = "Premier League Pool")
    description: Optional[str] = Field(None,example="Weekly survivor challenge")
    competition_id: int
    # Optional fields handled automatically by the backend if not provided
    start_gameweek: Optional[int] = None
    # None means "use the format-aware default" - computed at creation time
    # from how many gameweeks remain and how many teams are in the league,
    # since a flat default (e.g. always 2) can be too low to finish a full
    # season or unnecessarily high for a pool starting mid-season.
    max_picks_per_team: Optional[int] = None
    total_lives: Optional[int] = 3
    has_lives: Optional[bool] = Field(True, description="False for a league-style pool with no elimination - standings are points only")
    # Points-only pools: how many double weeks each member gets. None means
    # "use the suggested amount" (computed at creation); always 0 for lives pools.
    double_weeks: Optional[int] = Field(None, ge=0)
    is_active: Optional[bool] = True

class PoolCreate(PoolBase):
    created_by: int

class PoolResponse(PoolBase):
    id: int
    session_code: str
    participant_count: int
    created_by: Optional[int] = None
    # Signed link to the pool's picture, or null for the format icon.
    image_url: Optional[str] = None

    class Config:
        orm_mode = True  # allows returning SQLAlchemy objects directly

class PoolImageUpload(BaseModel):
    """A square picture the app has already resized, base64-encoded."""
    image: str


class PoolImageOut(BaseModel):
    image_url: Optional[str] = None


class PoolUserStatsBase(BaseModel):
    pool_id: int
    user_id: int

class PoolJoinRequest(BaseModel):
    user_id: int

class PoolJoinByCodeRequest(BaseModel):
    user_id: int
    session_code: str
    
class PoolUserStatsResponse(PoolUserStatsBase):
    id: int
    pool_id : int
    user_id : int
    lives_left: int
    total_points: int = 0
    eliminated_gameweek: Optional[int] = None
    created_at: datetime
    updated_at : datetime
    # Only populated by GET /users/{user_id}/pools, which spans multiple
    # pools at once and has no other way to tell survivor from league mode -
    # other endpoints that return this per a single already-known pool leave
    # it unset since the caller already has pool.has_lives.
    has_lives: Optional[bool] = None

    class Config:
        orm_mode = True


class MyPoolStatsResponse(PoolUserStatsResponse):
    """GET /users/{user_id}/pools only (the caller's own rows): adds when
    the caller pinned the pool to their Home screen, or null. Kept off
    PoolUserStatsResponse so other members' pins never show."""
    pinned_at: Optional[datetime] = None


class PoolPinOut(BaseModel):
    pool_id: int
    pinned_at: Optional[datetime] = None

class PoolWithUsers(PoolResponse):
    users_stats: List[PoolUserStatsResponse] = []

class LeaderboardEntry(BaseModel):
    user_id: int
    username: str
    lives_left: int
    total_points: int
    goal_difference: int = 0
    goals_scored: int = 0
    eliminated_gameweek: Optional[int]
    is_eliminated: bool
    rank: int
    avatar_url: Optional[str] = None
    # Points pools with double weeks only; null otherwise.
    double_weeks_left: Optional[int] = None

    class Config:
        from_attributes = True

class TeamLeaderboardEntry(BaseModel):
    team_id: int
    team_name: str
    short_name: Optional[str] = None
    logo: Optional[str] = None
    total_points: int
    goal_difference: int
    times_picked: int
    wins: int
    draws: int
    losses: int
    rank: int


class TeamPickEntry(BaseModel):
    pick_id: int
    user_id: int
    username: str
    gameweek: int
    kickoff_time: Optional[datetime] = None
    is_home: bool
    opponent_id: Optional[int] = None
    opponent_name: Optional[str] = None
    opponent_logo: Optional[str] = None
    team_goals: Optional[int] = None
    opponent_goals: Optional[int] = None
    # WIN / DRAW / LOSS once scored, None while the fixture is still pending
    result: Optional[str] = None
    points: int
    # Part of a double week (two picks that gameweek)
    is_double: bool = False


class TeamPicksResponse(BaseModel):
    team_id: int
    team_name: str
    logo: Optional[str] = None
    picks: List[TeamPickEntry]


class DoubleWeekStatus(BaseModel):
    allowance: int
    used: int
    remaining: int
    # Gameweeks the caller has switched a double week on for (current and past)
    active_gameweeks: List[int]


class DoubleWeekActivate(BaseModel):
    gameweek: int


class DoubleWeekPickChoice(BaseModel):
    fixture_id: int
    team_id: int


class DoubleWeekWithPicks(BaseModel):
    """Switch on a double week and make its picks in one go. Holds both
    teams, or just the second one if a pick was already made that week."""
    gameweek: int
    picks: List[DoubleWeekPickChoice] = Field(min_length=1, max_length=2)


class DoubleWeekAllowanceUpdate(BaseModel):
    double_weeks: int = Field(ge=0)


class MemberDoubleWeekUpdate(BaseModel):
    # None puts the member back on the pool's number
    double_weeks: Optional[int] = Field(None, ge=0)


class MemberDoubleWeeks(BaseModel):
    user_id: int
    username: str
    allowance: int
    used: int
    # True when the admin has given this member their own number
    is_custom: bool
