"""
Live scores from football-data.org: matched onto our fixtures during play.
Only in-play statuses (1H / HT / 2H) are ever written, never "FT" (results
are only processed on API-Football's "FT").
"""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import pytest
from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from app.models.competiton_data import Competition, Team, Fixture
from app.models.pool import Pool
from app.services import live_scores

NOW = datetime(2026, 12, 19, 13, 0, tzinfo=timezone.utc)
KICKOFF = datetime(2026, 12, 19, 12, 30, tzinfo=timezone.utc)


def _match(match_id=1001, home="Brighton & Hove Albion FC", home_short="Brighton Hove", home_tla="BHA",
           away="Ipswich Town FC", away_short="Ipswich Town", away_tla="IPS", status="IN_PLAY",
           score=(1, 0), minute=32, utc=KICKOFF):
    return {
        "id": match_id,
        "utcDate": utc.isoformat().replace("+00:00", "Z"),
        "status": status,
        "minute": minute,
        "homeTeam": {"name": home, "shortName": home_short, "tla": home_tla},
        "awayTeam": {"name": away, "shortName": away_short, "tla": away_tla},
        "score": {"fullTime": {"home": score[0], "away": score[1]}},
    }


async def _setup(db, *, external_id=39, with_pool=True, status="1H", kickoff=KICKOFF):
    comp = Competition(external_id=external_id, name="League", season=2026, type="League", country="X")
    db.add(comp)
    await db.flush()
    bha = Team(external_id=external_id * 1000 + 51, name="Brighton", competition_id=comp.id)
    ips = Team(external_id=external_id * 1000 + 57, name="Ipswich", competition_id=comp.id)
    db.add_all([bha, ips])
    await db.flush()
    fixture = Fixture(external_id=external_id * 10000 + 1, competition_id=comp.id, home_team_id=bha.id,
                      away_team_id=ips.id, gameweek=16, kickoff_time=kickoff, status=status)
    db.add(fixture)
    if with_pool:
        db.add(Pool(session_code=f"LIVE{external_id}", name="Pool", competition_id=comp.id, start_gameweek=1,
                    total_lives=0, has_lives=False))
    await db.commit()
    return fixture


@pytest.fixture
def with_key(monkeypatch):
    monkeypatch.setenv("FOOTBALL_DATA_API_KEY", "test-key")
    monkeypatch.setattr(live_scores, "_paused_until", None)


class TestNames:
    def test_matches_their_long_and_short_names(self):
        assert live_scores.names_match("Brighton", "Brighton & Hove Albion FC", "Brighton Hove", "BHA")
        assert live_scores.names_match("Leeds", "Leeds United FC", "Leeds United", "LEE")
        assert live_scores.names_match("Bayern München", "FC Bayern München", "Bayern", "FCB")
        assert live_scores.names_match("Paris Saint Germain", "Paris Saint-Germain FC", "PSG", "PSG")

    def test_real_name_differences_seen_across_leagues(self):
        assert live_scores.names_match("Lens", "Racing Club de Lens", "RC Lens", "RCL")
        assert live_scores.names_match("Estac Troyes", "ES Troyes AC", "Troyes", "ETA")
        assert live_scores.names_match("Union Berlin", "1. FC Union Berlin", "Union Berlin", "FCU")
        assert live_scores.names_match("Rennes", "Stade Rennais FC 1901", "Stade Rennais", "REN")
        assert live_scores.names_match("Guimaraes", "Vitória SC", "Vitória SC", "VSC")
        assert live_scores.names_match("Malaga", "Málaga CF", "Málaga", "MAL")

    def test_different_clubs_do_not_match(self):
        assert not live_scores.names_match("Manchester City", "Manchester United FC", "Man United", "MUN")
        assert not live_scores.names_match("", "Arsenal FC")


class TestApplyMatch:
    def test_copies_the_live_score_and_the_feeds_minute(self):
        f = Fixture(status="1H", home_goals=None, away_goals=None)
        assert live_scores.apply_match(f, _match(score=(2, 1), minute=58), NOW)
        assert (f.home_goals, f.away_goals, f.live_status, f.live_minute) == (2, 1, "IN_PLAY", 58)
        assert f.status == "1H"
        assert f.fd_match_id == 1001

    def test_half_time_has_no_minute(self):
        f = Fixture(status="HT")
        live_scores.apply_match(f, _match(status="PAUSED", minute=45), NOW)
        assert f.live_status == "PAUSED" and f.live_minute is None

    def test_leaves_a_fixture_api_football_has_finished(self):
        f = Fixture(status="FT", home_goals=3, away_goals=0)
        assert not live_scores.apply_match(f, _match(score=(1, 0)), NOW)
        assert (f.home_goals, f.away_goals) == (3, 0)

    def test_ignores_matches_not_started(self):
        f = Fixture(status="NS")
        assert not live_scores.apply_match(f, _match(status="TIMED"), NOW)


