"""
Tests for double weeks: points-only pools where a member can switch on a
gameweek with two picks and score both results. The two picks may be both
teams from one match (Michael, 2026-12-16), never the same team twice.
"""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import pytest
import pytest_asyncio
from datetime import datetime, timedelta, timezone
from sqlalchemy import select
from app.models.user import User
from app.models.competiton_data import Competition, Team, Fixture
from app.models.pool import Pool, PoolUserStats, DoubleWeek
from app.models.pick import Pick
from app.models.notification import PushToken
from app.utils.auth import hash_password, create_access_token
from app.services import notifications as notifications_module
from app.services.double_weeks import suggested_double_weeks
from app.services.leaderboard import get_leaderboard
from app.services.results import process_gameweek_results


@pytest_asyncio.fixture
async def setup(db_session):
    """Four teams, three gameweeks:
        GW1 (finished): A 2-0 B, C 1-1 D
        GW2 (upcoming): A v C, B v D
        GW3 (upcoming): A v D, B v C
    A points pool (2 double weeks) and a lives pool, both with alice
    (creator) and bob as members.
    """
    s = db_session
    comp = Competition(external_id=39, name="PL", season=2025)
    s.add(comp)
    await s.flush()

    a, b, c, d = (Team(external_id=i, name=n, competition_id=comp.id)
                  for i, n in enumerate(["A", "B", "C", "D"], start=1))
    alice = User(userName="alice", email="alice@x.com", password=hash_password("pw"), firstName="A", lastName="A")
    bob = User(userName="bob", email="bob@x.com", password=hash_password("pw"), firstName="B", lastName="B")
    s.add_all([a, b, c, d, alice, bob])
    await s.flush()

    now = datetime.now(timezone.utc)

    def fx(ext, gw, home, away, kickoff, **kw):
        return Fixture(external_id=ext, competition_id=comp.id, home_team_id=home.id, away_team_id=away.id,
                       gameweek=gw, kickoff_time=kickoff, **kw)

    f1 = fx(101, 1, a, b, now - timedelta(days=8), status="FT", home_goals=2, away_goals=0)
    f2 = fx(102, 1, c, d, now - timedelta(days=7), status="FT", home_goals=1, away_goals=1)
    f3 = fx(103, 2, a, c, now + timedelta(days=1), status="NS")
    f4 = fx(104, 2, b, d, now + timedelta(days=2), status="NS")
    f5 = fx(105, 3, a, d, now + timedelta(days=8), status="NS")
    f6 = fx(106, 3, b, c, now + timedelta(days=9), status="NS")
    points_pool = Pool(session_code="PTS001", name="Points", competition_id=comp.id, start_gameweek=1,
                       total_lives=0, has_lives=False, double_weeks=2, created_by=alice.id)
    lives_pool = Pool(session_code="LIV001", name="Lives", competition_id=comp.id, start_gameweek=1,
                      total_lives=3, has_lives=True, created_by=alice.id)
    s.add_all([f1, f2, f3, f4, f5, f6, points_pool, lives_pool])
    await s.flush()

    for pool in (points_pool, lives_pool):
        for user in (alice, bob):
            s.add(PoolUserStats(pool_id=pool.id, user_id=user.id,
                                lives_left=pool.total_lives, total_points=0))
    await s.commit()
    return dict(comp=comp, a=a, b=b, c=c, d=d, alice=alice, bob=bob,
                f1=f1, f2=f2, f3=f3, f4=f4, f5=f5, f6=f6,
                pool=points_pool, lives_pool=lives_pool)


def _h(user):
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


async def _activate(client, setup, user, gameweek, pool=None):
    pool = pool or setup["pool"]
    return await client.post(f"/pools/{pool.id}/double-weeks", json={"gameweek": gameweek}, headers=_h(user))


async def _pick(client, setup, user, team, fixture, pool=None):
    pool = pool or setup["pool"]
    return await client.post("/picks/", headers=_h(user), json={
        "pool_id": pool.id, "user_id": user.id, "team_id": team.id, "fixture_id": fixture.id,
    })


async def _add_scored_double(db_session, setup, user):
    """bob played a double week in finished GW1: A (beat B 2-0) and C (drew D 1-1)."""
    pool = setup["pool"]
    db_session.add_all([
        DoubleWeek(pool_id=pool.id, user_id=user.id, gameweek=1),
        Pick(pool_id=pool.id, user_id=user.id, team_id=setup["a"].id, fixture_id=setup["f1"].id,
             competition_id=setup["comp"].id),
        Pick(pool_id=pool.id, user_id=user.id, team_id=setup["c"].id, fixture_id=setup["f2"].id,
             competition_id=setup["comp"].id),
    ])
    await db_session.commit()


