from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from app.database import get_db
from app.models.pool import Pool, PoolUserStats, DoubleWeek
from app.models.user import User
from app.models.pick import Pick
from app.models.competiton_data import Fixture
from app.crud.pool_crud import get_pool_user_stats
from app.dependencies.admin import require_pool_admin
from app.dependencies.security import get_current_user
from typing import List
from app.schemas.pool_schema import (
    DoubleWeekStatus, DoubleWeekActivate, DoubleWeekAllowanceUpdate, MemberDoubleWeekUpdate, MemberDoubleWeeks,
    DoubleWeekWithPicks,
)
from app.services import double_weeks as dw

router = APIRouter(tags=["Double Weeks"])


async def _load_member_pool(db: AsyncSession, pool_id: int, user_id: int) -> Pool:
    pool = (await db.execute(select(Pool).where(Pool.id == pool_id))).scalar_one_or_none()
    if not pool:
        raise HTTPException(status_code=404, detail="Pool not found")
    if not await get_pool_user_stats(db, pool_id, user_id):
        raise HTTPException(status_code=403, detail="You are not a member of this pool")
    return pool


async def _status(db: AsyncSession, pool: Pool, user_id: int) -> DoubleWeekStatus:
    active = await dw.active_gameweeks(db, pool.id, user_id)
    allowance = dw.allowance_for(pool, await get_pool_user_stats(db, pool.id, user_id))
    return DoubleWeekStatus(
        allowance=allowance,
        used=len(active),
        remaining=max(0, allowance - len(active)),
        active_gameweeks=active,
    )


