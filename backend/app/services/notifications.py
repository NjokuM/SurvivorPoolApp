"""
Pick-deadline reminders and pick-result notifications.

Deadline model (see results.py): a pick is valid against any not-yet-kicked-off
fixture in a gameweek, so the real deadline is the LAST fixture's kickoff, not
the first - but reminders are anchored to the FIRST kickoff, since that's the
meaningful "the week is starting" moment for a player who hasn't picked yet.

Three reminder types, each logged in NotificationLog so a ~30-min scheduler
tick never re-sends one:
- day_before:     ~24h before the gameweek's first kickoff, once.
- four_hour:       ~4h before the gameweek's first kickoff, once.
- daily_unpicked: once per calendar day the reminder window is open and the
                   user is still unpicked, skipped on any day day_before or
                   four_hour already fired (so a user isn't double-pinged the
                   same day).
"""
from datetime import datetime, timedelta, timezone, date
from typing import List
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, distinct
from app.models.competiton_data import Fixture, Team
from app.models.pool import Pool, PoolUserStats
from app.models.pick import Pick
from app.models.user import User
from app.models.notification import PushToken, NotificationLog
from app.services.push_notifications import send_push_notification
from app.services import double_weeks

try:  # Push times are in UK time (voice.md 9); tzdata ships in requirements.
    from zoneinfo import ZoneInfo
    _LONDON = ZoneInfo("Europe/London")
except Exception:  # pragma: no cover - no tz database: fall back to UTC
    _LONDON = timezone.utc


def _uk_time(when: datetime) -> str:
    """'12:30' in UK time."""
    if when.tzinfo is None:
        when = when.replace(tzinfo=timezone.utc)
    return when.astimezone(_LONDON).strftime("%H:%M")


def _uk_day(when: datetime) -> str:
    """'Saturday' in UK time."""
    if when.tzinfo is None:
        when = when.replace(tzinfo=timezone.utc)
    return when.astimezone(_LONDON).strftime("%A")

# Half-width of each reminder's trigger window - wide enough that a 30-min
# cron cadence can't skip past it entirely.
_WINDOW = timedelta(minutes=45)


async def _get_push_token(db: AsyncSession, user_id: int) -> "str | None":
    res = await db.execute(select(PushToken).where(PushToken.user_id == user_id))
    row = res.scalar_one_or_none()
    return row.token if row else None


async def _already_sent(
    db: AsyncSession, user_id: int, pool_id: int, gameweek: int,
    notification_type: str, sent_date: date,
) -> bool:
    res = await db.execute(
        select(NotificationLog).where(
            NotificationLog.user_id == user_id,
            NotificationLog.pool_id == pool_id,
            NotificationLog.gameweek == gameweek,
            NotificationLog.notification_type == notification_type,
            NotificationLog.sent_date == sent_date,
        )
    )
    return res.scalar_one_or_none() is not None


async def _log_sent(
    db: AsyncSession, user_id: int, pool_id: int, gameweek: int,
    notification_type: str, sent_date: date,
):
    db.add(NotificationLog(
        user_id=user_id, pool_id=pool_id, gameweek=gameweek,
        notification_type=notification_type, sent_date=sent_date,
    ))
    await db.commit()


async def _open_gameweek_windows(db: AsyncSession, pool: Pool) -> List[dict]:
    """Gameweeks for this pool whose first kickoff is within a reminder
    window of today, and whose picking deadline (last kickoff) hasn't
    passed yet."""
    now = datetime.now(timezone.utc)
    res = await db.execute(
        select(Fixture).where(Fixture.competition_id == pool.competition_id)
    )
    fixtures = res.scalars().all()

    by_gw = {}
    for f in fixtures:
        by_gw.setdefault(f.gameweek, []).append(f)

    windows = []
    for gw, gw_fixtures in by_gw.items():
        if gw < pool.start_gameweek:
            continue
        first_kickoff = min(f.kickoff_time for f in gw_fixtures)
        last_kickoff = max(f.kickoff_time for f in gw_fixtures)
        if first_kickoff.tzinfo is None:
            first_kickoff = first_kickoff.replace(tzinfo=timezone.utc)
        if last_kickoff.tzinfo is None:
            last_kickoff = last_kickoff.replace(tzinfo=timezone.utc)

        if now >= last_kickoff:
            continue  # deadline already passed, nothing to remind about
        if now < first_kickoff - timedelta(days=1) - _WINDOW:
            continue  # too early - reminder window hasn't opened yet

        windows.append({
            "gameweek": gw, "first_kickoff": first_kickoff, "last_kickoff": last_kickoff,
        })
    return windows