# ==================== Suggested allowance ====================

class TestSuggestedDoubleWeeks:
    def test_premier_league_full_season(self):
        assert suggested_double_weeks(20, 2, 38, 38) == 2

    def test_eighteen_team_league(self):
        assert suggested_double_weeks(18, 2, 34, 34) == 2

    def test_mid_season_start_is_off(self):
        assert suggested_double_weeks(20, 2, 24, 38) == 0

    def test_no_teams_synced(self):
        assert suggested_double_weeks(0, 2, 38, 38) == 0


class TestPoolCreation:
    async def _create(self, client, setup, **overrides):
        body = {"name": "New", "competition_id": setup["comp"].id, "created_by": setup["alice"].id,
                "start_gameweek": 1, **overrides}
        return await client.post("/pools/create", json=body, headers=_h(setup["alice"]))

    @pytest.mark.asyncio
    async def test_points_pool_defaults_to_suggested(self, client, setup):
        # 4 teams, 3 gameweeks -> default max picks 1 -> 4*1 - 3 = 1
        res = await self._create(client, setup, has_lives=False, total_lives=0)
        assert res.status_code == 201
        assert res.json()["double_weeks"] == 1

    @pytest.mark.asyncio
    async def test_points_pool_custom_amount(self, client, setup):
        res = await self._create(client, setup, has_lives=False, total_lives=0, double_weeks=3)
        assert res.json()["double_weeks"] == 3

    @pytest.mark.asyncio
    async def test_lives_pool_always_zero(self, client, setup):
        res = await self._create(client, setup, has_lives=True, double_weeks=2)
        assert res.json()["double_weeks"] == 0

    @pytest.mark.asyncio
    async def test_too_many_rejected(self, client, setup):
        res = await self._create(client, setup, has_lives=False, total_lives=0, double_weeks=50)
        assert res.status_code == 400


# ==================== Toggle on / off ====================

class TestActivation:
    @pytest.mark.asyncio
    async def test_activate_and_status(self, client, setup):
        res = await _activate(client, setup, setup["bob"], 2)
        assert res.status_code == 200
        assert res.json() == {"allowance": 2, "used": 1, "remaining": 1, "active_gameweeks": [2]}

        status = await client.get(f"/pools/{setup['pool'].id}/double-weeks/me", headers=_h(setup["bob"]))
        assert status.json()["active_gameweeks"] == [2]

    @pytest.mark.asyncio
    async def test_lives_pool_rejected(self, client, setup):
        res = await _activate(client, setup, setup["bob"], 2, pool=setup["lives_pool"])
        assert res.status_code == 400
        status = await client.get(f"/pools/{setup['lives_pool'].id}/double-weeks/me", headers=_h(setup["bob"]))
        assert status.json()["allowance"] == 0

    @pytest.mark.asyncio
    async def test_cannot_exceed_allowance(self, client, db_session, setup):
        setup["pool"].double_weeks = 1
        db_session.add(setup["pool"])
        await db_session.commit()
        assert (await _activate(client, setup, setup["bob"], 2)).status_code == 200
        res = await _activate(client, setup, setup["bob"], 3)
        assert res.status_code == 400
        assert "no double weeks left" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_already_active_rejected(self, client, setup):
        await _activate(client, setup, setup["bob"], 2)
        assert (await _activate(client, setup, setup["bob"], 2)).status_code == 400

    @pytest.mark.asyncio
    async def test_finished_gameweek_rejected(self, client, setup):
        assert (await _activate(client, setup, setup["bob"], 1)).status_code == 400

    @pytest.mark.asyncio
    async def test_non_member_rejected(self, client, db_session, setup):
        eve = User(userName="eve", email="eve@x.com", password=hash_password("pw"), firstName="E", lastName="E")
        db_session.add(eve)
        await db_session.commit()
        assert (await _activate(client, setup, eve, 2)).status_code == 403

    @pytest.mark.asyncio
    async def test_deactivate_removes_second_pick(self, client, db_session, setup):
        bob = setup["bob"]
        await _activate(client, setup, bob, 2)
        assert (await _pick(client, setup, bob, setup["a"], setup["f3"])).status_code == 201
        assert (await _pick(client, setup, bob, setup["b"], setup["f4"])).status_code == 201

        res = await client.delete(f"/pools/{setup['pool'].id}/double-weeks/2", headers=_h(bob))
        assert res.status_code == 200
        assert res.json()["remaining"] == 2

        picks = (await db_session.execute(
            select(Pick).where(Pick.pool_id == setup["pool"].id, Pick.user_id == bob.id)
        )).scalars().all()
        assert [p.team_id for p in picks] == [setup["a"].id]  # first pick kept

    @pytest.mark.asyncio
    async def test_deactivate_after_both_kicked_off_rejected(self, client, db_session, setup):
        await _add_scored_double(db_session, setup, setup["bob"])
        res = await client.delete(f"/pools/{setup['pool'].id}/double-weeks/1", headers=_h(setup["bob"]))
        assert res.status_code == 400