@router.get("/pools/{pool_id}/double-weeks/me", response_model=DoubleWeekStatus)
async def get_my_double_weeks(pool_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    pool = await _load_member_pool(db, pool_id, current_user.id)
    return await _status(db, pool, current_user.id)


@router.post("/pools/{pool_id}/double-weeks", response_model=DoubleWeekStatus)
async def activate_double_week(
    pool_id: int,
    body: DoubleWeekActivate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Switch on a double week for a gameweek, allowing a second pick that week."""
    pool = await _load_member_pool(db, pool_id, current_user.id)
    if pool.has_lives:
        raise HTTPException(status_code=400, detail="Double weeks are only available in points-only pools")

    status = await _status(db, pool, current_user.id)
    if body.gameweek in status.active_gameweeks:
        raise HTTPException(status_code=400, detail=f"Double week is already on for gameweek {body.gameweek}")
    if status.remaining <= 0:
        raise HTTPException(status_code=400, detail="You have no double weeks left in this pool")
    if body.gameweek < pool.start_gameweek:
        raise HTTPException(status_code=400, detail="That gameweek is before this pool started")

    last_kickoff = await dw.gameweek_last_kickoff(db, pool.competition_id, body.gameweek)
    if last_kickoff is None:
        raise HTTPException(status_code=404, detail=f"No fixtures found for gameweek {body.gameweek}")
    if last_kickoff <= datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail=f"Gameweek {body.gameweek} has already finished picking")

    db.add(DoubleWeek(pool_id=pool.id, user_id=current_user.id, gameweek=body.gameweek))
    await db.commit()
    return await _status(db, pool, current_user.id)


@router.post("/pools/{pool_id}/double-weeks/picks", response_model=DoubleWeekStatus)
async def play_double_week(
    pool_id: int,
    body: DoubleWeekWithPicks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Switch on a double week and save its picks together, so a double week
    is never used up without its second team. Takes both picks, or just the
    second if the member already picked once that gameweek. Nothing is saved
    unless every pick is valid."""
    pool = await _load_member_pool(db, pool_id, current_user.id)
    if pool.has_lives:
        raise HTTPException(status_code=400, detail="Double weeks are only available in points-only pools")

    gw = body.gameweek
    status = await _status(db, pool, current_user.id)
    if gw in status.active_gameweeks:
        raise HTTPException(status_code=400, detail=f"Double week is already on for gameweek {gw}")
    if status.remaining <= 0:
        raise HTTPException(status_code=400, detail="You have no double weeks left in this pool")
    if gw < pool.start_gameweek:
        raise HTTPException(status_code=400, detail="That gameweek is before this pool started")

    existing = [p for p, _ in await dw.gameweek_picks(db, pool.id, current_user.id, gw)]
    if len(existing) + len(body.picks) != 2:
        raise HTTPException(status_code=400, detail="A double week needs exactly two picks")

    now = datetime.now(timezone.utc)
    existing_team_ids = [p.team_id for p in existing]
    team_ids = []
    for choice in body.picks:
        fixture = (await db.execute(select(Fixture).where(Fixture.id == choice.fixture_id))).scalar_one_or_none()
        if not fixture or fixture.competition_id != pool.competition_id or fixture.gameweek != gw:
            raise HTTPException(status_code=400, detail=f"Fixture {choice.fixture_id} isn't in gameweek {gw}")
        if dw.as_utc(fixture.kickoff_time) <= now:
            raise HTTPException(status_code=400, detail="Cannot pick for a fixture that has already started")
        if choice.team_id not in (fixture.home_team_id, fixture.away_team_id):
            raise HTTPException(status_code=400, detail="Invalid team for this fixture")
        # Both teams from one match is allowed (the app checks it was meant);
        # the same team twice is not.
        if choice.team_id in existing_team_ids or choice.team_id in team_ids:
            raise HTTPException(status_code=400, detail="You've already picked that team this gameweek.")
        team_ids.append(choice.team_id)

    for team_id in set(team_ids):
        previous = (await db.execute(select(Pick.id).where(
            Pick.pool_id == pool.id, Pick.user_id == current_user.id, Pick.team_id == team_id,
        ))).all()
        if len(previous) + team_ids.count(team_id) > pool.max_picks_per_team:
            raise HTTPException(
                status_code=400,
                detail=f"You've already picked this team the maximum of {pool.max_picks_per_team} times in this pool.",
            )

    db.add(DoubleWeek(pool_id=pool.id, user_id=current_user.id, gameweek=gw))
    for choice in body.picks:
        db.add(Pick(
            pool_id=pool.id, user_id=current_user.id, team_id=choice.team_id,
            fixture_id=choice.fixture_id, competition_id=pool.competition_id,
        ))
    try:
        await db.commit()
    except IntegrityError:
        # e.g. a double-tapped confirm - the first request already saved it
        await db.rollback()
        raise HTTPException(status_code=400, detail=f"Double week is already on for gameweek {gw}")
    return await _status(db, pool, current_user.id)


@router.delete("/pools/{pool_id}/double-weeks/{gameweek}", response_model=DoubleWeekStatus)
async def deactivate_double_week(
    pool_id: int,
    gameweek: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Switch a double week back off. If a second pick was already made, it's
    removed - which is only possible while that pick hasn't kicked off."""
    pool = await _load_member_pool(db, pool_id, current_user.id)
    row = (await db.execute(
        select(DoubleWeek).where(
            DoubleWeek.pool_id == pool.id,
            DoubleWeek.user_id == current_user.id,
            DoubleWeek.gameweek == gameweek,
        )
    )).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail=f"Double week isn't on for gameweek {gameweek}")

    picks = await dw.gameweek_picks(db, pool.id, current_user.id, gameweek)
    if len(picks) >= 2:
        now = datetime.now(timezone.utc)
        # Remove the most recent pick that hasn't started yet.
        removable = [p for p, f in reversed(picks) if dw.as_utc(f.kickoff_time) > now]
        if not removable:
            raise HTTPException(status_code=400, detail="Both of this week's picks have already kicked off")
        await db.delete(removable[0])

    await db.delete(row)
    await db.commit()
    return await _status(db, pool, current_user.id)


@router.put("/pools/{pool_id}/double-weeks/allowance")
async def set_double_week_allowance(
    pool_id: int,
    body: DoubleWeekAllowanceUpdate,
    pool: Pool = Depends(require_pool_admin),
    db: AsyncSession = Depends(get_db),
):
    """Pool admin: set how many double weeks each member gets (0 switches
    the feature off for future weeks - weeks already played stay scored).
    Members with their own number (see below) keep it."""
    if pool.has_lives:
        raise HTTPException(status_code=400, detail="Double weeks are only available in points-only pools")
    if body.double_weeks > dw.MAX_DOUBLE_WEEKS:
        raise HTTPException(status_code=400, detail=f"A pool can have at most {dw.MAX_DOUBLE_WEEKS} double weeks")
    used = await dw.max_used_in_pool(db, pool.id)
    if 0 < body.double_weeks < used:
        raise HTTPException(
            status_code=400,
            detail=f"A member has already used {used} double weeks - set at least {used}, or 0 to switch them off",
        )
    pool.double_weeks = body.double_weeks
    await db.commit()
    return {"pool_id": pool.id, "double_weeks": pool.double_weeks}


@router.get("/pools/{pool_id}/double-weeks/members", response_model=List[MemberDoubleWeeks])
async def list_member_double_weeks(
    pool: Pool = Depends(require_pool_admin),
    db: AsyncSession = Depends(get_db),
):
    """Pool admin: every member's double week allowance and usage."""
    res = await db.execute(
        select(PoolUserStats, User.userName)
        .join(User, User.id == PoolUserStats.user_id)
        .where(PoolUserStats.pool_id == pool.id)
        .order_by(User.userName)
    )
    used = await dw.used_counts(db, pool.id)
    return [
        MemberDoubleWeeks(
            user_id=stats.user_id,
            username=username,
            allowance=dw.allowance_for(pool, stats),
            used=used.get(stats.user_id, 0),
            is_custom=stats.double_weeks_override is not None,
        )
        for stats, username in res.all()
    ]


@router.put("/pools/{pool_id}/double-weeks/members/{user_id}", response_model=MemberDoubleWeeks)
async def set_member_double_weeks(
    user_id: int,
    body: MemberDoubleWeekUpdate,
    pool: Pool = Depends(require_pool_admin),
    db: AsyncSession = Depends(get_db),
):
    """Pool admin: give one member their own number of double weeks - e.g.
    more for someone who joined late. null puts them back on the pool's."""
    if pool.has_lives:
        raise HTTPException(status_code=400, detail="Double weeks are only available in points-only pools")
    stats = await get_pool_user_stats(db, pool.id, user_id)
    if not stats:
        raise HTTPException(status_code=404, detail="That user isn't a member of this pool")
    if body.double_weeks is not None and body.double_weeks > dw.MAX_MEMBER_DOUBLE_WEEKS:
        raise HTTPException(
            status_code=400,
            detail=f"A member can have at most {dw.MAX_MEMBER_DOUBLE_WEEKS} double weeks",
        )

    used = len(await dw.active_gameweeks(db, pool.id, user_id))
    new_allowance = pool.double_weeks if body.double_weeks is None else body.double_weeks
    if new_allowance < used:
        raise HTTPException(
            status_code=400,
            detail=f"They've already used {used} double weeks - set at least {used}",
        )

    stats.double_weeks_override = body.double_weeks
    await db.commit()
    username = (await db.execute(select(User.userName).where(User.id == user_id))).scalar_one()
    return MemberDoubleWeeks(
        user_id=user_id,
        username=username,
        allowance=dw.allowance_for(pool, stats),
        used=used,
        is_custom=stats.double_weeks_override is not None,
    )
