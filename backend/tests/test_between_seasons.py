"""
Between seasons (Michael, 2026-12-16): a league whose season is over and
whose next season's fixtures aren't out yet can't start new pools, tells
the app when its next match is, and rolls over to the new season by itself
once API-Football publishes it.
"""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import pytest
from datetime import datetime, timedelta, timezone
from app.models.competiton_data import Competition, Team, Fixture
from app.services import scheduler


async def _league(db, *, external_id, season, days_from_now, name="League", comp_type="League"):
    """A league with a home and away team and one fixture `days_from_now` away."""
    comp = Competition(external_id=external_id, name=name, season=season, type=comp_type, country="X")
    db.add(comp)
    await db.flush()
    home = Team(external_id=external_id * 100 + season % 100, name=f"{name} A", competition_id=comp.id)
    away = Team(external_id=external_id * 100 + season % 100 + 50, name=f"{name} B", competition_id=comp.id)
    db.add_all([home, away])
    await db.flush()
    db.add(Fixture(
        external_id=external_id * 1000 + season, competition_id=comp.id, home_team_id=home.id,
        away_team_id=away.id, gameweek=1, status="NS" if days_from_now > 0 else "FT",
        kickoff_time=datetime.now(timezone.utc) + timedelta(days=days_from_now),
    ))
    await db.commit()
    return comp


class TestLeagueList:
    @pytest.mark.asyncio
    async def test_reports_next_and_last_kickoff(self, client, db_session, auth_headers):
        open_league = await _league(db_session, external_id=39, season=2026, days_from_now=3, name="Open")
        finished = await _league(db_session, external_id=357, season=2026, days_from_now=-30, name="Finished")

        res = await client.get("/competitions/leagues", headers=auth_headers)
        assert res.status_code == 200
        by_id = {c["id"]: c for c in res.json()}
        assert by_id[open_league.id]["next_kickoff"] is not None
        assert by_id[finished.id]["next_kickoff"] is None
        assert by_id[finished.id]["last_kickoff"] is not None
        # The fields the app already reads are still there.
        assert {"id", "external_id", "name", "season", "type", "logo"} <= set(by_id[open_league.id])


class TestNoPoolsBetweenSeasons:
    async def _create(self, client, auth_headers, test_user, comp):
        return await client.post("/pools/create", headers=auth_headers, json={
            "name": "Pool", "competition_id": comp.id, "start_gameweek": 1,
            "has_lives": True, "created_by": test_user.id,
        })

    @pytest.mark.asyncio
    async def test_finished_season_rejected(self, client, db_session, test_user, auth_headers):
        comp = await _league(db_session, external_id=358, season=2026, days_from_now=-30, name="First Division")
        res = await self._create(client, auth_headers, test_user, comp)
        assert res.status_code == 400
        assert "season has finished" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_season_with_fixtures_to_come_allowed(self, client, db_session, test_user, auth_headers):
        comp = await _league(db_session, external_id=39, season=2026, days_from_now=3)
        res = await self._create(client, auth_headers, test_user, comp)
        assert res.status_code == 201, res.text


class TestRollover:
    @pytest.mark.asyncio
    async def test_finds_only_latest_finished_league_seasons(self, db_session):
        await _league(db_session, external_id=39, season=2025, days_from_now=-200, name="PL")
        await _league(db_session, external_id=39, season=2026, days_from_now=3, name="PL")
        irish = await _league(db_session, external_id=357, season=2026, days_from_now=-30, name="Irish")
        await _league(db_session, external_id=359, season=2026, days_from_now=-30, name="Cup", comp_type="Cup")

        finished = await scheduler.finished_leagues(db_session)
        assert [c.id for c in finished] == [irish.id]

    @pytest.mark.asyncio
    async def test_waits_while_next_season_has_no_fixtures(self, db_session, monkeypatch):
        await _league(db_session, external_id=357, season=2026, days_from_now=-30, name="Irish")
        calls = []

        async def get_fixtures(filters):
            calls.append(("get_fixtures", filters.league, filters.season))
            return {"response": []}

        async def must_not_store(*args, **kwargs):
            raise AssertionError("nothing should be stored yet")

        monkeypatch.setattr(scheduler.football_api, "get_fixtures", get_fixtures)
        for name in ("store_league_from_api", "store_teams_from_api", "store_fixtures_from_api"):
            monkeypatch.setattr(scheduler.football_api, name, must_not_store)

        result = await scheduler.roll_over_finished_seasons(db_session)
        assert calls == [("get_fixtures", 357, 2027)]
        assert result["waiting_for_fixtures"] == ["Irish 2027"]
        assert result["rolled_over"] == []

    @pytest.mark.asyncio
    async def test_imports_next_season_once_published(self, db_session, monkeypatch):
        await _league(db_session, external_id=357, season=2026, days_from_now=-30, name="Irish")
        calls = []

        async def get_fixtures(filters):
            return {"response": [{"fixture": {"id": 1}}]}

        def recorder(name):
            async def store(db, filters):
                calls.append((name, getattr(filters, "id", None) or filters.league, filters.season))
            return store

        monkeypatch.setattr(scheduler.football_api, "get_fixtures", get_fixtures)
        for name in ("store_league_from_api", "store_teams_from_api", "store_fixtures_from_api"):
            monkeypatch.setattr(scheduler.football_api, name, recorder(name))

        result = await scheduler.roll_over_finished_seasons(db_session)
        assert calls == [
            ("store_league_from_api", 357, 2027),
            ("store_teams_from_api", 357, 2027),
            ("store_fixtures_from_api", 357, 2027),
        ]
        assert result["rolled_over"] == ["Irish 2027"]

    @pytest.mark.asyncio
    async def test_one_league_failing_does_not_stop_the_rest(self, db_session, monkeypatch):
        await _league(db_session, external_id=357, season=2026, days_from_now=-30, name="Irish")
        await _league(db_session, external_id=358, season=2026, days_from_now=-30, name="First Division")

        async def get_fixtures(filters):
            if filters.league == 357:
                raise RuntimeError("API down")
            return {"response": []}

        monkeypatch.setattr(scheduler.football_api, "get_fixtures", get_fixtures)
        result = await scheduler.roll_over_finished_seasons(db_session)
        assert len(result["errors"]) == 1
        assert result["waiting_for_fixtures"] == ["First Division 2027"]