# ==================== Picking ====================

class TestDoubleWeekPicks:
    @pytest.mark.asyncio
    async def test_second_pick_needs_double_week(self, client, setup):
        bob = setup["bob"]
        assert (await _pick(client, setup, bob, setup["a"], setup["f3"])).status_code == 201
        res = await _pick(client, setup, bob, setup["b"], setup["f4"])
        assert res.status_code == 400
        assert "already made a pick" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_second_pick_allowed_with_double_week(self, client, setup):
        bob = setup["bob"]
        await _activate(client, setup, bob, 2)
        assert (await _pick(client, setup, bob, setup["a"], setup["f3"])).status_code == 201
        assert (await _pick(client, setup, bob, setup["b"], setup["f4"])).status_code == 201

    @pytest.mark.asyncio
    async def test_both_teams_from_one_match_allowed(self, client, setup):
        bob = setup["bob"]
        await _activate(client, setup, bob, 2)
        assert (await _pick(client, setup, bob, setup["a"], setup["f3"])).status_code == 201
        assert (await _pick(client, setup, bob, setup["c"], setup["f3"])).status_code == 201

    @pytest.mark.asyncio
    async def test_same_team_twice_rejected(self, client, setup):
        bob = setup["bob"]
        await _activate(client, setup, bob, 2)
        await _pick(client, setup, bob, setup["a"], setup["f3"])
        res = await _pick(client, setup, bob, setup["a"], setup["f3"])
        assert res.status_code == 400
        assert "already picked that team" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_change_to_other_team_in_same_match_allowed(self, client, setup):
        bob = setup["bob"]
        await _activate(client, setup, bob, 2)
        await _pick(client, setup, bob, setup["a"], setup["f3"])
        second = (await _pick(client, setup, bob, setup["b"], setup["f4"])).json()
        res = await client.put(f"/picks/{second['id']}", headers=_h(bob),
                               json={"team_id": setup["c"].id, "fixture_id": setup["f3"].id})
        assert res.status_code == 200, res.text

    @pytest.mark.asyncio
    async def test_change_to_the_other_picks_team_rejected(self, client, setup):
        bob = setup["bob"]
        await _activate(client, setup, bob, 2)
        await _pick(client, setup, bob, setup["a"], setup["f3"])
        second = (await _pick(client, setup, bob, setup["b"], setup["f4"])).json()
        res = await client.put(f"/picks/{second['id']}", headers=_h(bob),
                               json={"team_id": setup["a"].id, "fixture_id": setup["f3"].id})
        assert res.status_code == 400
        assert "already picked that team" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_third_pick_rejected(self, client, db_session, setup):
        bob = setup["bob"]
        # A third fixture in GW2 so a third pick is otherwise possible.
        extra = Fixture(external_id=107, competition_id=setup["comp"].id, home_team_id=setup["d"].id,
                        away_team_id=setup["a"].id, gameweek=2, status="NS",
                        kickoff_time=datetime.now(timezone.utc) + timedelta(days=3))
        db_session.add(extra)
        await db_session.commit()

        await _activate(client, setup, bob, 2)
        await _pick(client, setup, bob, setup["a"], setup["f3"])
        await _pick(client, setup, bob, setup["b"], setup["f4"])
        assert (await _pick(client, setup, bob, setup["d"], extra)).status_code == 400