class TestMatchMinute:
    """The free plan sends no minute, so we work it out, and keep the
    in-play status current so a stale "HT" can't show all through the
    second half (Michael, 2026-12-19)."""

    def _fixture(self, **kw):
        return Fixture(status=kw.pop("status", "NS"), kickoff_time=KICKOFF, **kw)

    def test_first_half_minute_from_kick_off(self):
        f = self._fixture()
        live_scores.apply_match(f, _match(minute=None), KICKOFF + timedelta(minutes=30, seconds=20))
        assert (f.live_minute, f.status) == (31, "1H")

    def test_half_time(self):
        f = self._fixture(status="1H", live_status="IN_PLAY")
        live_scores.apply_match(f, _match(status="PAUSED", minute=None), KICKOFF + timedelta(minutes=50))
        assert (f.live_minute, f.status) == (None, "HT")

    def test_second_half_counts_from_when_half_time_ended(self):
        f = self._fixture(status="HT", live_status="PAUSED")
        restart = KICKOFF + timedelta(minutes=64)
        live_scores.apply_match(f, _match(minute=None), restart)
        assert (f.live_minute, f.status, f.live_second_half_at) == (46, "2H", restart)
        live_scores.apply_match(f, _match(minute=None), restart + timedelta(minutes=21, seconds=5))
        assert (f.live_minute, f.status) == (67, "2H")

    def test_stale_half_time_status_moves_on_when_we_missed_the_restart(self):
        """API-Football said HT; we never saw the feed's PAUSED (today's prod case)."""
        f = self._fixture(status="HT", live_status="IN_PLAY")
        live_scores.apply_match(f, _match(minute=None), KICKOFF + timedelta(minutes=80))
        assert (f.live_minute, f.status) == (64, "2H")

    def test_stoppage_time_shows_45_and_90(self):
        f = self._fixture(status="1H", live_status="IN_PLAY")
        live_scores.apply_match(f, _match(minute=None), KICKOFF + timedelta(minutes=48))
        assert f.live_minute == 45
        f.live_second_half_at = KICKOFF + timedelta(minutes=63)
        live_scores.apply_match(f, _match(minute=None), KICKOFF + timedelta(minutes=63 + 48))
        assert f.live_minute == 90

    def test_feed_full_time_leaves_status_for_api_football(self):
        f = self._fixture(status="2H", live_status="IN_PLAY")
        live_scores.apply_match(f, _match(status="FINISHED", minute=None, score=(2, 1)), KICKOFF + timedelta(minutes=115))
        assert (f.status, f.live_status, f.live_minute) == ("2H", "FINISHED", None)


class TestFindFixture:
    def _fixture(self, fid, home_id, away_id, kickoff):
        return Fixture(id=fid, home_team_id=home_id, away_team_id=away_id, kickoff_time=kickoff, fd_match_id=None)

    def test_matches_by_names_when_our_kickoff_is_stale(self):
        teams = {1: Team(name="Brighton"), 2: Team(name="Ipswich")}
        stale = self._fixture(10, 1, 2, KICKOFF + timedelta(hours=26))
        assert live_scores.find_fixture(_match(), [stale], teams) is stale

    def test_remembered_id_wins(self):
        teams = {1: Team(name="Arsenal"), 2: Team(name="Chelsea")}
        f = self._fixture(10, 1, 2, KICKOFF)
        f.fd_match_id = 1001
        assert live_scores.find_fixture(_match(), [f], teams) is f

    def test_ambiguous_is_left_alone(self):
        teams = {1: Team(name="Brighton"), 2: Team(name="Ipswich")}
        a = self._fixture(10, 1, 2, KICKOFF + timedelta(days=3))
        b = self._fixture(11, 1, 2, KICKOFF + timedelta(days=40))
        assert live_scores.find_fixture(_match(), [a, b], teams) is None


