"""
Tests for pick creation (POST /picks/).

Covers the "no lives" gate specifically: a league-mode pool (has_lives=False)
stores total_lives/lives_left=0 by design since it never tracks lives, but
the pick-creation route was checking lives_left <= 0 unconditionally - which
meant no league-mode user could ever make a pick. Regression-tested here
alongside the survivor-mode behavior it must not have broken.
"""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import uuid
import pytest
from datetime import datetime, timedelta, timezone
from app.models.pool import Pool, PoolUserStats
from app.models.competiton_data import Fixture
from app.models.pick import Pick, PickResultEnum
from app.utils.auth import create_access_token


def _auth_headers(user):
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


async def _seed_pool(db_session, competition_id, *, has_lives, total_lives, max_picks_per_team=2, start_gameweek=1):
    pool = Pool(
        session_code=uuid.uuid4().hex[:10].upper(),
        name="Test Pool",
        competition_id=competition_id,
        start_gameweek=start_gameweek,
        max_picks_per_team=max_picks_per_team,
        total_lives=total_lives,
        has_lives=has_lives,
    )
    db_session.add(pool)
    await db_session.commit()
    await db_session.refresh(pool)
    return pool


async def _join_pool(db_session, pool_id, user_id, lives_left):
    stats = PoolUserStats(pool_id=pool_id, user_id=user_id, total_points=0, lives_left=lives_left)
    db_session.add(stats)
    await db_session.commit()
    return stats


async def _future_fixture(db_session, competition_id, home_team_id, away_team_id, gameweek=1):
    fixture = Fixture(
        external_id=uuid.uuid4().int >> 96,  # cheap unique int
        competition_id=competition_id,
        home_team_id=home_team_id,
        away_team_id=away_team_id,
        gameweek=gameweek,
        kickoff_time=datetime.now(timezone.utc) + timedelta(hours=2),
        status="NS",
    )
    db_session.add(fixture)
    await db_session.commit()
    await db_session.refresh(fixture)
    return fixture


class TestNoLivesGate:
    @pytest.mark.asyncio
    async def test_league_mode_pick_succeeds_with_zero_lives(
        self, client, db_session, test_user, test_competition, test_teams
    ):
        """League-mode pools have total_lives=0 by design (they never track
        lives) - a pick must still be allowed."""
        home, away = test_teams
        pool = await _seed_pool(db_session, test_competition.id, has_lives=False, total_lives=0)
        await _join_pool(db_session, pool.id, test_user.id, lives_left=0)
        fixture = await _future_fixture(db_session, test_competition.id, home.id, away.id)

        resp = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id,
            "user_id": test_user.id,
            "fixture_id": fixture.id,
            "team_id": home.id,
        })

        assert resp.status_code == 201, resp.text

    @pytest.mark.asyncio
    async def test_survivor_mode_pick_blocked_with_zero_lives(
        self, client, db_session, test_user, test_competition, test_teams
    ):
        """Survivor mode must still reject picks once a user is eliminated."""
        home, away = test_teams
        pool = await _seed_pool(db_session, test_competition.id, has_lives=True, total_lives=3)
        await _join_pool(db_session, pool.id, test_user.id, lives_left=0)
        fixture = await _future_fixture(db_session, test_competition.id, home.id, away.id)

        resp = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id,
            "user_id": test_user.id,
            "fixture_id": fixture.id,
            "team_id": home.id,
        })

        assert resp.status_code == 400
        assert "no lives left" in resp.json()["detail"].lower()

    @pytest.mark.asyncio
    async def test_survivor_mode_pick_succeeds_with_lives_remaining(
        self, client, db_session, test_user, test_competition, test_teams
    ):
        home, away = test_teams
        pool = await _seed_pool(db_session, test_competition.id, has_lives=True, total_lives=3)
        await _join_pool(db_session, pool.id, test_user.id, lives_left=3)
        fixture = await _future_fixture(db_session, test_competition.id, home.id, away.id)

        resp = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id,
            "user_id": test_user.id,
            "fixture_id": fixture.id,
            "team_id": home.id,
        })

        assert resp.status_code == 201, resp.text