async def _unpicked_eligible_members(db: AsyncSession, pool: Pool, gameweek: int) -> List[PoolUserStats]:
    picked_res = await db.execute(
        select(distinct(Pick.user_id))
        .join(Fixture, Fixture.id == Pick.fixture_id)
        .where(Pick.pool_id == pool.id, Fixture.gameweek == gameweek)
    )
    already_picked = {row[0] for row in picked_res.all()}

    stats_res = await db.execute(select(PoolUserStats).where(PoolUserStats.pool_id == pool.id))
    members = stats_res.scalars().all()

    eligible = []
    for stats in members:
        if stats.user_id in already_picked:
            continue
        if pool.has_lives and stats.lives_left <= 0:
            continue  # already eliminated, nothing to remind about
        eligible.append(stats)
    return eligible


async def check_and_send_deadline_reminders(db: AsyncSession) -> dict:
    """Call on every scheduler tick (~30 min). Cheap: pure DB reads unless
    there's actually something to send, no external API calls."""
    now = datetime.now(timezone.utc)
    today = now.date()
    sent_counts = {"day_before": 0, "four_hour": 0, "daily_unpicked": 0}

    pools_res = await db.execute(select(Pool).where(Pool.is_active == True))
    pools = pools_res.scalars().all()

    for pool in pools:
        windows = await _open_gameweek_windows(db, pool)
        for w in windows:
            gw = w["gameweek"]
            first_kickoff = w["first_kickoff"]

            eligible = await _unpicked_eligible_members(db, pool, gw)
            if not eligible:
                continue

            day_before_at = first_kickoff - timedelta(hours=24)
            four_hour_at = first_kickoff - timedelta(hours=4)
            in_day_before_window = day_before_at - _WINDOW <= now <= day_before_at + _WINDOW
            in_four_hour_window = four_hour_at - _WINDOW <= now <= four_hour_at + _WINDOW
            daily_window_open = now >= day_before_at

            for stats in eligible:
                user_res = await db.execute(select(User).where(User.id == stats.user_id))
                user = user_res.scalar_one_or_none()
                if not user or not user.notifications_enabled or not user.deadline_reminders_enabled:
                    continue
                token = await _get_push_token(db, user.id)
                if not token:
                    continue

                day_before_already_logged = await _already_sent(db, user.id, pool.id, gw, "day_before", today)
                four_hour_already_logged = await _already_sent(db, user.id, pool.id, gw, "four_hour", today)

                if in_day_before_window and not day_before_already_logged:
                    ok = await send_push_notification(
                        token, pool.name,
                        f"Gameweek {gw} starts {_uk_day(first_kickoff)} at {_uk_time(first_kickoff)}. You haven’t picked yet.",
                        data={"pool_id": pool.id, "gameweek": gw, "type": "day_before"},
                    )
                    if ok:
                        await _log_sent(db, user.id, pool.id, gw, "day_before", today)
                        sent_counts["day_before"] += 1
                        day_before_already_logged = True

                if in_four_hour_window and not four_hour_already_logged:
                    ok = await send_push_notification(
                        token, pool.name,
                        f"Gameweek {gw} starts at {_uk_time(first_kickoff)} today. Make your pick before then.",
                        data={"pool_id": pool.id, "gameweek": gw, "type": "four_hour"},
                    )
                    if ok:
                        await _log_sent(db, user.id, pool.id, gw, "four_hour", today)
                        sent_counts["four_hour"] += 1
                        four_hour_already_logged = True

                # Skip the daily nudge on any day day_before or four_hour
                # already fired for this (user, pool, gameweek) - checked
                # against the log (sent on THIS call or an earlier one
                # today), not a per-call-only flag.
                if (
                    daily_window_open
                    and not day_before_already_logged
                    and not four_hour_already_logged
                    and not await _already_sent(db, user.id, pool.id, gw, "daily_unpicked", today)
                ):
                    # Reminders stay open until the last kickoff, so the
                    # daily nudge can land after the gameweek has started.
                    daily_body = (
                        f"Gameweek {gw} has started. You can still pick from the games that haven’t kicked off."
                        if now >= first_kickoff
                        else f"Gameweek {gw} starts {_uk_day(first_kickoff)} at {_uk_time(first_kickoff)}. You haven’t picked yet."
                    )
                    ok = await send_push_notification(
                        token, pool.name,
                        daily_body,
                        data={"pool_id": pool.id, "gameweek": gw, "type": "daily_unpicked"},
                    )
                    if ok:
                        await _log_sent(db, user.id, pool.id, gw, "daily_unpicked", today)
                        sent_counts["daily_unpicked"] += 1

    return {"checked_at": now.isoformat(), "sent": sent_counts}


async def _team_name(db: AsyncSession, team_id) -> str | None:
    if not team_id:
        return None
    team = (await db.execute(select(Team).where(Team.id == team_id))).scalar_one_or_none()
    return team.name if team else None


