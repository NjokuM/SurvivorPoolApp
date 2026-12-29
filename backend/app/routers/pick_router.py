from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from datetime import timezone, datetime
from sqlalchemy import select
from app.models.competiton_data import Fixture
from app.models.pick import Pick
from app.models.pool import DoubleWeek, Pool
from app.models.user import User
from app.schemas.pick_schema import PickCreate, PickRead, PickUpdate
from app.crud.pick_crud import create_pick, get_user_picks, get_pool_picks, update_pick
from app.crud.pool_crud import get_pool_user_stats, get_user_pools  # for validation
from app.database import get_db
from app.services import double_weeks
from app.dependencies.security import get_current_user

router = APIRouter(
    prefix="/picks",
    tags=["Picks"]
)


def _kickoff_has_passed(kickoff_time: datetime) -> bool:
    """Some DB drivers (e.g. SQLite, which has no real timezone type) can
    hand back a naive datetime for a tz-aware column once it's been through
    a separate session's round trip. Treat a naive value as UTC rather than
    letting the comparison below raise."""
    if kickoff_time.tzinfo is None:
        kickoff_time = kickoff_time.replace(tzinfo=timezone.utc)
    return kickoff_time <= datetime.now(timezone.utc)


async def _movable_pick(db: AsyncSession, team_picks: List[Pick], gameweek: int) -> Optional[Pick]:
    """Of a player's picks of one team, the one a new pick in `gameweek` can
    take over (Michael, 2026-12-29): in another gameweek, not graded and not
    kicked off. If there are several, the furthest ahead. The app names the
    same one in its "Move your pick?" check."""
    if not team_picks:
        return None
    fixtures = {
        f.id: f for f in (await db.execute(
            select(Fixture).where(Fixture.id.in_([p.fixture_id for p in team_picks]))
        )).scalars().all()
    }
    movable = [
        p for p in team_picks
        if p.result is None
        and p.fixture_id in fixtures
        and fixtures[p.fixture_id].gameweek != gameweek
        and not _kickoff_has_passed(fixtures[p.fixture_id].kickoff_time)
    ]
    return max(movable, key=lambda p: (fixtures[p.fixture_id].gameweek, p.id), default=None)