class TestMaxPicksPerTeam:
    @pytest.mark.asyncio
    async def test_enforced_in_survivor_mode(
        self, client, db_session, test_user, test_competition, test_teams
    ):
        home, away = test_teams
        pool = await _seed_pool(db_session, test_competition.id, has_lives=True, total_lives=3, max_picks_per_team=1)
        await _join_pool(db_session, pool.id, test_user.id, lives_left=3)

        fixture1 = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=1)
        resp1 = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id,
            "fixture_id": fixture1.id, "team_id": home.id,
        })
        assert resp1.status_code == 201, resp1.text

        fixture2 = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=2)
        resp2 = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id,
            "fixture_id": fixture2.id, "team_id": home.id,
        })
        assert resp2.status_code == 400
        assert "already picked this team" in resp2.json()["detail"].lower()

    @pytest.mark.asyncio
    async def test_enforced_in_league_mode(
        self, client, db_session, test_user, test_competition, test_teams
    ):
        """The per-team cap isn't gated by has_lives - league mode must
        enforce it identically to survivor mode."""
        home, away = test_teams
        pool = await _seed_pool(db_session, test_competition.id, has_lives=False, total_lives=0, max_picks_per_team=1)
        await _join_pool(db_session, pool.id, test_user.id, lives_left=0)

        fixture1 = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=1)
        resp1 = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id,
            "fixture_id": fixture1.id, "team_id": home.id,
        })
        assert resp1.status_code == 201, resp1.text

        fixture2 = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=2)
        resp2 = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id,
            "fixture_id": fixture2.id, "team_id": home.id,
        })
        assert resp2.status_code == 400
        assert "already picked this team" in resp2.json()["detail"].lower()


class TestGetUserPicksWithNP:
    """Regression test: PickRead's result enum was missing NP (the
    "No Pick" value used for a missed gameweek, see app.models.pick),
    so GET /picks/user/{id} raised a response-validation 500 for any user
    who'd ever missed a pick - which silently broke ProfileScreen, since
    it loads this alongside the user's own data in one Promise.all."""

    @pytest.mark.asyncio
    async def test_returns_200_with_np_pick(
        self, client, db_session, test_user, test_competition, test_teams
    ):
        home, away = test_teams
        pool = await _seed_pool(db_session, test_competition.id, has_lives=True, total_lives=3)
        await _join_pool(db_session, pool.id, test_user.id, lives_left=2)

        fixture = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=1)
        np_pick = Pick(
            pool_id=pool.id, user_id=test_user.id,
            team_id=None, fixture_id=fixture.id,
            competition_id=test_competition.id,
            result=PickResultEnum.NP, points=0,
        )
        db_session.add(np_pick)
        await db_session.commit()

        resp = await client.get(f"/picks/user/{test_user.id}", headers=_auth_headers(test_user))

        assert resp.status_code == 200, resp.text
        assert resp.json()[0]["result"] == "NP"


class TestGetUserPoolsHasLives:
    """GET /users/{id}/pools spans multiple pools of possibly different
    modes at once, so it's the one place that needs has_lives attached
    per-row (used by ProfileScreen to compute a mode-aware win rate)."""

    @pytest.mark.asyncio
    async def test_has_lives_reflects_each_pools_mode(
        self, client, db_session, test_user, test_competition
    ):
        survivor_pool = await _seed_pool(db_session, test_competition.id, has_lives=True, total_lives=3)
        league_pool = await _seed_pool(db_session, test_competition.id, has_lives=False, total_lives=0)
        await _join_pool(db_session, survivor_pool.id, test_user.id, lives_left=3)
        await _join_pool(db_session, league_pool.id, test_user.id, lives_left=0)

        resp = await client.get(f"/users/{test_user.id}/pools", headers=_auth_headers(test_user))

        assert resp.status_code == 200, resp.text
        by_pool_id = {row["pool_id"]: row["has_lives"] for row in resp.json()}
        assert by_pool_id[survivor_pool.id] is True
        assert by_pool_id[league_pool.id] is False


