# app/services/live_scores.py
"""
Live scores from football-data.org (Michael, 2026-12-16).

API-Football stays the source of truth: it sets `Fixture.status` and the
final score, and results (points, lives) are only processed once it says
"FT". This module only adds what happens *during* a match, in separate
columns, so a delayed or wrong live score can never score a pick:

    home_goals / away_goals   the live score (overwritten at full time)
    live_status               IN_PLAY | PAUSED (half time) | FINISHED
    live_minute               the match minute, when the feed has it (the
                              free plan doesn't; we don't guess - Michael
                              found a worked-out minute misleading, 2026-12-19)
    live_updated_at           when we last heard
    live_second_half_at       when the second half started (seen, or assumed)

The one exception to leaving `status` alone: while a match is in play we
keep its in-play status (1H / HT / 2H) current, because API-Football only
syncs now and then and a stale "HT" showed all through the second half
(2026-12-19). Finished statuses (FT etc.) are never written here.

One request covers every live match in every covered league, so polling
every POLL_SECONDS uses 1 of the free plan's 10 requests a minute. Nothing is
requested unless a match in a league with a pool is in play. The response
headers say how many requests are left this minute; at 0 we wait for the
reset (https://docs.football-data.org/general/v4/lookup_tables.html).

The Irish leagues aren't on football-data.org's free plan; they keep the
smart-sync updates from API-Football.
"""
import asyncio
import os
import re
import unicodedata
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.competiton_data import Competition, Fixture, Team
from app.models.pool import Pool

BASE_URL = "https://api.football-data.org/v4"
# Every 30s: int and prod share one key, so 4 of the free plan's 10
# requests a minute (Michael found scores lagging, 2026-12-19).
POLL_SECONDS = 30
# A match is "in its live window" from kick-off until this long after.
LIVE_WINDOW = timedelta(hours=2, minutes=45)
# Their kick-off and ours may differ slightly (or be rescheduled by minutes).
KICKOFF_TOLERANCE = timedelta(minutes=15)
NOT_PLAYING = {"FT", "AET", "PEN", "PST", "CANC", "ABD"}

# API-Football league id -> football-data.org competition code.
COMPETITION_CODES: Dict[int, str] = {
    39: "PL",    # Premier League
    40: "ELC",   # Championship
    140: "PD",   # La Liga
    135: "SA",   # Serie A
    78: "BL1",   # Bundesliga
    61: "FL1",   # Ligue 1
    88: "DED",   # Eredivisie
    94: "PPL",   # Primeira Liga
}

LIVE_STATUSES = {"IN_PLAY", "PAUSED", "FINISHED"}
# API-Football statuses we may overwrite with the live phase.
IN_PLAY_STATUSES = {"", "NS", "TBD", "1H", "HT", "2H"}
# If we never saw half time end (e.g. the server restarted during it), a
# match still in play this long after kick-off is in its second half.
SECOND_HALF_GUESS = timedelta(minutes=62)

# Set from the response headers when the minute's allowance runs out.
_paused_until: Optional[datetime] = None

# Grading at full time (Michael, 2026-12-26). When the feed says a match has
# finished, we ask for the usual API-Football sync for its league instead of
# waiting up to 30 minutes for the smart-sync tick. API-Football (100
# requests a day, free) usually marks "FT" a few minutes after the whistle,
# so: first try a little after the feed's full time, so matches ending
# together share one request; then retry a few times; then leave it to the
# smart-sync tick. Results still only ever come from API-Football.
SETTLE_FIRST_DELAY = timedelta(minutes=2)
SETTLE_RETRY_DELAY = timedelta(minutes=5)
SETTLE_MAX_ATTEMPTS = 3
# competition id -> {"due": when to try, "attempts": tries so far}
_settle: Dict[int, dict] = {}
_settle_task: Optional["asyncio.Task"] = None


def full_time_sync_enabled() -> bool:
    """FULL_TIME_SYNC=off turns it off (int, to save the shared quota)."""
    return os.getenv("FULL_TIME_SYNC", "on").lower() != "off"


