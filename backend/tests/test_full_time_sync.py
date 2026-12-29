"""
Grading at full time (Michael, 2026-12-26): results took an hour to grade
because the 30-minute API-Football sync timed out at full time. Now the
live feed asks for a sync when a match finishes, and the 30-minute sync
doesn't spend API-Football's free 100 requests a day on matches the live
feed shows still in play. Results still only come from API-Football.
"""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import asyncio
import pytest
from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from app.models.competiton_data import Competition, Team, Fixture
from app.models.pool import Pool
from app.services import football_api, live_scores, scheduler

NOW = datetime(2026, 12, 26, 17, 0, tzinfo=timezone.utc)
KICKOFF = datetime(2026, 12, 26, 15, 0, tzinfo=timezone.utc)


async def _setup(db, *, kickoff=KICKOFF, status="2H", live_status="IN_PLAY", live_updated_at=None):
    comp = Competition(external_id=39, name="Premier League", season=2026, type="League", country="England")
    db.add(comp)
    await db.flush()
    home = Team(external_id=55, name="Ipswich", competition_id=comp.id)
    away = Team(external_id=56, name="Brentford", competition_id=comp.id)
    db.add_all([home, away])
    await db.flush()
    fixture = Fixture(external_id=2531, competition_id=comp.id, home_team_id=home.id, away_team_id=away.id,
                      gameweek=17, kickoff_time=kickoff, status=status, live_status=live_status,
                      live_updated_at=live_updated_at)
    db.add(fixture)
    db.add(Pool(session_code="FTSYNC", name="Pool", competition_id=comp.id, start_gameweek=1,
                total_lives=0, has_lives=False))
    await db.commit()
    return comp, fixture


@pytest.fixture
def no_jobs(monkeypatch):
    monkeypatch.setattr(live_scores, "_settle", {})


# ---------------------------------------------------------------------------
# The 30-minute sync

IN_PLAY_KICKOFF = NOW - timedelta(minutes=70)


class TestCoveredByLiveFeed:
    def test_in_play_on_a_fresh_feed(self):
        f = Fixture(live_status="IN_PLAY", live_updated_at=NOW - timedelta(seconds=40), kickoff_time=IN_PLAY_KICKOFF)
        assert scheduler.covered_by_live_feed(f, NOW)
        f.live_status = "PAUSED"
        assert scheduler.covered_by_live_feed(f, NOW)

    def test_a_stale_feed_is_not_trusted(self):
        f = Fixture(live_status="IN_PLAY", live_updated_at=NOW - timedelta(minutes=20), kickoff_time=IN_PLAY_KICKOFF)
        assert not scheduler.covered_by_live_feed(f, NOW)

    def test_a_feed_stuck_on_in_play_is_not_trusted_for_long(self):
        # Otherwise the result could wait for smart-sync's last look at 3h.
        f = Fixture(live_status="IN_PLAY", live_updated_at=NOW, kickoff_time=NOW - timedelta(hours=2, minutes=20))
        assert not scheduler.covered_by_live_feed(f, NOW)

    def test_finished_or_unknown_to_the_feed_is_synced(self):
        assert not scheduler.covered_by_live_feed(Fixture(live_status="FINISHED", live_updated_at=NOW), NOW)
        # e.g. a delayed kick-off, or a league the feed doesn't have
        assert not scheduler.covered_by_live_feed(Fixture(live_status=None, live_updated_at=None), NOW)

    def test_naive_timestamps_from_the_database(self):
        f = Fixture(live_status="IN_PLAY", live_updated_at=(NOW - timedelta(minutes=1)).replace(tzinfo=None),
                    kickoff_time=IN_PLAY_KICKOFF.replace(tzinfo=None))
        assert scheduler.covered_by_live_feed(f, NOW)


