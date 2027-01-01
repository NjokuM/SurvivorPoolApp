"""Reporting pictures (Michael, 2027-01-01; App Store guideline 1.2).

Members report a pool picture or another player's profile photo from the
app. Reports are stored, logged, and (if REPORTS_NOTIFY_USER_ID is set)
pushed to that account. They're reviewed with the cron secret:

  GET  /admin/reports                  open reports, newest first
  POST /admin/reports/{id}/remove      take the picture down, close its reports
  POST /admin/reports/{id}/dismiss     keep the picture, close its reports
"""
import os
from datetime import datetime, timezone
from typing import List, Literal, Optional

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.dependencies.security import get_current_user, verify_cron
from app.models.pool import Pool, PoolImage, PoolUserStats
from app.models.report import ContentReport
from app.models.user import User, UserAvatar
from app.models.notification import PushToken
from app.services.push_notifications import send_push_notification
from app.utils.avatars import avatar_url, pool_image_url

router = APIRouter(tags=["Reports"])


class ReportCreate(BaseModel):
    kind: Literal["pool_image", "avatar"]
    pool_id: Optional[int] = None
    user_id: Optional[int] = None
    reason: Optional[str] = Field(None, max_length=500)


class ReportReceived(BaseModel):
    id: int


async def _member(db: AsyncSession, pool_id: int, user_id: int) -> bool:
    row = await db.execute(
        select(PoolUserStats.id).where(PoolUserStats.pool_id == pool_id, PoolUserStats.user_id == user_id)
    )
    return row.first() is not None


async def _share_a_pool(db: AsyncSession, a: int, b: int) -> bool:
    mine = select(PoolUserStats.pool_id).where(PoolUserStats.user_id == a)
    row = await db.execute(
        select(PoolUserStats.id).where(PoolUserStats.user_id == b, PoolUserStats.pool_id.in_(mine))
    )
    return row.first() is not None


async def _notify(db: AsyncSession, kind: str, background: BackgroundTasks) -> None:
    """Push to the reviewer's account, if one is set. Never fails or holds up
    the report: the token lookup is guarded, and the push itself runs after
    the response has gone."""
    raw = (os.getenv("REPORTS_NOTIFY_USER_ID") or "").strip()
    if not raw.isdigit():
        return
    try:
        token = (
            await db.execute(select(PushToken.token).where(PushToken.user_id == int(raw)))
        ).scalar_one_or_none()
    except Exception as e:  # the report is already saved
        print(f"Report push skipped: {e!r}")
        return
    if not token:
        return
    what = "A pool picture" if kind == "pool_image" else "A profile photo"
    background.add_task(send_push_notification, token, "New report", f"{what} was reported. Review it in the admin reports.")