class TestPlayWithPicks:
    """POST /double-weeks/picks switches the double week on and saves its
    picks in one go, so it's never used up without the second team."""

    async def _play(self, client, setup, user, picks, gameweek=2, pool=None):
        pool = pool or setup["pool"]
        return await client.post(f"/pools/{pool.id}/double-weeks/picks", headers=_h(user), json={
            "gameweek": gameweek,
            "picks": [{"fixture_id": f.id, "team_id": t.id} for t, f in picks],
        })

    async def _gw2_picks(self, db_session, setup, user):
        rows = (await db_session.execute(
            select(Pick.team_id).join(Fixture, Fixture.id == Pick.fixture_id)
            .where(Pick.pool_id == setup["pool"].id, Pick.user_id == user.id, Fixture.gameweek == 2)
        )).scalars().all()
        return sorted(rows)

    @pytest.mark.asyncio
    async def test_both_picks_at_once(self, client, db_session, setup):
        bob = setup["bob"]
        res = await self._play(client, setup, bob, [(setup["a"], setup["f3"]), (setup["b"], setup["f4"])])
        assert res.status_code == 200
        assert res.json()["active_gameweeks"] == [2]
        assert res.json()["remaining"] == 1
        assert await self._gw2_picks(db_session, setup, bob) == sorted([setup["a"].id, setup["b"].id])

    @pytest.mark.asyncio
    async def test_second_pick_after_first(self, client, db_session, setup):
        bob = setup["bob"]
        assert (await _pick(client, setup, bob, setup["a"], setup["f3"])).status_code == 201
        res = await self._play(client, setup, bob, [(setup["b"], setup["f4"])])
        assert res.status_code == 200
        assert await self._gw2_picks(db_session, setup, bob) == sorted([setup["a"].id, setup["b"].id])

    @pytest.mark.asyncio
    async def test_one_pick_alone_rejected(self, client, db_session, setup):
        """The bug: a double week ending up on with only one team picked."""
        bob = setup["bob"]
        res = await self._play(client, setup, bob, [(setup["a"], setup["f3"])])
        assert res.status_code == 400
        assert (await client.get(f"/pools/{setup['pool'].id}/double-weeks/me", headers=_h(bob))).json()["used"] == 0
        assert await self._gw2_picks(db_session, setup, bob) == []

    @pytest.mark.asyncio
    async def test_both_teams_from_one_match(self, client, db_session, setup):
        bob = setup["bob"]
        res = await self._play(client, setup, bob, [(setup["a"], setup["f3"]), (setup["c"], setup["f3"])])
        assert res.status_code == 200, res.text
        assert res.json()["active_gameweeks"] == [2]
        assert await self._gw2_picks(db_session, setup, bob) == sorted([setup["a"].id, setup["c"].id])

    @pytest.mark.asyncio
    async def test_second_pick_other_team_in_first_picks_match(self, client, db_session, setup):
        bob = setup["bob"]
        await _pick(client, setup, bob, setup["a"], setup["f3"])
        res = await self._play(client, setup, bob, [(setup["c"], setup["f3"])])
        assert res.status_code == 200, res.text
        assert await self._gw2_picks(db_session, setup, bob) == sorted([setup["a"].id, setup["c"].id])

    @pytest.mark.asyncio
    async def test_same_team_twice_rejected_and_nothing_saved(self, client, db_session, setup):
        bob = setup["bob"]
        res = await self._play(client, setup, bob, [(setup["a"], setup["f3"]), (setup["a"], setup["f3"])])
        assert res.status_code == 400
        assert "already picked that team" in res.json()["detail"]
        assert (await client.get(f"/pools/{setup['pool'].id}/double-weeks/me", headers=_h(bob))).json()["used"] == 0
        assert await self._gw2_picks(db_session, setup, bob) == []

    @pytest.mark.asyncio
    async def test_second_pick_same_team_as_first_rejected(self, client, setup):
        bob = setup["bob"]
        await _pick(client, setup, bob, setup["a"], setup["f3"])
        res = await self._play(client, setup, bob, [(setup["a"], setup["f3"])])
        assert res.status_code == 400
        assert "already picked that team" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_started_fixture_rejected(self, client, setup):
        res = await self._play(client, setup, setup["bob"],
                               [(setup["a"], setup["f1"]), (setup["c"], setup["f2"])], gameweek=1)
        assert res.status_code == 400
        assert "already started" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_fixture_from_another_gameweek_rejected(self, client, setup):
        res = await self._play(client, setup, setup["bob"], [(setup["a"], setup["f3"]), (setup["b"], setup["f6"])])
        assert res.status_code == 400
        assert "isn't in gameweek 2" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_team_not_in_fixture_rejected(self, client, setup):
        res = await self._play(client, setup, setup["bob"], [(setup["a"], setup["f3"]), (setup["a"], setup["f4"])])
        assert res.status_code == 400
        assert "Invalid team" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_team_limit_applies(self, client, db_session, setup):
        pool, bob = setup["pool"], setup["bob"]
        # bob has already used A twice (the pool's default limit)
        for f in (setup["f1"], setup["f5"]):
            db_session.add(Pick(pool_id=pool.id, user_id=bob.id, team_id=setup["a"].id, fixture_id=f.id,
                                competition_id=setup["comp"].id))
        await db_session.commit()
        res = await self._play(client, setup, bob, [(setup["a"], setup["f3"]), (setup["b"], setup["f4"])])
        assert res.status_code == 400
        assert "maximum" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_no_double_weeks_left(self, client, db_session, setup):
        pool = setup["pool"]
        pool.double_weeks = 0
        await db_session.commit()
        res = await self._play(client, setup, setup["bob"], [(setup["a"], setup["f3"]), (setup["b"], setup["f4"])])
        assert res.status_code == 400
        assert "no double weeks left" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_already_on_rejected(self, client, setup):
        bob = setup["bob"]
        await _activate(client, setup, bob, 2)
        res = await self._play(client, setup, bob, [(setup["a"], setup["f3"]), (setup["b"], setup["f4"])])
        assert res.status_code == 400
        assert "already on" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_two_more_after_first_pick_rejected(self, client, setup):
        bob = setup["bob"]
        await _pick(client, setup, bob, setup["a"], setup["f3"])
        res = await self._play(client, setup, bob, [(setup["b"], setup["f4"]), (setup["c"], setup["f3"])])
        assert res.status_code == 400
        assert "exactly two picks" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_fixture_from_another_competition_rejected(self, client, db_session, setup):
        other = Competition(external_id=140, name="La Liga", season=2025)
        db_session.add(other)
        await db_session.flush()
        foreign = Fixture(external_id=201, competition_id=other.id, home_team_id=setup["b"].id,
                          away_team_id=setup["d"].id, gameweek=2, status="NS",
                          kickoff_time=datetime.now(timezone.utc) + timedelta(days=2))
        db_session.add(foreign)
        await db_session.commit()
        res = await self._play(client, setup, setup["bob"], [(setup["a"], setup["f3"]), (setup["b"], foreign)])
        assert res.status_code == 400
        assert "isn't in gameweek 2" in res.json()["detail"]

    @pytest.mark.asyncio
    async def test_lives_pool_rejected(self, client, setup):
        res = await self._play(client, setup, setup["bob"], [(setup["a"], setup["f3"]), (setup["b"], setup["f4"])],
                               pool=setup["lives_pool"])
        assert res.status_code == 400

    @pytest.mark.asyncio
    async def test_non_member_rejected(self, client, db_session, setup):
        carol = User(userName="carol", email="carol@x.com", password=hash_password("pw"), firstName="C", lastName="C")
        db_session.add(carol)
        await db_session.commit()
        res = await self._play(client, setup, carol, [(setup["a"], setup["f3"]), (setup["b"], setup["f4"])])
        assert res.status_code == 403