def api_key() -> Optional[str]:
    return os.getenv("FOOTBALL_DATA_API_KEY")


# ---------------------------------------------------------------------------
# Matching their matches to our fixtures

_DROP = {"fc", "afc", "cf", "sc", "ac", "ssc", "as", "club", "de", "calcio"}


def normalize_name(name: Optional[str]) -> str:
    """'Brighton & Hove Albion FC' -> 'brighton hove albion'."""
    text = unicodedata.normalize("NFD", name or "")
    text = "".join(ch for ch in text if unicodedata.category(ch) != "Mn").lower()
    words = re.sub(r"[^a-z0-9 ]", " ", text).split()
    return " ".join(w for w in words if w not in _DROP)


# Clubs football-data.org knows by a different name than API-Football does.
# Their normalized name -> ours. Found by pairing a weekend of real results
# (2026-12-12/14) across every covered league: 58 of 60 paired on names
# alone; these were the other two.
ALIASES = {
    "stade rennais 1901": "rennes",
    "stade rennais": "rennes",
    "vitoria": "guimaraes",  # "Vitória SC" (SC is dropped when normalizing)
}


def names_match(ours: Optional[str], *theirs: Optional[str]) -> bool:
    """Our team name against their name / shortName / tla: equal, one
    starting with the other ('leeds' / 'leeds united'), or every word of one
    inside the other ('lens' / 'racing club de lens', 'estac troyes' /
    'troyes'). Matching a fixture needs both teams to match, at the same
    kick-off, so this can afford to be generous."""
    a = normalize_name(ours)
    if not a:
        return False
    a_words = set(a.split())
    for candidate in theirs:
        b = normalize_name(candidate)
        b = ALIASES.get(b, b)
        if not b:
            continue
        b_words = set(b.split())
        if a == b or a.startswith(b + " ") or b.startswith(a + " "):
            return True
        if a_words <= b_words or b_words <= a_words:
            return True
    return False


