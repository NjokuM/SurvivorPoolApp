from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from app.utils.rate_limit import client_ip, invite_misses
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List
from datetime import datetime, timezone
from app.database import get_db
from app.models.user import User
from app.models.pool import Pool, PoolImage, PoolUserStats
from app.dependencies.admin import require_pool_admin
from app.utils.avatars import ImageRejected, decode_upload, pool_image_token_matches
from app.dependencies.security import get_current_user
from app.schemas.pool_schema import (
    PoolImageUpload,
    PoolImageOut,
    PoolPinOut,
    MyPoolStatsResponse,
    PoolCreate,
    PoolResponse,
    PoolWithUsers,
    PoolUserStatsResponse,
    PoolJoinRequest,
    LeaderboardEntry,
    PoolJoinByCodeRequest,
    TeamLeaderboardEntry,
    TeamPicksResponse,
)
from sqlalchemy import select, delete
from app.models.competiton_data import Competition, Fixture, Team
from app.crud import pool_crud, competition_crud
from app.services import leaderboard
from app.services.double_weeks import suggested_double_weeks, MAX_DOUBLE_WEEKS

router = APIRouter(tags=["Pool"])

# --------------------- POOLS --------------------- #

@router.get("/pools", response_model=List[PoolResponse])
async def get_pools(db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    pools = await pool_crud.get_all_pools(db)

    return pools

@router.get("/pools/{pool_id}", response_model=PoolWithUsers)
async def get_pool_by_id(pool_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    pool = await pool_crud.get_pool_by_id(db, pool_id)
    if not pool:
        raise HTTPException(status_code=404, detail="Pool not found")
    return pool

@router.post("/pools/create", response_model=PoolResponse, status_code=status.HTTP_201_CREATED)
async def create_pool(pool_data: PoolCreate, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    # created_by is authoritative from the token, not whatever the client sent.
    pool_data.created_by = current_user.id

    # Cups have no gameweek-by-gameweek season, so they can't run a pool
    # (Michael, 2026-12-16).
    competition = (await db.execute(
        select(Competition).where(Competition.id == pool_data.competition_id)
    )).scalar_one_or_none()
    if competition and (competition.type or "").lower() == "cup":
        raise HTTPException(status_code=400, detail="Cups can't be used for a pool. Pick a league instead.")

    # Between seasons (the season is over and next season's fixtures aren't
    # out yet) there's nothing left to pick, so no new pools until they are.
    upcoming = (await db.execute(
        select(Fixture.id).where(
            Fixture.competition_id == pool_data.competition_id,
            Fixture.kickoff_time > datetime.now(timezone.utc),
        ).limit(1)
    )).scalar_one_or_none()
    if competition and upcoming is None:
        raise HTTPException(
            status_code=400,
            detail=f"{competition.name}'s season has finished. You can start a pool once next season's fixtures are out.",
        )

    # get_pick_limits already resolves "no start_gameweek given" down to a
    # real gameweek (current, or a nominal 1 if the competition has no
    # fixtures synced yet) - reuse that instead of re-deriving it here,
    # since Pool.start_gameweek is NOT NULL and can't be left unresolved.
    limits = await competition_crud.get_pick_limits(
        db, pool_data.competition_id, pool_data.start_gameweek
    )
    if not pool_data.start_gameweek:
        pool_data.start_gameweek = limits["start_gameweek"]

    if pool_data.max_picks_per_team is None:
        pool_data.max_picks_per_team = limits["default_max_picks_per_team"]
    elif pool_data.max_picks_per_team < limits["min_max_picks_per_team"]:
        raise HTTPException(
            status_code=400,
            detail=(
                f"max_picks_per_team must be at least {limits['min_max_picks_per_team']} "
                f"for this league starting from gameweek {pool_data.start_gameweek} "
                f"({limits['remaining_gameweeks']} gameweeks remaining, "
                f"{limits['team_count']} teams) - a lower value would run out of "
                "distinct teams before the season ends."
            ),
        )

    if pool_data.has_lives is False:
        if pool_data.double_weeks is None:
            pool_data.double_weeks = suggested_double_weeks(
                limits["team_count"], pool_data.max_picks_per_team,
                limits["remaining_gameweeks"], limits["total_gameweeks"],
            )
        elif pool_data.double_weeks > MAX_DOUBLE_WEEKS:
            raise HTTPException(status_code=400, detail=f"A pool can have at most {MAX_DOUBLE_WEEKS} double weeks")
    else:
        pool_data.double_weeks = 0  # double weeks are points-only

    pool = await pool_crud.create_pool(db, pool_data)
    await pool_crud.join_pool(db,pool.id,pool_data.created_by)

    return pool

# --------------------- POOL USER STATS --------------------- #

@router.post("/pools/{pool_id}/join")
async def join_pool(pool_id: int, join_request: PoolJoinRequest, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Join a pool - always joins the authenticated caller, regardless of
    what user_id the request body carries."""
    user_stats = await pool_crud.join_pool(db, pool_id, current_user.id)
    return user_stats


@router.post("/pools/join_by_code")
async def join_pool_by_code(join_request: PoolJoinByCodeRequest, request: Request, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Join a pool by session code - always joins the authenticated caller.
    Wrong codes count towards the per-IP limit shared with invite links."""
    session_code = join_request.session_code
    ip = client_ip(request)
    invite_misses.attempt(ip)
    try:
        user_stats = await pool_crud.join_pool_by_code(db, session_code, current_user.id)
    except HTTPException as e:
        if e.status_code != 404:  # only a wrong code counts
            invite_misses.forgive_one(ip)
        raise
    except Exception:
        invite_misses.forgive_one(ip)
        raise
    invite_misses.forgive_one(ip)
    return user_stats

@router.get("/pools/{pool_id}/users", response_model=List[PoolUserStatsResponse])
async def get_users_in_pool(pool_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all users (and their stats) in a given pool"""
    try:
        users = await pool_crud.get_pool_users(db, pool_id)
        return users
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/users/{user_id}/pools", response_model=List[MyPoolStatsResponse])
async def get_user_pools(user_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Get all pools that a given user is in - only that user themselves may view this."""
    if user_id != current_user.id:
        raise HTTPException(status_code=403, detail="You can only view your own pools")
    try:
        pools = await pool_crud.get_user_pools(db, user_id)
        return [
            MyPoolStatsResponse(
                id=p.id,
                pool_id=p.pool_id,
                user_id=p.user_id,
                lives_left=p.lives_left,
                total_points=p.total_points,
                eliminated_gameweek=p.eliminated_gameweek,
                created_at=p.created_at,
                updated_at=p.updated_at,
                has_lives=p.pool.has_lives if p.pool else True,
                pinned_at=p.pinned_at,
            )
            for p in pools
        ]
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --------------------- LEADERBOARD --------------------- #
@router.get("/pools/{pool_id}/leaderboard", response_model=List[LeaderboardEntry])
async def get_pool_leaderboard(pool_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Displays all users in a pool and ranks the users based on their total points and lives"""
    return await leaderboard.get_leaderboard(db, pool_id)


@router.get("/pools/{pool_id}/team-leaderboard", response_model=List[TeamLeaderboardEntry])
async def get_pool_team_leaderboard(pool_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Ranks every team in the pool's league by the points players in this pool have earned picking them"""
    pool = await pool_crud.get_pool_by_id(db, pool_id)
    if not pool:
        raise HTTPException(status_code=404, detail="Pool not found")
    return await leaderboard.get_team_leaderboard(db, pool)


@router.get("/pools/{pool_id}/team-leaderboard/{team_id}", response_model=TeamPicksResponse)
async def get_pool_team_picks(pool_id: int, team_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """Every pick of one team in this pool - who picked it, when, the result and the points earned"""
    pool = await pool_crud.get_pool_by_id(db, pool_id)
    if not pool:
        raise HTTPException(status_code=404, detail="Pool not found")
    team = (await db.execute(select(Team).where(Team.id == team_id))).scalar_one_or_none()
    if not team or team.competition_id != pool.competition_id:
        raise HTTPException(status_code=404, detail="Team not found in this pool's league")
    picks = await leaderboard.get_team_picks(db, pool, team)
    return TeamPicksResponse(team_id=team.id, team_name=team.name, logo=team.logo, picks=picks)


# --------------------- POOL PICTURE --------------------- #
# Michael, 2027-01-01: the admin can give the pool a picture, shown instead
# of the format icon. Stored and served like profile photos: the app crops
# and resizes it to a small square JPEG, the URL is signed and changes with
# every new picture.

@router.put("/pools/{pool_id}/image", response_model=PoolImageOut)
async def upload_pool_image(
    body: PoolImageUpload,
    pool: Pool = Depends(require_pool_admin),
    db: AsyncSession = Depends(get_db),
):
    try:
        data, content_type = decode_upload(body.image)
    except ImageRejected as e:
        raise HTTPException(status_code=e.status_code, detail=e.detail)
    now = datetime.now(timezone.utc)
    existing = await db.get(PoolImage, pool.id)
    if existing:
        existing.image = data
        existing.content_type = content_type
        existing.updated_at = now
    else:
        db.add(PoolImage(pool_id=pool.id, image=data, content_type=content_type, updated_at=now))
    pool.image_updated_at = now
    await db.commit()
    return PoolImageOut(image_url=pool.image_url)


@router.delete("/pools/{pool_id}/image", response_model=PoolImageOut)
async def remove_pool_image(
    pool: Pool = Depends(require_pool_admin),
    db: AsyncSession = Depends(get_db),
):
    await db.execute(delete(PoolImage).where(PoolImage.pool_id == pool.id))
    pool.image_updated_at = None
    await db.commit()
    return PoolImageOut(image_url=None)


@router.get("/pools/{pool_id}/image/{token}")
async def get_pool_image(pool_id: int, token: str, db: AsyncSession = Depends(get_db)):
    """No auth header: the signed token in the URL is the permission. A
    stale token (the picture has since changed) is a 404."""
    pool = await db.get(Pool, pool_id)
    if not pool or not pool_image_token_matches(pool_id, pool.image_updated_at, token):
        raise HTTPException(status_code=404, detail="Not found")
    image = await db.get(PoolImage, pool_id)
    if not image:
        raise HTTPException(status_code=404, detail="Not found")
    return Response(
        content=image.image,
        media_type=image.content_type,
        headers={"Cache-Control": "private, max-age=31536000, immutable"},
    )


# --------------------- PIN TO HOME --------------------- #
# Michael, 2027-01-01: pinned pools always show on the Home screen, first.
# Per member, stored on their pool_user_stats row.

async def _membership(db: AsyncSession, pool_id: int, user_id: int) -> PoolUserStats:
    row = (
        await db.execute(
            select(PoolUserStats).where(PoolUserStats.pool_id == pool_id, PoolUserStats.user_id == user_id)
        )
    ).scalar_one_or_none()
    if not row:
        raise HTTPException(status_code=404, detail="You're not in this pool")
    return row


@router.put("/pools/{pool_id}/pin", response_model=PoolPinOut)
async def pin_pool(pool_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    row = await _membership(db, pool_id, current_user.id)
    if row.pinned_at is None:  # pinning again keeps its place
        row.pinned_at = datetime.now(timezone.utc)
        await db.commit()
    return PoolPinOut(pool_id=pool_id, pinned_at=row.pinned_at)


@router.delete("/pools/{pool_id}/pin", response_model=PoolPinOut)
async def unpin_pool(pool_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    row = await _membership(db, pool_id, current_user.id)
    row.pinned_at = None
    await db.commit()
    return PoolPinOut(pool_id=pool_id, pinned_at=None)


# --------------------- DELETE POOL --------------------- #
@router.delete("/pools/{pool_id}", status_code=status.HTTP_200_OK)
async def delete_pool(pool_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Delete a pool. Only the pool creator can delete it.
    This will also delete all associated user stats and picks.
    """
    result = await pool_crud.delete_pool(db, pool_id, current_user.id)
    return result


# --------------------- LEAVE POOL --------------------- #
@router.delete("/pools/{pool_id}/leave", status_code=status.HTTP_200_OK)
async def leave_pool(pool_id: int, db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Leave a pool. Users can leave pools they've joined.
    Pool creators cannot leave - they must delete the pool instead.
    """
    result = await pool_crud.leave_pool(db, pool_id, current_user.id)
    return result