# ==================== Scoring ====================

class TestDoubleWeekScoring:
    @pytest.mark.asyncio
    async def test_both_results_count(self, db_session, setup):
        await _add_scored_double(db_session, setup, setup["bob"])
        await process_gameweek_results(db_session, setup["comp"].id, 1)

        board = {r["username"]: r for r in await get_leaderboard(db_session, setup["pool"].id)}
        assert board["bob"]["total_points"] == 4  # win 3 + draw 1
        assert board["bob"]["goal_difference"] == 2

    @pytest.mark.asyncio
    async def test_both_teams_from_one_match_score_separately(self, db_session, setup):
        """Backing both sides of C 1-1 D: two draws, so 2 points and no goal difference."""
        pool, bob = setup["pool"], setup["bob"]
        db_session.add_all([
            DoubleWeek(pool_id=pool.id, user_id=bob.id, gameweek=1),
            Pick(pool_id=pool.id, user_id=bob.id, team_id=setup["c"].id, fixture_id=setup["f2"].id,
                 competition_id=setup["comp"].id),
            Pick(pool_id=pool.id, user_id=bob.id, team_id=setup["d"].id, fixture_id=setup["f2"].id,
                 competition_id=setup["comp"].id),
        ])
        await db_session.commit()
        await process_gameweek_results(db_session, setup["comp"].id, 1)

        board = {r["username"]: r for r in await get_leaderboard(db_session, pool.id)}
        assert board["bob"]["total_points"] == 2
        assert board["bob"]["goal_difference"] == 0

    @pytest.mark.asyncio
    async def test_unused_double_week_is_released(self, client, db_session, setup):
        pool, bob = setup["pool"], setup["bob"]
        db_session.add_all([
            DoubleWeek(pool_id=pool.id, user_id=bob.id, gameweek=1),
            Pick(pool_id=pool.id, user_id=bob.id, team_id=setup["a"].id, fixture_id=setup["f1"].id,
                 competition_id=setup["comp"].id),
        ])
        await db_session.commit()

        await process_gameweek_results(db_session, setup["comp"].id, 1)

        status = await client.get(f"/pools/{pool.id}/double-weeks/me", headers=_h(bob))
        assert status.json()["used"] == 0
        assert status.json()["remaining"] == 2

    @pytest.mark.asyncio
    async def test_team_picks_flag_double(self, client, db_session, setup):
        await _add_scored_double(db_session, setup, setup["bob"])
        res = await client.get(
            f"/pools/{setup['pool'].id}/team-leaderboard/{setup['a'].id}", headers=_h(setup["alice"])
        )
        assert res.json()["picks"][0]["is_double"] is True