def _parse_time(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def _as_utc(value: datetime) -> datetime:
    return value if value.tzinfo else value.replace(tzinfo=timezone.utc)


def find_fixture(match: dict, fixtures: List[Fixture], teams: Dict[int, Team]) -> Optional[Fixture]:
    """Our fixture for one of their matches. In order:
    1. the football-data id we remembered last time;
    2. the fixture kicking off at about the same time with both teams'
       names matching;
    3. the only fixture in the list with both names matching, whatever the
       time (our kick-off can lag a reschedule until the next refresh).
    Ambiguous or no match -> None, and the fixture is left alone."""
    for f in fixtures:
        if f.fd_match_id is not None and f.fd_match_id == match.get("id"):
            return f
    kickoff = _parse_time(match["utcDate"])
    home, away = match.get("homeTeam") or {}, match.get("awayTeam") or {}

    def both_match(f: Fixture) -> bool:
        return names_match(getattr(teams.get(f.home_team_id), "name", None), home.get("name"), home.get("shortName"), home.get("tla")) \
            and names_match(getattr(teams.get(f.away_team_id), "name", None), away.get("name"), away.get("shortName"), away.get("tla"))

    named = [f for f in fixtures if f.fd_match_id is None and both_match(f)]
    on_time = [f for f in named if abs(_as_utc(f.kickoff_time) - kickoff) <= KICKOFF_TOLERANCE]
    if len(on_time) == 1:
        return on_time[0]
    if not on_time and len(named) == 1:
        return named[0]
    return None


# ---------------------------------------------------------------------------
# Applying a match

def apply_match(fixture: Fixture, match: dict, now: datetime) -> bool:
    """Copy their live state onto our fixture. Only ever writes an in-play
    `status` (1H / HT / 2H), never a finished one. Returns True if anything
    changed."""
    status = match.get("status")
    if status not in LIVE_STATUSES or (fixture.status or "") in NOT_PLAYING:
        return False
    score = (match.get("score") or {}).get("fullTime") or {}
    home, away = score.get("home"), score.get("away")
    before = (fixture.fd_match_id, fixture.live_status, fixture.live_minute, fixture.home_goals,
              fixture.away_goals, fixture.status, fixture.live_second_half_at)

    if status == "IN_PLAY" and fixture.live_second_half_at is None:
        if fixture.live_status == "PAUSED":
            fixture.live_second_half_at = now  # we saw half time end
        elif fixture.kickoff_time is not None and now - _as_utc(fixture.kickoff_time) >= SECOND_HALF_GUESS:
            fixture.live_second_half_at = _as_utc(fixture.kickoff_time) + SECOND_HALF_GUESS

    fixture.fd_match_id = match.get("id")
    fixture.live_status = status
    fixture.live_minute = match.get("minute") if status == "IN_PLAY" else None
    if (fixture.status or "") in IN_PLAY_STATUSES and status in ("IN_PLAY", "PAUSED"):
        fixture.status = "HT" if status == "PAUSED" else ("2H" if fixture.live_second_half_at else "1H")
    if home is not None and away is not None:
        fixture.home_goals, fixture.away_goals = home, away
    fixture.live_updated_at = now

    return before != (fixture.fd_match_id, fixture.live_status, fixture.live_minute, fixture.home_goals,
                      fixture.away_goals, fixture.status, fixture.live_second_half_at)


# ---------------------------------------------------------------------------
# One polling step

async def fixtures_in_play(db: AsyncSession, now: datetime) -> List[Fixture]:
    """Fixtures in their live window, in covered leagues with at least one
    pool, that API-Football hasn't finished yet."""
    pooled = select(Pool.competition_id).where(Pool.competition_id.isnot(None))
    rows = await db.execute(
        select(Fixture)
        .join(Competition, Competition.id == Fixture.competition_id)
        .where(
            Competition.external_id.in_(list(COMPETITION_CODES)),
            Fixture.competition_id.in_(pooled),
            Fixture.kickoff_time <= now,
            Fixture.kickoff_time >= now - LIVE_WINDOW,
        )
    )
    return [f for f in rows.scalars().all() if (f.status or "") not in NOT_PLAYING]


async def fetch_matches(codes: List[str], date_from: str, date_to: str) -> Optional[List[dict]]:
    """One request for every match in `codes` between the dates. Honours the
    throttling headers; returns None if we're waiting for the reset."""
    global _paused_until
    now = datetime.now(timezone.utc)
    if _paused_until and now < _paused_until:
        return None
    async with httpx.AsyncClient(timeout=15) as client:
        res = await client.get(
            f"{BASE_URL}/matches",
            headers={"X-Auth-Token": api_key() or ""},
            params={"competitions": ",".join(sorted(codes)), "dateFrom": date_from, "dateTo": date_to},
        )
    remaining = res.headers.get("x-requests-available-minute")
    reset = res.headers.get("x-requestcounter-reset")
    if res.status_code == 429 or (remaining is not None and remaining.isdigit() and int(remaining) == 0):
        _paused_until = now + timedelta(seconds=int(reset) if reset and reset.isdigit() else 60)
    if res.status_code == 429:
        return None
    res.raise_for_status()
    return res.json().get("matches", [])


async def update_live_scores(db: AsyncSession, now: Optional[datetime] = None) -> Dict:
    """Check for live matches and update their fixtures. Safe to call often:
    no request is made unless a pooled match is in play."""
    now = now or datetime.now(timezone.utc)
    if not api_key():
        return {"status": "skipped", "reason": "no FOOTBALL_DATA_API_KEY"}

    fixtures = await fixtures_in_play(db, now)
    if not fixtures:
        return {"status": "skipped", "reason": "no matches in play"}

    comps = (await db.execute(
        select(Competition).where(Competition.id.in_({f.competition_id for f in fixtures}))
    )).scalars().all()
    codes = [COMPETITION_CODES[c.external_id] for c in comps if c.external_id in COMPETITION_CODES]
    days = sorted({_as_utc(f.kickoff_time).date() for f in fixtures})
    # football-data.org's dateTo is exclusive: dateFrom == dateTo returns no
    # matches at all, so ask up to the day after the last kick-off
    # (found live on prod, 2026-12-19).
    matches = await fetch_matches(codes, days[0].isoformat(), (days[-1] + timedelta(days=1)).isoformat())
    if matches is None:
        return {"status": "waiting", "reason": "request limit reached; waiting for the reset"}

    team_ids = {f.home_team_id for f in fixtures} | {f.away_team_id for f in fixtures}
    teams = {t.id: t for t in (await db.execute(select(Team).where(Team.id.in_(team_ids)))).scalars().all()}

    updated, unmatched, finished = 0, 0, set()
    for match in matches:
        if match.get("status") not in LIVE_STATUSES:
            continue
        fixture = find_fixture(match, fixtures, teams)
        if fixture is None:
            unmatched += 1
            continue
        was_finished = fixture.live_status == "FINISHED"
        if apply_match(fixture, match, now):
            updated += 1
            if fixture.live_status == "FINISHED" and not was_finished:
                finished.add(fixture.competition_id)
    await db.commit()
    return {"status": "ok", "in_play": len(fixtures), "updated": updated, "unmatched": unmatched,
            "finished_competitions": sorted(finished)}


# ---------------------------------------------------------------------------
# Full time: ask API-Football for the result

def schedule_settle(competition_ids, now: datetime) -> None:
    """A match in these leagues just finished on the feed. A league already
    waiting keeps its time, so matches ending together share one request."""
    for comp_id in competition_ids:
        _settle.setdefault(comp_id, {"due": now + SETTLE_FIRST_DELAY, "attempts": 0})


async def _awaiting_result(db: AsyncSession, comp_id: int, now: datetime) -> bool:
    """A match the feed has finished that API-Football hasn't yet."""
    rows = await db.execute(
        select(Fixture.status).where(
            Fixture.competition_id == comp_id,
            Fixture.live_status == "FINISHED",
            Fixture.kickoff_time >= now - LIVE_WINDOW,
        )
    )
    return any((status or "") not in NOT_PLAYING for status in rows.scalars().all())


async def settle_due(db: AsyncSession, now: Optional[datetime] = None) -> List[int]:
    """Sync and grade each league whose full-time check is due. Returns the
    leagues synced."""
    from app.services.scheduler import sync_and_process_competition

    now = now or datetime.now(timezone.utc)
    synced = []
    for comp_id in [c for c, job in _settle.items() if job["due"] <= now]:
        job = _settle[comp_id]
        job["attempts"] += 1
        # Book the next try (or give up) *before* trying, so an error can't
        # leave the job due and spend a request on every loop.
        if job["attempts"] >= SETTLE_MAX_ATTEMPTS:
            del _settle[comp_id]  # over to the smart-sync tick
        else:
            job["due"] = now + SETTLE_RETRY_DELAY
        try:
            await sync_and_process_competition(db, comp_id)
            synced.append(comp_id)
            if not await _awaiting_result(db, comp_id, now):
                _settle.pop(comp_id, None)  # graded
        except Exception as e:
            await db.rollback()
            print(f"✗ Full-time sync for competition {comp_id} failed: {e!r}")
    return synced


async def _settle_in_background():
    from app.database import async_session

    try:
        async with async_session() as db:
            synced = await settle_due(db)
        if synced:
            print(f"Full-time sync: {synced}")
    except Exception as e:
        print(f"✗ Full-time sync failed: {e!r}")


# ---------------------------------------------------------------------------
# Background loop (started in app.main when the key is set)

async def run_forever():
    global _settle_task
    from app.database import async_session

    while True:
        result: Dict = {}
        try:
            async with async_session() as db:
                result = await update_live_scores(db)
                if result.get("status") == "ok":
                    print(f"Live scores: {result}")
            if full_time_sync_enabled():
                schedule_settle(result.get("finished_competitions", []), datetime.now(timezone.utc))
                # In its own task, so a sync (up to 30s fetching, then
                # grading) doesn't hold up live scores.
                if _settle and (_settle_task is None or _settle_task.done()):
                    _settle_task = asyncio.create_task(_settle_in_background())
        except Exception as e:  # never let the loop die
            print(f"✗ Live scores failed: {e!r}")
        await asyncio.sleep(POLL_SECONDS)