class TestSmartSync:
    @pytest.fixture
    def tasks(self, monkeypatch):
        started = []

        def create_task(coro):
            started.append(coro)
            coro.close()

        monkeypatch.setattr(asyncio, "create_task", create_task)
        return started

    @pytest.mark.asyncio
    async def test_no_request_while_the_live_feed_shows_the_match_in_play(self, db_session, tasks):
        now = datetime.now(timezone.utc)
        await _setup(db_session, kickoff=now - timedelta(minutes=60), live_updated_at=now - timedelta(seconds=30))
        result = await scheduler.smart_sync_and_process(db_session)
        assert result["status"] == "skipped"
        assert tasks == []

    @pytest.mark.asyncio
    async def test_syncs_a_match_the_feed_has_finished(self, db_session, tasks):
        now = datetime.now(timezone.utc)
        await _setup(db_session, kickoff=now - timedelta(minutes=115), live_status="FINISHED",
                     live_updated_at=now - timedelta(seconds=30))
        result = await scheduler.smart_sync_and_process(db_session)
        assert result["status"] == "started" and len(tasks) == 1

    @pytest.mark.asyncio
    async def test_still_syncs_a_match_the_feed_isnt_showing(self, db_session, tasks):
        # A delayed kick-off (the feed shows nothing in play) still syncs, so
        # the new kick-off time is picked up as before.
        now = datetime.now(timezone.utc)
        await _setup(db_session, kickoff=now - timedelta(minutes=10), status="NS", live_status=None)
        result = await scheduler.smart_sync_and_process(db_session)
        assert result["status"] == "started" and len(tasks) == 1


class TestSyncAndProcess:
    @pytest.mark.asyncio
    async def test_one_sync_per_league_at_a_time(self, db_session, monkeypatch):
        # Smart-sync and the full-time check landing together must not grade
        # the same gameweek twice (points, lives and pushes counted twice).
        comp, _ = await _setup(db_session, status="FT", live_status="FINISHED")
        fetched, graded = [], []

        async def slow_fetch(db, filters):
            fetched.append(filters.league)
            await asyncio.sleep(0.05)

        async def grade(db, comp_id, gw):
            graded.append(gw)

        monkeypatch.setattr(scheduler, "update_fixtures_from_api", slow_fetch)
        monkeypatch.setattr(scheduler, "process_gameweek_results", grade)
        results = await asyncio.gather(
            scheduler.sync_and_process_competition(db_session, comp.id),
            scheduler.sync_and_process_competition(db_session, comp.id),
        )
        assert sorted(results) == [False, True]
        assert fetched == [39] and graded == [17]
        # Once it's done, the next sync runs normally.
        assert await scheduler.sync_and_process_competition(db_session, comp.id) is True

    @pytest.mark.asyncio
    async def test_a_failed_fetch_is_reported_not_raised(self, db_session, monkeypatch, capsys):
        comp, _ = await _setup(db_session)

        async def timeout(db, filters):
            import httpx
            raise httpx.ReadTimeout("")

        monkeypatch.setattr(scheduler, "update_fixtures_from_api", timeout)
        assert await scheduler.sync_and_process_competition(db_session, comp.id) is False
        assert "ReadTimeout" in capsys.readouterr().out  # was a blank message

    @pytest.mark.asyncio
    async def test_fetches_the_whole_season_with_a_long_timeout(self, monkeypatch):
        seen = {}

        class Client:
            def __init__(self, *a, **k): seen.update(k)
            async def __aenter__(self): return self
            async def __aexit__(self, *a): return False
            async def get(self, url, headers=None, params=None):
                seen["params"] = params

                class Res:
                    def raise_for_status(self): pass
                    def json(self): return {"response": []}
                return Res()

        monkeypatch.setattr(football_api.httpx, "AsyncClient", Client)
        monkeypatch.setattr(football_api, "get_headers", lambda: {})
        await football_api.get_fixtures(football_api.FixtureFilters(league=39, season=2026))
        assert seen["timeout"] >= 30
        assert seen["params"] == {"league": 39, "season": 2026}  # all 380, for reschedules


# ---------------------------------------------------------------------------
# Full time on the live feed

class TestFullTimeSignal:
    @pytest.mark.asyncio
    async def test_reports_a_league_once_when_its_match_finishes(self, db_session, monkeypatch):
        monkeypatch.setenv("FOOTBALL_DATA_API_KEY", "test-key")
        monkeypatch.setattr(live_scores, "_paused_until", None)
        comp, _ = await _setup(db_session)
        match = {
            "id": 5001, "utcDate": "2026-12-26T15:00:00Z", "status": "FINISHED", "minute": None,
            "homeTeam": {"name": "Ipswich Town FC", "shortName": "Ipswich", "tla": "IPS"},
            "awayTeam": {"name": "Brentford FC", "shortName": "Brentford", "tla": "BRE"},
            "score": {"fullTime": {"home": 0, "away": 0}},
        }

        async def fetch(*args):
            return [match]

        monkeypatch.setattr(live_scores, "fetch_matches", fetch)
        first = await live_scores.update_live_scores(db_session, NOW)
        assert first["finished_competitions"] == [comp.id]
        again = await live_scores.update_live_scores(db_session, NOW + timedelta(seconds=30))
        assert again["finished_competitions"] == []

    def test_matches_ending_together_share_one_check(self, no_jobs):
        live_scores.schedule_settle([7], NOW)
        live_scores.schedule_settle([7], NOW + timedelta(minutes=1))
        assert live_scores._settle == {7: {"due": NOW + live_scores.SETTLE_FIRST_DELAY, "attempts": 0}}