# ==================== Admin ====================

class TestAdminAllowance:
    async def _set(self, client, setup, n, user=None, pool=None):
        pool = pool or setup["pool"]
        return await client.put(f"/pools/{pool.id}/double-weeks/allowance",
                                json={"double_weeks": n}, headers=_h(user or setup["alice"]))

    @pytest.mark.asyncio
    async def test_admin_can_change(self, client, setup):
        res = await self._set(client, setup, 3)
        assert res.status_code == 200
        assert res.json()["double_weeks"] == 3

    @pytest.mark.asyncio
    async def test_non_admin_forbidden(self, client, setup):
        assert (await self._set(client, setup, 3, user=setup["bob"])).status_code == 403

    @pytest.mark.asyncio
    async def test_lives_pool_rejected(self, client, setup):
        assert (await self._set(client, setup, 2, pool=setup["lives_pool"])).status_code == 400

    @pytest.mark.asyncio
    async def test_cannot_go_below_used_but_can_switch_off(self, client, setup):
        bob = setup["bob"]
        await _activate(client, setup, bob, 2)
        await _activate(client, setup, bob, 3)
        assert (await self._set(client, setup, 1)).status_code == 400
        assert (await self._set(client, setup, 0)).status_code == 200


class TestMemberAllowance:
    """Per-member override, e.g. extra double weeks for a late joiner."""

    async def _set(self, client, setup, user, n, admin=None, pool=None):
        pool = pool or setup["pool"]
        return await client.put(f"/pools/{pool.id}/double-weeks/members/{user.id}",
                                json={"double_weeks": n}, headers=_h(admin or setup["alice"]))

    @pytest.mark.asyncio
    async def test_override_changes_only_that_member(self, client, setup):
        bob, alice = setup["bob"], setup["alice"]
        res = await self._set(client, setup, bob, 6)
        assert res.status_code == 200
        assert res.json() == {"user_id": bob.id, "username": "bob", "allowance": 6, "used": 0, "is_custom": True}

        pool = setup["pool"]
        bob_status = (await client.get(f"/pools/{pool.id}/double-weeks/me", headers=_h(bob))).json()
        alice_status = (await client.get(f"/pools/{pool.id}/double-weeks/me", headers=_h(alice))).json()
        assert bob_status["allowance"] == 6
        assert alice_status["allowance"] == 2

    @pytest.mark.asyncio
    async def test_override_lets_member_go_past_pool_number(self, client, setup):
        bob = setup["bob"]
        await self._set(client, setup, bob, 1)
        assert (await _activate(client, setup, bob, 2)).status_code == 200
        assert (await _activate(client, setup, bob, 3)).status_code == 400

    @pytest.mark.asyncio
    async def test_reset_to_pool_number(self, client, setup):
        bob = setup["bob"]
        await self._set(client, setup, bob, 6)
        res = await self._set(client, setup, bob, None)
        assert res.status_code == 200
        assert res.json()["allowance"] == 2
        assert res.json()["is_custom"] is False

    @pytest.mark.asyncio
    async def test_pool_change_doesnt_touch_override(self, client, setup):
        pool, bob = setup["pool"], setup["bob"]
        await self._set(client, setup, bob, 6)
        await client.put(f"/pools/{pool.id}/double-weeks/allowance", json={"double_weeks": 3}, headers=_h(setup["alice"]))
        members = (await client.get(f"/pools/{pool.id}/double-weeks/members", headers=_h(setup["alice"]))).json()
        assert {m["username"]: m["allowance"] for m in members} == {"alice": 3, "bob": 6}

    @pytest.mark.asyncio
    async def test_overridden_member_doesnt_block_pool_change(self, client, setup):
        """bob has his own 6 and used 2 - the pool can still drop to 1."""
        pool, bob = setup["pool"], setup["bob"]
        await self._set(client, setup, bob, 6)
        await _activate(client, setup, bob, 2)
        await _activate(client, setup, bob, 3)
        res = await client.put(f"/pools/{pool.id}/double-weeks/allowance", json={"double_weeks": 1}, headers=_h(setup["alice"]))
        assert res.status_code == 200

    @pytest.mark.asyncio
    async def test_cannot_go_below_used(self, client, setup):
        bob = setup["bob"]
        await _activate(client, setup, bob, 2)
        await _activate(client, setup, bob, 3)
        assert (await self._set(client, setup, bob, 1)).status_code == 400
        assert (await self._set(client, setup, bob, 2)).status_code == 200

    @pytest.mark.asyncio
    async def test_too_many_rejected(self, client, setup):
        assert (await self._set(client, setup, setup["bob"], 11)).status_code == 400

    @pytest.mark.asyncio
    async def test_non_admin_forbidden(self, client, setup):
        bob = setup["bob"]
        assert (await self._set(client, setup, bob, 6, admin=bob)).status_code == 403
        pool = setup["pool"]
        assert (await client.get(f"/pools/{pool.id}/double-weeks/members", headers=_h(bob))).status_code == 403

    @pytest.mark.asyncio
    async def test_lives_pool_rejected(self, client, setup):
        assert (await self._set(client, setup, setup["bob"], 4, pool=setup["lives_pool"])).status_code == 400

    @pytest.mark.asyncio
    async def test_non_member_404(self, client, db_session, setup):
        carol = User(userName="carol", email="carol@x.com", password=hash_password("pw"), firstName="C", lastName="C")
        db_session.add(carol)
        await db_session.commit()
        assert (await self._set(client, setup, carol, 4)).status_code == 404

    @pytest.mark.asyncio
    async def test_members_list_shows_usage(self, client, setup):
        pool, bob = setup["pool"], setup["bob"]
        await _activate(client, setup, bob, 2)
        members = (await client.get(f"/pools/{pool.id}/double-weeks/members", headers=_h(setup["alice"]))).json()
        by_name = {m["username"]: m for m in members}
        assert by_name["bob"]["used"] == 1
        assert by_name["alice"]["used"] == 0

    @pytest.mark.asyncio
    async def test_admin_edit_uses_override(self, client, setup):
        pool, bob = setup["pool"], setup["bob"]
        await self._set(client, setup, bob, 0)
        res = await client.put(f"/admin/pools/{pool.id}/users/{bob.id}/picks", headers=_h(setup["alice"]), json={
            "picks": [
                {"fixture_id": setup["f1"].id, "team_id": setup["a"].id},
                {"fixture_id": setup["f2"].id, "team_id": setup["c"].id},
            ],
        })
        assert res.status_code == 400