class TestUpdateLiveScores:
    @pytest.mark.asyncio
    async def test_updates_a_pooled_match_in_play(self, db_session, with_key, monkeypatch):
        fixture = await _setup(db_session)
        requested = []

        async def fetch(codes, date_from, date_to):
            requested.append((codes, date_from, date_to))
            return [_match(score=(1, 0), minute=31)]

        monkeypatch.setattr(live_scores, "fetch_matches", fetch)
        result = await live_scores.update_live_scores(db_session, NOW)

        assert result == {"status": "ok", "in_play": 1, "updated": 1, "unmatched": 0}
        # dateTo is exclusive on football-data.org, so it must be the next day.
        assert requested == [(["PL"], "2026-12-19", "2026-12-20")]
        row = (await db_session.execute(select(Fixture).where(Fixture.id == fixture.id))).scalar_one()
        assert (row.home_goals, row.away_goals, row.live_minute, row.status) == (1, 0, 31, "1H")

    @pytest.mark.asyncio
    async def test_no_request_without_a_pooled_match_in_play(self, db_session, with_key, monkeypatch):
        await _setup(db_session, with_pool=False)

        async def fetch(*args):
            raise AssertionError("should not call the API")

        monkeypatch.setattr(live_scores, "fetch_matches", fetch)
        assert (await live_scores.update_live_scores(db_session, NOW))["status"] == "skipped"

    @pytest.mark.asyncio
    async def test_leagues_not_on_the_free_plan_are_left_alone(self, db_session, with_key, monkeypatch):
        await _setup(db_session, external_id=357)  # League of Ireland

        async def fetch(*args):
            raise AssertionError("should not call the API")

        monkeypatch.setattr(live_scores, "fetch_matches", fetch)
        assert (await live_scores.update_live_scores(db_session, NOW))["status"] == "skipped"

    @pytest.mark.asyncio
    async def test_no_key_does_nothing(self, db_session, monkeypatch):
        monkeypatch.delenv("FOOTBALL_DATA_API_KEY", raising=False)
        await _setup(db_session)
        assert (await live_scores.update_live_scores(db_session, NOW))["status"] == "skipped"

    @pytest.mark.asyncio
    async def test_unmatched_matches_are_counted_not_applied(self, db_session, with_key, monkeypatch):
        await _setup(db_session)

        async def fetch(*args):
            return [_match(match_id=2002, home="Arsenal FC", home_short="Arsenal", home_tla="ARS")]

        monkeypatch.setattr(live_scores, "fetch_matches", fetch)
        result = await live_scores.update_live_scores(db_session, NOW)
        assert result["unmatched"] == 1 and result["updated"] == 0


class _FakeResponse:
    def __init__(self, status_code, headers, body=None):
        self.status_code, self.headers, self._body = status_code, headers, body or {"matches": []}

    def json(self):
        return self._body

    def raise_for_status(self):
        if self.status_code >= 400:
            raise RuntimeError(self.status_code)


class TestThrottling:
    @pytest.mark.asyncio
    async def test_waits_for_the_reset_when_the_minute_is_used_up(self, with_key, monkeypatch):
        calls = []

        class Client:
            def __init__(self, *a, **k): pass
            async def __aenter__(self): return self
            async def __aexit__(self, *a): return False
            async def get(self, *a, **k):
                calls.append(1)
                return _FakeResponse(200, {"x-requests-available-minute": "0", "x-requestcounter-reset": "40"})

        monkeypatch.setattr(live_scores.httpx, "AsyncClient", Client)
        assert await live_scores.fetch_matches(["PL"], "2026-12-19", "2026-12-19") == []
        # Out of requests: the next call waits instead of asking again.
        assert await live_scores.fetch_matches(["PL"], "2026-12-19", "2026-12-19") is None
        assert len(calls) == 1

    @pytest.mark.asyncio
    async def test_429_waits_and_returns_nothing(self, with_key, monkeypatch):
        class Client:
            def __init__(self, *a, **k): pass
            async def __aenter__(self): return self
            async def __aexit__(self, *a): return False
            async def get(self, *a, **k):
                return _FakeResponse(429, {"x-requestcounter-reset": "30"})

        monkeypatch.setattr(live_scores.httpx, "AsyncClient", Client)
        assert await live_scores.fetch_matches(["PL"], "2026-12-19", "2026-12-19") is None
        assert live_scores._paused_until is not None