class TestSettle:
    def _fake_sync(self, monkeypatch, db, fixture_id, ft_on_attempt=None):
        calls = []

        async def sync(session, comp_id):
            calls.append(comp_id)
            if ft_on_attempt and len(calls) >= ft_on_attempt:
                row = (await session.execute(select(Fixture).where(Fixture.id == fixture_id))).scalar_one()
                row.status = "FT"
                await session.commit()
            return True

        monkeypatch.setattr(scheduler, "sync_and_process_competition", sync)
        return calls

    @pytest.mark.asyncio
    async def test_waits_for_its_turn_then_grades_once(self, db_session, monkeypatch, no_jobs):
        comp, fixture = await _setup(db_session, live_status="FINISHED", live_updated_at=NOW)
        calls = self._fake_sync(monkeypatch, db_session, fixture.id, ft_on_attempt=1)
        live_scores.schedule_settle([comp.id], NOW)

        assert await live_scores.settle_due(db_session, NOW + timedelta(minutes=1)) == []
        assert await live_scores.settle_due(db_session, NOW + timedelta(minutes=2)) == [comp.id]
        assert calls == [comp.id] and live_scores._settle == {}

    @pytest.mark.asyncio
    async def test_retries_until_api_football_has_the_result(self, db_session, monkeypatch, no_jobs):
        comp, fixture = await _setup(db_session, live_status="FINISHED", live_updated_at=NOW)
        calls = self._fake_sync(monkeypatch, db_session, fixture.id, ft_on_attempt=2)
        live_scores.schedule_settle([comp.id], NOW)

        t = NOW + timedelta(minutes=2)
        await live_scores.settle_due(db_session, t)
        assert live_scores._settle[comp.id]["due"] == t + live_scores.SETTLE_RETRY_DELAY
        assert await live_scores.settle_due(db_session, t + timedelta(minutes=4)) == []  # not yet
        await live_scores.settle_due(db_session, t + live_scores.SETTLE_RETRY_DELAY)
        assert len(calls) == 2 and live_scores._settle == {}

    @pytest.mark.asyncio
    async def test_gives_up_after_a_few_tries(self, db_session, monkeypatch, no_jobs):
        # Over to the 30-minute sync; the free plan is 100 requests a day.
        comp, fixture = await _setup(db_session, live_status="FINISHED", live_updated_at=NOW)
        calls = self._fake_sync(monkeypatch, db_session, fixture.id)
        live_scores.schedule_settle([comp.id], NOW)

        t = NOW
        for _ in range(10):
            t += timedelta(minutes=5)
            await live_scores.settle_due(db_session, t)
        assert len(calls) == live_scores.SETTLE_MAX_ATTEMPTS
        assert live_scores._settle == {}

    @pytest.mark.asyncio
    async def test_an_error_doesnt_spend_a_request_every_loop(self, db_session, monkeypatch, no_jobs):
        comp, _ = await _setup(db_session, live_status="FINISHED", live_updated_at=NOW)
        calls = []

        async def broken(session, comp_id):
            calls.append(comp_id)
            raise RuntimeError("database went away")

        monkeypatch.setattr(scheduler, "sync_and_process_competition", broken)
        live_scores.schedule_settle([comp.id], NOW)
        t = NOW + timedelta(minutes=2)
        for second in range(0, 120, 30):  # the live loop, every 30s
            await live_scores.settle_due(db_session, t + timedelta(seconds=second))
        assert len(calls) == 1
        assert live_scores._settle[comp.id]["due"] == t + live_scores.SETTLE_RETRY_DELAY

    def test_can_be_turned_off(self, monkeypatch):
        monkeypatch.setenv("FULL_TIME_SYNC", "off")
        assert not live_scores.full_time_sync_enabled()
        monkeypatch.delenv("FULL_TIME_SYNC")
        assert live_scores.full_time_sync_enabled()