class TestAdminEditPicks:
    @pytest.mark.asyncio
    async def test_admin_can_enter_double_week(self, client, db_session, setup):
        pool, bob = setup["pool"], setup["bob"]
        res = await client.put(f"/admin/pools/{pool.id}/users/{bob.id}/picks", headers=_h(setup["alice"]), json={
            "picks": [
                {"fixture_id": setup["f1"].id, "team_id": setup["a"].id},
                {"fixture_id": setup["f2"].id, "team_id": setup["c"].id},
            ],
        })
        assert res.status_code == 200
        assert res.json()["total_points"] == 4

        rows = (await db_session.execute(select(DoubleWeek).where(DoubleWeek.user_id == bob.id))).scalars().all()
        assert [r.gameweek for r in rows] == [1]

    @pytest.mark.asyncio
    async def test_editing_another_week_keeps_double_week_points(self, client, db_session, setup):
        """Regression: the reset+replay must reset *both* picks of a double week."""
        pool, bob = setup["pool"], setup["bob"]
        await _add_scored_double(db_session, setup, bob)
        await process_gameweek_results(db_session, setup["comp"].id, 1)

        res = await client.put(f"/admin/pools/{pool.id}/users/{bob.id}/picks", headers=_h(setup["alice"]), json={
            "picks": [{"fixture_id": setup["f3"].id, "team_id": setup["a"].id}],
        })
        assert res.status_code == 200
        assert res.json()["total_points"] == 4

    @pytest.mark.asyncio
    async def test_admin_double_in_lives_pool_rejected(self, client, setup):
        pool, bob = setup["lives_pool"], setup["bob"]
        res = await client.put(f"/admin/pools/{pool.id}/users/{bob.id}/picks", headers=_h(setup["alice"]), json={
            "picks": [
                {"fixture_id": setup["f1"].id, "team_id": setup["a"].id},
                {"fixture_id": setup["f2"].id, "team_id": setup["c"].id},
            ],
        })
        assert res.status_code == 400


# ==================== Notifications ====================