# --- Create a Pick ---
@router.post("/", response_model=PickRead, status_code=status.HTTP_201_CREATED)
async def create_pick_route(pick: PickCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    # A pick is always made as the authenticated caller, regardless of what
    # user_id the request body carries.
    pick.user_id = current_user.id

    # 1️⃣ Validate user is part of the pool
    user_pools = await get_user_pools(db, pick.user_id)
    pool_ids = [pool.pool_id for pool in user_pools]
    if pick.pool_id not in pool_ids:
        raise HTTPException(status_code=400, detail="User is not a member of this pool.")

    # 2️⃣ Fetch fixture
    fixture_result = await db.execute(select(Fixture).filter(Fixture.id == pick.fixture_id))
    fixture = fixture_result.scalar_one_or_none()
    if not fixture:
        raise HTTPException(status_code=404, detail="Fixture not found")

    # 3️⃣ Fetch pool
    pool_result = await db.execute(select(Pool).filter(Pool.id == pick.pool_id))
    pool = pool_result.scalar_one_or_none()
    if not pool:
        raise HTTPException(status_code=404, detail="Pool not found")

    # 4️⃣ Validate fixture belongs to the same competition as pool
    if fixture.competition_id != pool.competition_id:
        raise HTTPException(
            status_code=400,
            detail="Fixture competition does not match the pool competition."
        )
    # Use pool.competition_id for the Pick
    competition_id = pool.competition_id

    # 5️⃣ Fixture timing validation
    if _kickoff_has_passed(fixture.kickoff_time):
        raise HTTPException(status_code=400, detail="Cannot pick for a fixture that has already started")

    # 6️⃣ Team validation
    if pick.team_id not in [fixture.home_team_id, fixture.away_team_id]:
        raise HTTPException(status_code=400, detail="Invalid team for this fixture")

    # 7️⃣ Ensure user has not already made a pick this gameweek in this pool
    existing_gameweek_pick_result = await db.execute(
    select(Pick)
    .join(Fixture, Fixture.id == Pick.fixture_id)
    .filter(
        Pick.pool_id == pick.pool_id,
        Pick.user_id == pick.user_id,
        Fixture.gameweek == fixture.gameweek
    ))

    existing_gameweek_picks = existing_gameweek_pick_result.scalars().all()

    if existing_gameweek_picks:
        # A second pick is only allowed if the member switched on a double
        # week for this gameweek - and never a third.
        double_on = await double_weeks.is_active(db, pick.pool_id, pick.user_id, fixture.gameweek)
        if not double_on or len(existing_gameweek_picks) >= 2:
            raise HTTPException(
                status_code=400,
                detail=f"You've already made a pick for gameweek {fixture.gameweek}."
            )
        # Both teams from one match is allowed (the app checks it was meant);
        # the same team twice is not.
        if any(p.team_id == pick.team_id for p in existing_gameweek_picks):
            raise HTTPException(
                status_code=400,
                detail="You've already picked that team this gameweek."
            )

    # 8️⃣ Check if user still has lives (league mode has no lives at all -
    # total_lives is 0 for those pools, so this check would otherwise block
    # every pick)
    user_stats = await get_pool_user_stats(db, pick.pool_id, pick.user_id)
    if pool.has_lives and user_stats and user_stats.lives_left <= 0:
        raise HTTPException(status_code=400, detail="User has no lives left in this pool")

    # 9️⃣ Ensure team hasn’t been picked more than allowed
    previous_team_picks = (await db.execute(
        select(Pick).filter(
            Pick.pool_id == pick.pool_id,
            Pick.user_id == pick.user_id,
            Pick.team_id == pick.team_id
        )
    )).scalars().all()

    if len(previous_team_picks) >= pool.max_picks_per_team:
        moving = await _movable_pick(db, previous_team_picks, fixture.gameweek) if pick.move_future_pick else None
        if moving is None:
            raise HTTPException(
                status_code=400,
                detail=f"You've already picked this team the maximum of {pool.max_picks_per_team} times in this pool."
            )
        # Freed in the same commit as the new pick is saved.
        await db.delete(moving)

    # 🔟 Save pick
    try:
        new_pick = await create_pick(db, pick,competition_id=pool.competition_id)
        return new_pick
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

# --- Get all picks by a user ---
@router.get("/user/{user_id}", response_model=List[PickRead])
async def get_user_picks_route(user_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    if user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only view your own picks")
    return await get_user_picks(db, user_id)

@router.put("/{pick_id}", response_model=PickRead)
async def update_pick_route(
    pick_id: int,
    data: PickUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # 1️⃣ Fetch existing pick
    result = await db.execute(select(Pick).filter(Pick.id == pick_id))
    pick = result.scalar_one_or_none()

    if not pick:
        raise HTTPException(status_code=404, detail="Pick not found")

    if pick.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only update your own picks")

    # Fetch fixture + pool
    fixture_result = await db.execute(select(Fixture).filter(Fixture.id == pick.fixture_id))
    fixture = fixture_result.scalar_one_or_none()

    pool_result = await db.execute(select(Pool).filter(Pool.id == pick.pool_id))
    pool = pool_result.scalar_one_or_none()

    if not fixture or not pool:
        raise HTTPException(status_code=400, detail="Invalid pick data; fixture or pool missing")

    # 2️⃣ Prevent updating if match already started
    if _kickoff_has_passed(fixture.kickoff_time):
        raise HTTPException(
            status_code=400,
            detail="Cannot update pick after the fixture has started"
        )

    # 3️⃣ Build update dictionary
    updates = {}
    moving_pick = None  # a pick this one takes over, see _movable_pick

    # If they are changing fixture
    if data.fixture_id:
        new_fixture_result = await db.execute(select(Fixture).filter(Fixture.id == data.fixture_id))
        new_fixture = new_fixture_result.scalar_one_or_none()

        if not new_fixture:
            raise HTTPException(status_code=404, detail="New fixture not found")

        if _kickoff_has_passed(new_fixture.kickoff_time):
            raise HTTPException(status_code=400, detail="Cannot pick a fixture that has already started")

        # must match same competition
        if new_fixture.competition_id != pool.competition_id:
            raise HTTPException(
                status_code=400,
                detail="New fixture does not match pool competition"
            )

        updates["fixture_id"] = data.fixture_id
        fixture = new_fixture  # update reference

    # If they are changing team
    if data.team_id:
        if data.team_id not in [fixture.home_team_id, fixture.away_team_id]:
            raise HTTPException(status_code=400, detail="Team not part of this fixture")

        updates["team_id"] = data.team_id

        # Ensure user hasn’t picked this team too many times
        previous_team_picks = (await db.execute(
            select(Pick).filter(
                Pick.pool_id == pick.pool_id,
                Pick.user_id == pick.user_id,
                Pick.team_id == data.team_id,
                Pick.id != pick_id,  # this pick doesn't count against itself
            )
        )).scalars().all()

        if len(previous_team_picks) >= pool.max_picks_per_team:
            moving = await _movable_pick(db, previous_team_picks, fixture.gameweek) if data.move_future_pick else None
            if moving is None:
                raise HTTPException(
                    status_code=400,
                    detail=f"You've already picked this team {pool.max_picks_per_team} times."
                )
            moving_pick = moving

    # 4️⃣ Prevent multiple picks in one gameweek (two with a double week on)
    other_gameweek_picks = (await db.execute(
        select(Pick)
        .join(Fixture, Fixture.id == Pick.fixture_id)
        .filter(
            Pick.pool_id == pick.pool_id,
            Pick.user_id == pick.user_id,
            Fixture.gameweek == fixture.gameweek,
            Pick.id != pick_id
        )
    )).scalars().all()

    new_team_id = updates.get("team_id", pick.team_id)
    if other_gameweek_picks:
        double_on = await double_weeks.is_active(db, pick.pool_id, pick.user_id, fixture.gameweek)
        if not double_on or len(other_gameweek_picks) >= 2:
            raise HTTPException(
                status_code=400,
                detail=f"You already have a pick for gameweek {fixture.gameweek}"
            )
        if any(p.team_id == new_team_id for p in other_gameweek_picks):
            raise HTTPException(
                status_code=400,
                detail="You've already picked that team this gameweek."
            )

    # 5️⃣ Perform update (freeing a moved pick in the same commit)
    if moving_pick is not None:
        await db.delete(moving_pick)
    updated_pick = await update_pick(db, pick_id, updates)
    return updated_pick


# --- Remove a gameweek's picks (Michael, 2026-12-29) ---
@router.delete("/pool/{pool_id}/gameweek/{gameweek}")
async def remove_gameweek_picks_route(
    pool_id: int,
    gameweek: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Clear your picks for a gameweek, leaving it with no pick, without
    choosing another team. Only picks that haven't kicked off (or been
    graded) are removed. If that leaves the gameweek with no picks, its
    double week is turned off too, so it isn't used up."""
    user_pools = await get_user_pools(db, current_user.id)
    if pool_id not in [p.pool_id for p in user_pools]:
        raise HTTPException(status_code=400, detail="User is not a member of this pool.")

    picks = await double_weeks.gameweek_picks(db, pool_id, current_user.id, gameweek)
    removable = [
        pick for pick, fixture in picks
        if pick.result is None and pick.team_id is not None and not _kickoff_has_passed(fixture.kickoff_time)
    ]
    if not removable:
        raise HTTPException(status_code=400, detail=f"There's no pick to remove for gameweek {gameweek}.")

    for pick in removable:
        await db.delete(pick)
    double_week_off = False
    if len(removable) == len(picks):
        row = (await db.execute(
            select(DoubleWeek).where(
                DoubleWeek.pool_id == pool_id,
                DoubleWeek.user_id == current_user.id,
                DoubleWeek.gameweek == gameweek,
            )
        )).scalar_one_or_none()
        if row is not None:
            await db.delete(row)
            double_week_off = True
    await db.commit()
    return {"removed": [p.id for p in removable], "double_week_off": double_week_off}


# --- Get all picks in a pool (optional, for leaderboard etc.) ---
@router.get("/pool/{pool_id}", response_model=List[PickRead])
async def get_pool_picks_route(pool_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    return await get_pool_picks(db, pool_id)