class TestMoveFuturePick:
    """Moving a pick (Michael, 2026-12-29): with Liverpool's last pick saved
    for Gameweek 28, picking them for Gameweek 19 can take that pick over
    instead of being refused, once the player confirms in the app. Only a
    pick that isn't graded and hasn't kicked off can move."""

    async def _pool_with_saved_pick(self, client, db_session, user, comp, teams, *, saved_gw=28, limit=1):
        home, away = teams
        pool = await _seed_pool(db_session, comp.id, has_lives=True, total_lives=3, max_picks_per_team=limit)
        await _join_pool(db_session, pool.id, user.id, lives_left=3)
        later = await _future_fixture(db_session, comp.id, home.id, away.id, gameweek=saved_gw)
        resp = await client.post("/picks/", headers=_auth_headers(user), json={
            "pool_id": pool.id, "user_id": user.id, "fixture_id": later.id, "team_id": away.id,
        })
        assert resp.status_code == 201, resp.text
        return pool, resp.json()["id"]

    async def _picks(self, db_session, pool_id):
        from sqlalchemy import select
        # The API wrote these in its own session: reload, don't trust the cache.
        return (await db_session.execute(
            select(Pick).where(Pick.pool_id == pool_id).execution_options(populate_existing=True)
        )).scalars().all()

    @pytest.mark.asyncio
    async def test_new_pick_takes_over_the_future_one(self, client, db_session, test_user, test_competition, test_teams):
        home, away = test_teams
        pool, saved_id = await self._pool_with_saved_pick(client, db_session, test_user, test_competition, test_teams)
        now_fixture = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=19)

        resp = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id, "fixture_id": now_fixture.id, "team_id": away.id,
            "move_future_pick": True,
        })
        assert resp.status_code == 201, resp.text
        picks = await self._picks(db_session, pool.id)
        assert [(p.fixture_id, p.team_id) for p in picks] == [(now_fixture.id, away.id)]
        assert saved_id not in [p.id for p in picks]

    @pytest.mark.asyncio
    async def test_without_the_flag_it_is_refused_as_before(self, client, db_session, test_user, test_competition, test_teams):
        # Apps before 1.3.0 don't send the flag and keep today's rule.
        home, away = test_teams
        pool, _ = await self._pool_with_saved_pick(client, db_session, test_user, test_competition, test_teams)
        now_fixture = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=19)

        resp = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id, "fixture_id": now_fixture.id, "team_id": away.id,
        })
        assert resp.status_code == 400
        assert len(await self._picks(db_session, pool.id)) == 1

    @pytest.mark.asyncio
    async def test_a_played_or_kicked_off_pick_never_moves(self, client, db_session, test_user, test_competition, test_teams):
        home, away = test_teams
        pool, saved_id = await self._pool_with_saved_pick(client, db_session, test_user, test_competition, test_teams)
        saved = next(p for p in await self._picks(db_session, pool.id) if p.id == saved_id)
        fixture = await db_session.get(Fixture, saved.fixture_id)
        fixture.kickoff_time = datetime.now(timezone.utc) - timedelta(minutes=5)  # kicked off, not graded
        await db_session.commit()
        now_fixture = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=19)

        resp = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id, "fixture_id": now_fixture.id, "team_id": away.id,
            "move_future_pick": True,
        })
        assert resp.status_code == 400
        assert [p.id for p in await self._picks(db_session, pool.id)] == [saved_id]

        saved = next(p for p in await self._picks(db_session, pool.id) if p.id == saved_id)
        fixture = await db_session.get(Fixture, saved.fixture_id)
        fixture.kickoff_time = datetime.now(timezone.utc) + timedelta(days=3)
        saved.result = PickResultEnum.WIN  # graded
        await db_session.commit()
        resp = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id, "fixture_id": now_fixture.id, "team_id": away.id,
            "move_future_pick": True,
        })
        assert resp.status_code == 400

    @pytest.mark.asyncio
    async def test_the_furthest_ahead_pick_moves(self, client, db_session, test_user, test_competition, test_teams):
        home, away = test_teams
        pool, gw28 = await self._pool_with_saved_pick(client, db_session, test_user, test_competition, test_teams, limit=2)
        gw25_fixture = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=25)
        gw25 = (await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id, "fixture_id": gw25_fixture.id, "team_id": away.id,
        })).json()["id"]
        now_fixture = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=19)

        resp = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id, "fixture_id": now_fixture.id, "team_id": away.id,
            "move_future_pick": True,
        })
        assert resp.status_code == 201, resp.text
        ids = {p.id for p in await self._picks(db_session, pool.id)}
        assert gw25 in ids and gw28 not in ids

    @pytest.mark.asyncio
    async def test_changing_a_pick_can_take_over_the_future_one(self, client, db_session, test_user, test_competition, test_teams):
        # Gameweek 19 already has a pick (Man United); change it to Liverpool.
        home, away = test_teams
        pool, saved_id = await self._pool_with_saved_pick(client, db_session, test_user, test_competition, test_teams)
        now_fixture = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=19)
        current = (await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id, "fixture_id": now_fixture.id, "team_id": home.id,
        })).json()["id"]

        refused = await client.put(f"/picks/{current}", headers=_auth_headers(test_user),
                                   json={"team_id": away.id, "fixture_id": now_fixture.id})
        assert refused.status_code == 400

        resp = await client.put(f"/picks/{current}", headers=_auth_headers(test_user),
                                json={"team_id": away.id, "fixture_id": now_fixture.id, "move_future_pick": True})
        assert resp.status_code == 200, resp.text
        picks = await self._picks(db_session, pool.id)
        assert [(p.id, p.team_id) for p in picks] == [(current, away.id)]

    @pytest.mark.asyncio
    async def test_a_failed_save_keeps_the_future_pick(self, client, db_session, test_user, test_competition, test_teams):
        # Gameweek 19 is already picked (no double week), so the new pick is
        # refused - and the Gameweek 28 pick must still be there.
        home, away = test_teams
        pool, saved_id = await self._pool_with_saved_pick(client, db_session, test_user, test_competition, test_teams)
        now_fixture = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=19)
        await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id, "fixture_id": now_fixture.id, "team_id": home.id,
        })
        resp = await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id, "fixture_id": now_fixture.id, "team_id": away.id,
            "move_future_pick": True,
        })
        assert resp.status_code == 400
        assert saved_id in [p.id for p in await self._picks(db_session, pool.id)]

    @pytest.mark.asyncio
    async def test_a_refused_change_keeps_the_future_pick(self, client, db_session, test_user, test_competition, test_teams):
        # The move is chosen, then the change is refused for another reason
        # (Gameweek 20 already has a pick): the Gameweek 28 pick stays.
        home, away = test_teams
        pool, saved_id = await self._pool_with_saved_pick(client, db_session, test_user, test_competition, test_teams)
        gw19 = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=19)
        gw20 = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=20)
        current = (await client.post("/picks/", headers=_auth_headers(test_user), json={
            "pool_id": pool.id, "user_id": test_user.id, "fixture_id": gw19.id, "team_id": home.id,
        })).json()["id"]
        # Gameweek 20's pick, put in directly (the team limit would refuse it).
        db_session.add(Pick(pool_id=pool.id, user_id=test_user.id, team_id=home.id, fixture_id=gw20.id,
                            competition_id=test_competition.id))
        await db_session.commit()

        resp = await client.put(f"/picks/{current}", headers=_auth_headers(test_user),
                                json={"team_id": away.id, "fixture_id": gw20.id, "move_future_pick": True})
        assert resp.status_code == 400
        assert saved_id in [p.id for p in await self._picks(db_session, pool.id)]

    @pytest.mark.asyncio
    async def test_a_pick_never_moves_onto_itself(self, client, db_session, test_user, test_competition, test_teams):
        # Moving the Gameweek 28 pick itself to Gameweek 19 is a plain change.
        home, away = test_teams
        pool, saved_id = await self._pool_with_saved_pick(client, db_session, test_user, test_competition, test_teams)
        gw19 = await _future_fixture(db_session, test_competition.id, home.id, away.id, gameweek=19)
        resp = await client.put(f"/picks/{saved_id}", headers=_auth_headers(test_user),
                                json={"team_id": away.id, "fixture_id": gw19.id, "move_future_pick": True})
        assert resp.status_code == 200, resp.text
        picks = await self._picks(db_session, pool.id)
        assert [(p.id, p.fixture_id) for p in picks] == [(saved_id, gw19.id)]