class TestDoubleWeekNotifications:
    @pytest.fixture
    def pushes(self, monkeypatch):
        calls = []

        async def fake_send(token, title, body, data=None):
            calls.append(body)
            return True

        monkeypatch.setattr(notifications_module, "send_push_notification", fake_send)
        return calls

    async def _scored_double(self, db_session, setup):
        await _add_scored_double(db_session, setup, setup["bob"])
        db_session.add(PushToken(user_id=setup["bob"].id, token="ExponentPushToken[bob]", platform="ios"))
        await db_session.commit()
        picks = (await db_session.execute(
            select(Pick).where(Pick.user_id == setup["bob"].id).order_by(Pick.id)
        )).scalars().all()
        for pick, (result, points) in zip(picks, [("WIN", 3), ("DRAW", 1)]):
            pick.result, pick.points = result, points
        await db_session.commit()
        return picks

    @pytest.mark.asyncio
    async def test_both_picks_combined_into_one(self, db_session, setup, pushes):
        picks = await self._scored_double(db_session, setup)
        sent = await notifications_module.notify_pick_results(db_session, picks)
        assert sent == 1
        assert pushes[0].startswith("Double week: ")
        assert "beat" in pushes[0] and "drew" in pushes[0] and pushes[0].endswith("+4 points.")
        assert "⚡" not in pushes[0] and "pts" not in pushes[0]

    @pytest.mark.asyncio
    async def test_picks_scored_separately_each_notify(self, db_session, setup, pushes):
        picks = await self._scored_double(db_session, setup)
        assert await notifications_module.notify_pick_results(db_session, [picks[0]]) == 1
        assert await notifications_module.notify_pick_results(db_session, [picks[1]]) == 1
        # ...but never the same pick twice
        assert await notifications_module.notify_pick_results(db_session, [picks[1]]) == 0


# ==================== Clean-up ====================

class TestCleanup:
    @pytest.mark.asyncio
    async def test_leave_pool_removes_double_weeks(self, client, db_session, setup):
        await _activate(client, setup, setup["bob"], 2)
        res = await client.delete(f"/pools/{setup['pool'].id}/leave", headers=_h(setup["bob"]))
        assert res.status_code == 200
        rows = (await db_session.execute(select(DoubleWeek))).scalars().all()
        assert rows == []

    @pytest.mark.asyncio
    async def test_delete_pool_with_double_weeks(self, client, db_session, setup):
        await _activate(client, setup, setup["bob"], 2)
        res = await client.delete(f"/pools/{setup['pool'].id}", headers=_h(setup["alice"]))
        assert res.status_code == 200

    @pytest.mark.asyncio
    async def test_delete_account_with_double_weeks(self, client, setup):
        await _activate(client, setup, setup["bob"], 2)
        res = await client.delete("/users/me", headers=_h(setup["bob"]))
        assert res.status_code == 200


# ==================== Double weeks left on the leaderboard ====================

class TestDoubleWeeksLeftOnLeaderboard:
    """Each player's double weeks left, shown under Picks left on their picks
    screen (Michael, 2026-12-19). Any member can see it, as picks are visible."""

    @pytest.mark.asyncio
    async def test_counts_down_as_double_weeks_are_used(self, client, db_session, setup):
        pool, bob = setup["pool"], setup["bob"]
        db_session.add(DoubleWeek(pool_id=pool.id, user_id=bob.id, gameweek=2))
        await db_session.commit()

        res = await client.get(f"/pools/{pool.id}/leaderboard", headers=_h(bob))
        board = {r["username"]: r for r in res.json()}
        assert board["alice"]["double_weeks_left"] == 2
        assert board["bob"]["double_weeks_left"] == 1

    @pytest.mark.asyncio
    async def test_uses_a_members_own_number(self, db_session, setup):
        pool, bob = setup["pool"], setup["bob"]
        stats = (await db_session.execute(
            select(PoolUserStats).where(PoolUserStats.pool_id == pool.id, PoolUserStats.user_id == bob.id)
        )).scalar_one()
        stats.double_weeks_override = 4
        await db_session.commit()

        board = {r["username"]: r for r in await get_leaderboard(db_session, pool.id)}
        assert board["bob"]["double_weeks_left"] == 4

    @pytest.mark.asyncio
    async def test_never_below_zero_when_the_number_is_lowered(self, db_session, setup):
        pool, bob = setup["pool"], setup["bob"]
        db_session.add_all([DoubleWeek(pool_id=pool.id, user_id=bob.id, gameweek=gw) for gw in (2, 3)])
        stats = (await db_session.execute(
            select(PoolUserStats).where(PoolUserStats.pool_id == pool.id, PoolUserStats.user_id == bob.id)
        )).scalar_one()
        stats.double_weeks_override = 1
        await db_session.commit()

        board = {r["username"]: r for r in await get_leaderboard(db_session, pool.id)}
        assert board["bob"]["double_weeks_left"] == 0

    @pytest.mark.asyncio
    async def test_null_in_lives_pools_and_pools_without_double_weeks(self, client, db_session, setup):
        lives = {r["username"]: r for r in await get_leaderboard(db_session, setup["lives_pool"].id)}
        assert lives["bob"]["double_weeks_left"] is None

        setup["pool"].double_weeks = 0
        await db_session.commit()
        res = await client.get(f"/pools/{setup['pool'].id}/leaderboard", headers=_h(setup["bob"]))
        assert all(r["double_weeks_left"] is None for r in res.json())