async def _match_sentence(db: AsyncSession, pick: Pick) -> str:
    """"Arsenal beat Everton 2–1" / "Arsenal drew 1–1 with Everton" /
    "Arsenal lost 1–2 to Everton" (voice.md 9). The score is left out if
    the fixture has none."""
    fixture = (await db.execute(select(Fixture).where(Fixture.id == pick.fixture_id))).scalar_one_or_none()
    team = await _team_name(db, pick.team_id) or "Your team"
    opponent = None
    score = ""
    if fixture:
        is_home = fixture.home_team_id == pick.team_id
        opponent = await _team_name(db, fixture.away_team_id if is_home else fixture.home_team_id)
        if fixture.home_goals is not None and fixture.away_goals is not None:
            ours, theirs = (fixture.home_goals, fixture.away_goals) if is_home else (fixture.away_goals, fixture.home_goals)
            score = f" {ours}–{theirs}"
    result_value = pick.result.value if hasattr(pick.result, "value") else pick.result
    if result_value == "WIN":
        return f"{team} beat {opponent}{score}" if opponent else f"{team} won{score}"
    if result_value == "DRAW":
        return f"{team} drew{score} with {opponent}" if opponent else f"{team} drew{score}"
    return f"{team} lost{score} to {opponent}" if opponent else f"{team} lost{score}"


def _points_phrase(points: int) -> str:
    return f"+{points} point." if points == 1 else f"+{points} points."


async def _lives_left(db: AsyncSession, pool_id: int, user_id: int):
    stats = (await db.execute(
        select(PoolUserStats).where(PoolUserStats.pool_id == pool_id, PoolUserStats.user_id == user_id)
    )).scalar_one_or_none()
    return stats.lives_left if stats else None


def _life_lost_phrase(lives_left) -> str:
    if lives_left is None:
        return "You lose a life."
    if lives_left <= 0:
        return "That was your last life, so you’re out."
    return f"You lose a life, {lives_left} left."


async def notify_pick_results(db: AsyncSession, picks: List[Pick]) -> int:
    """Send a "your pick was processed" notification for each newly-scored
    pick (including NP/missed-pick records). Called right after
    process_gameweek_results commits its changes. Never raises - a push
    failure must not roll back or interrupt results processing.

    Double weeks (two picks in one gameweek) are deduped per pick rather
    than per gameweek, since the two matches usually finish on different
    days; if both are scored in the same run they're combined into one."""
    sent = 0
    today = datetime.now(timezone.utc).date()

    # Group this run's picks by member + pool + gameweek.
    groups: dict = {}
    for pick in picks:
        fixture_res = await db.execute(select(Fixture).where(Fixture.id == pick.fixture_id))
        fixture = fixture_res.scalar_one_or_none()
        if not fixture or fixture.gameweek is None:
            continue
        groups.setdefault((pick.user_id, pick.pool_id, fixture.gameweek), []).append(pick)

    for (user_id, pool_id, gameweek), group in groups.items():
        pool_res = await db.execute(select(Pool).where(Pool.id == pool_id))
        pool = pool_res.scalar_one_or_none()
        if not pool:
            continue

        is_double = await double_weeks.is_active(db, pool_id, user_id, gameweek)
        if is_double:
            log_types = [f"pick_result:{p.id}" for p in group]
            if all([await _already_sent(db, user_id, pool_id, gameweek, t, today) for t in log_types]):
                continue
        else:
            log_types = ["pick_result"]
            if await _already_sent(db, user_id, pool_id, gameweek, "pick_result", today):
                continue

        user_res = await db.execute(select(User).where(User.id == user_id))
        user = user_res.scalar_one_or_none()
        if not user or not user.notifications_enabled or not user.result_notifications_enabled:
            continue
        token = await _get_push_token(db, user.id)
        if not token:
            continue

        pick = group[0]
        result_value = pick.result.value if hasattr(pick.result, "value") else pick.result

        if is_double:
            parts = [await _match_sentence(db, p) for p in group]
            points = sum(p.points or 0 for p in group)
            body = f"Double week: {', '.join(parts)}. {_points_phrase(points)}"
        elif result_value == "NP":
            if pool.has_lives:
                lives_left = await _lives_left(db, pool_id, user_id)
                if lives_left is not None and lives_left <= 0:
                    body = f"You missed Gameweek {gameweek}. That was your last life, so you’re out."
                else:
                    left = f" {lives_left} left." if lives_left is not None else ""
                    body = f"You missed Gameweek {gameweek} and lose a life.{left}"
            else:
                body = f"You missed Gameweek {gameweek}. No points this week."
        else:
            sentence = await _match_sentence(db, pick)
            if result_value in ("WIN", "DRAW"):
                body = f"{sentence}. {_points_phrase(pick.points or 0)}"
            elif pool.has_lives:
                body = f"{sentence}. {_life_lost_phrase(await _lives_left(db, pool_id, user_id))}"
            else:
                body = f"{sentence}. No points this week."

        ok = await send_push_notification(
            token, pool.name, body,
            data={"pool_id": pool_id, "gameweek": gameweek, "type": "pick_result"},
        )
        if ok:
            for log_type in log_types:
                await _log_sent(db, user_id, pool_id, gameweek, log_type, today)
            sent += 1

    return sent