class TestRemoveGameweekPicks:
    """Removing a pick (Michael, 2026-12-29): clear a gameweek without
    choosing another team. Kicked-off or graded picks stay."""

    async def _setup(self, client, db_session, user, comp, teams, *, has_lives=True):
        home, away = teams
        pool = await _seed_pool(db_session, comp.id, has_lives=has_lives, total_lives=3 if has_lives else 0)
        await _join_pool(db_session, pool.id, user.id, lives_left=3 if has_lives else 0)
        fixture = await _future_fixture(db_session, comp.id, home.id, away.id, gameweek=19)
        resp = await client.post("/picks/", headers=_auth_headers(user), json={
            "pool_id": pool.id, "user_id": user.id, "fixture_id": fixture.id, "team_id": home.id,
        })
        assert resp.status_code == 201, resp.text
        return pool, fixture, resp.json()["id"]

    async def _pick_ids(self, db_session, pool_id):
        from sqlalchemy import select
        return [p.id for p in (await db_session.execute(
            select(Pick).where(Pick.pool_id == pool_id).execution_options(populate_existing=True)
        )).scalars().all()]

    @pytest.mark.asyncio
    async def test_removes_the_gameweeks_pick(self, client, db_session, test_user, test_competition, test_teams):
        pool, _, pick_id = await self._setup(client, db_session, test_user, test_competition, test_teams)
        resp = await client.delete(f"/picks/pool/{pool.id}/gameweek/19", headers=_auth_headers(test_user))
        assert resp.status_code == 200, resp.text
        assert resp.json() == {"removed": [pick_id], "double_week_off": False}
        assert await self._pick_ids(db_session, pool.id) == []

    @pytest.mark.asyncio
    async def test_a_kicked_off_pick_stays(self, client, db_session, test_user, test_competition, test_teams):
        pool, fixture, pick_id = await self._setup(client, db_session, test_user, test_competition, test_teams)
        fixture.kickoff_time = datetime.now(timezone.utc) - timedelta(minutes=1)
        await db_session.commit()
        resp = await client.delete(f"/picks/pool/{pool.id}/gameweek/19", headers=_auth_headers(test_user))
        assert resp.status_code == 400
        assert await self._pick_ids(db_session, pool.id) == [pick_id]

    @pytest.mark.asyncio
    async def test_only_your_own_picks(self, client, db_session, test_user, test_competition, test_teams):
        from app.models.user import User
        pool, _, pick_id = await self._setup(client, db_session, test_user, test_competition, test_teams)
        other = User(userName="other", email="other@example.com", firstName="O", lastName="T", password="x")
        db_session.add(other)
        await db_session.commit()
        await _join_pool(db_session, pool.id, other.id, lives_left=3)
        resp = await client.delete(f"/picks/pool/{pool.id}/gameweek/19", headers=_auth_headers(other))
        assert resp.status_code == 400  # they have nothing to remove
        assert await self._pick_ids(db_session, pool.id) == [pick_id]

    @pytest.mark.asyncio
    async def test_an_emptied_double_week_is_turned_off(self, client, db_session, test_user, test_competition, test_teams):
        from app.models.pool import DoubleWeek
        from sqlalchemy import select
        pool, _, _ = await self._setup(client, db_session, test_user, test_competition, test_teams, has_lives=False)
        db_session.add(DoubleWeek(pool_id=pool.id, user_id=test_user.id, gameweek=19))
        await db_session.commit()
        resp = await client.delete(f"/picks/pool/{pool.id}/gameweek/19", headers=_auth_headers(test_user))
        assert resp.status_code == 200, resp.text
        assert resp.json()["double_week_off"] is True
        rows = (await db_session.execute(
            select(DoubleWeek).where(DoubleWeek.pool_id == pool.id).execution_options(populate_existing=True)
        )).scalars().all()
        assert rows == []

    @pytest.mark.asyncio
    async def test_a_double_week_with_a_played_pick_stays_on(self, client, db_session, test_user, test_competition, test_teams):
        # One pick has kicked off, the other hasn't: only the unplayed one
        # goes, and the double week stays on (a second pick can still be added).
        from app.models.pool import DoubleWeek
        from sqlalchemy import select
        home, away = test_teams
        pool, fixture, played_id = await self._setup(client, db_session, test_user, test_competition, test_teams, has_lives=False)
        db_session.add(DoubleWeek(pool_id=pool.id, user_id=test_user.id, gameweek=19))
        later = await _future_fixture(db_session, test_competition.id, away.id, home.id, gameweek=19)
        db_session.add(Pick(pool_id=pool.id, user_id=test_user.id, team_id=away.id, fixture_id=later.id,
                            competition_id=test_competition.id))
        fixture.kickoff_time = datetime.now(timezone.utc) - timedelta(minutes=10)
        await db_session.commit()

        resp = await client.delete(f"/picks/pool/{pool.id}/gameweek/19", headers=_auth_headers(test_user))
        assert resp.status_code == 200, resp.text
        assert resp.json()["double_week_off"] is False
        assert await self._pick_ids(db_session, pool.id) == [played_id]
        rows = (await db_session.execute(
            select(DoubleWeek).where(DoubleWeek.pool_id == pool.id).execution_options(populate_existing=True)
        )).scalars().all()
        assert len(rows) == 1

    @pytest.mark.asyncio
    async def test_non_members_are_refused(self, client, db_session, test_user, test_competition, test_teams):
        from app.models.user import User
        pool, _, pick_id = await self._setup(client, db_session, test_user, test_competition, test_teams)
        outsider = User(userName="outsider", email="outsider@example.com", firstName="O", lastName="T", password="x")
        db_session.add(outsider)
        await db_session.commit()
        resp = await client.delete(f"/picks/pool/{pool.id}/gameweek/19", headers=_auth_headers(outsider))
        assert resp.status_code == 400
        assert "not a member" in resp.json()["detail"]
        assert await self._pick_ids(db_session, pool.id) == [pick_id]