@router.post("/reports", response_model=ReportReceived, status_code=status.HTTP_201_CREATED)
async def report_picture(
    body: ReportCreate,
    background: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Report a picture you can see. Reporting the same picture twice keeps
    one open report."""
    if body.kind == "pool_image":
        pool = await db.get(Pool, body.pool_id) if body.pool_id else None
        if not pool or not await _member(db, pool.id, current_user.id):
            raise HTTPException(status_code=404, detail="Pool not found")
        if pool.image_updated_at is None:
            raise HTTPException(status_code=400, detail="This pool has no picture")
        target = dict(pool_id=pool.id, user_id=None)
        version = pool.image_updated_at
    else:
        user = await db.get(User, body.user_id) if body.user_id else None
        if not user or user.id == current_user.id or not await _share_a_pool(db, current_user.id, user.id):
            raise HTTPException(status_code=404, detail="Player not found")
        if user.avatar_updated_at is None:
            raise HTTPException(status_code=400, detail="This player has no photo")
        target = dict(pool_id=None, user_id=user.id)
        version = user.avatar_updated_at

    existing = (
        await db.execute(
            select(ContentReport).where(
                ContentReport.reporter_id == current_user.id,
                ContentReport.kind == body.kind,
                ContentReport.pool_id == target["pool_id"] if target["pool_id"] else ContentReport.pool_id.is_(None),
                ContentReport.user_id == target["user_id"] if target["user_id"] else ContentReport.user_id.is_(None),
                ContentReport.image_version == version,
                ContentReport.resolved_at.is_(None),
            )
        )
    ).scalars().first()
    if existing:
        return ReportReceived(id=existing.id)

    report = ContentReport(
        reporter_id=current_user.id, kind=body.kind, image_version=version,
        reason=(body.reason or "").strip() or None, **target,
    )
    db.add(report)
    await db.commit()
    print(f"CONTENT REPORT {report.id}: {body.kind} pool={target['pool_id']} user={target['user_id']} by user {current_user.id}")
    await _notify(db, body.kind, background)
    return ReportReceived(id=report.id)


# --------------------- REVIEW (cron secret) --------------------- #

class OpenReport(BaseModel):
    id: int
    kind: str
    pool_id: Optional[int] = None
    user_id: Optional[int] = None
    reporter_id: int
    reason: Optional[str] = None
    created_at: datetime
    # Where to look at the picture (relative to the API), null if it has
    # since been changed or removed.
    image_url: Optional[str] = None


def _same_target(report: ContentReport):
    return (
        ContentReport.kind == report.kind,
        ContentReport.pool_id == report.pool_id if report.pool_id else ContentReport.pool_id.is_(None),
        ContentReport.user_id == report.user_id if report.user_id else ContentReport.user_id.is_(None),
        ContentReport.resolved_at.is_(None),
    )


async def _current_url(db: AsyncSession, report: ContentReport) -> Optional[str]:
    if report.kind == "pool_image":
        pool = await db.get(Pool, report.pool_id)
        return pool_image_url(pool.id, pool.image_updated_at) if pool else None
    user = await db.get(User, report.user_id)
    return avatar_url(user.id, user.avatar_updated_at) if user else None


@router.get("/admin/reports", response_model=List[OpenReport], dependencies=[Depends(verify_cron)])
async def open_reports(db: AsyncSession = Depends(get_db)):
    rows = (
        await db.execute(
            select(ContentReport).where(ContentReport.resolved_at.is_(None)).order_by(ContentReport.created_at.desc())
        )
    ).scalars().all()
    return [
        OpenReport(
            id=r.id, kind=r.kind, pool_id=r.pool_id, user_id=r.user_id, reporter_id=r.reporter_id,
            reason=r.reason, created_at=r.created_at, image_url=await _current_url(db, r),
        )
        for r in rows
    ]


async def _resolve(db: AsyncSession, report: ContentReport, resolution: str) -> int:
    result = await db.execute(
        update(ContentReport)
        .where(*_same_target(report))
        .values(resolved_at=datetime.now(timezone.utc), resolution=resolution)
        .execution_options(synchronize_session=False)
    )
    return result.rowcount


async def _open_report(db: AsyncSession, report_id: int) -> ContentReport:
    report = await db.get(ContentReport, report_id)
    if not report or report.resolved_at is not None:
        raise HTTPException(status_code=404, detail="No open report with that id")
    return report


@router.post("/admin/reports/{report_id}/remove", dependencies=[Depends(verify_cron)])
async def remove_reported_picture(report_id: int, db: AsyncSession = Depends(get_db)):
    """Take the picture down (whatever version is up now) and close every
    open report on it."""
    report = await _open_report(db, report_id)
    if report.kind == "pool_image":
        await db.execute(delete(PoolImage).where(PoolImage.pool_id == report.pool_id))
        pool = await db.get(Pool, report.pool_id)
        if pool:
            pool.image_updated_at = None
    else:
        await db.execute(delete(UserAvatar).where(UserAvatar.user_id == report.user_id))
        user = await db.get(User, report.user_id)
        if user:
            user.avatar_updated_at = None
    closed = await _resolve(db, report, "removed")
    await db.commit()
    return {"removed": True, "reports_closed": closed}


@router.post("/admin/reports/{report_id}/dismiss", dependencies=[Depends(verify_cron)])
async def dismiss_report(report_id: int, db: AsyncSession = Depends(get_db)):
    report = await _open_report(db, report_id)
    closed = await _resolve(db, report, "kept")
    await db.commit()
    return {"removed": False, "reports_closed": closed}
