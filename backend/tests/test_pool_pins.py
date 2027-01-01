"""Pinning pools to Home (Michael, 2027-01-01): a member pins or unpins a
pool; only their own pool list shows it; pinning again keeps its place."""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import uuid
import pytest
import pytest_asyncio
from app.models.pool import Pool, PoolUserStats
from app.models.user import User
from app.utils.auth import create_access_token, hash_password


async def _pool(db, test_user, competition, name):
    pool = Pool(
        session_code=uuid.uuid4().hex[:6].upper(), name=name, competition_id=competition.id,
        start_gameweek=1, max_picks_per_team=2, total_lives=3, created_by=test_user.id,
    )
    db.add(pool)
    await db.commit()
    db.add(PoolUserStats(pool_id=pool.id, user_id=test_user.id, total_points=0, lives_left=3))
    await db.commit()
    return pool


@pytest_asyncio.fixture
async def pools(db_session, test_user, test_competition):
    return [await _pool(db_session, test_user, test_competition, f"Pool {i}") for i in range(3)]


@pytest_asyncio.fixture
async def member(db_session, pools):
    user = User(userName="member", email="member@example.com", password=hash_password("pw123456"),
                firstName="M", lastName="B")
    db_session.add(user)
    await db_session.commit()
    db_session.add(PoolUserStats(pool_id=pools[0].id, user_id=user.id, total_points=0, lives_left=3))
    await db_session.commit()
    return user, {"Authorization": f"Bearer {create_access_token(user.id)}"}


async def _mine(client, user_id, headers):
    res = await client.get(f"/users/{user_id}/pools", headers=headers)
    assert res.status_code == 200
    return {row["pool_id"]: row["pinned_at"] for row in res.json()}


class TestPin:
    @pytest.mark.asyncio
    async def test_pin_shows_on_my_pools_and_unpin_clears_it(self, client, test_user, auth_headers, pools):
        assert set((await _mine(client, test_user.id, auth_headers)).values()) == {None}

        res = await client.put(f"/pools/{pools[1].id}/pin", headers=auth_headers)
        assert res.status_code == 200
        assert res.json()["pinned_at"] is not None
        mine = await _mine(client, test_user.id, auth_headers)
        assert mine[pools[1].id] is not None
        assert mine[pools[0].id] is None and mine[pools[2].id] is None

        res = await client.delete(f"/pools/{pools[1].id}/pin", headers=auth_headers)
        assert res.status_code == 200 and res.json()["pinned_at"] is None
        assert (await _mine(client, test_user.id, auth_headers))[pools[1].id] is None

    @pytest.mark.asyncio
    async def test_pinning_again_keeps_its_place(self, client, auth_headers, pools):
        first = (await client.put(f"/pools/{pools[0].id}/pin", headers=auth_headers)).json()["pinned_at"]
        again = (await client.put(f"/pools/{pools[0].id}/pin", headers=auth_headers)).json()["pinned_at"]
        # (SQLite drops the timezone on the way back; Postgres keeps it.)
        assert again.rstrip("Z") == first.rstrip("Z")

    @pytest.mark.asyncio
    async def test_pins_are_per_member(self, client, test_user, auth_headers, pools, member):
        user, headers = member
        await client.put(f"/pools/{pools[0].id}/pin", headers=headers)
        assert (await _mine(client, user.id, headers))[pools[0].id] is not None
        assert (await _mine(client, test_user.id, auth_headers))[pools[0].id] is None

    @pytest.mark.asyncio
    async def test_other_members_pins_never_show(self, client, auth_headers, pools, member):
        _, headers = member
        await client.put(f"/pools/{pools[0].id}/pin", headers=headers)
        rows = (await client.get(f"/pools/{pools[0].id}/users", headers=auth_headers)).json()
        assert all("pinned_at" not in row for row in rows)
        detail = (await client.get(f"/pools/{pools[0].id}", headers=auth_headers)).json()
        assert all("pinned_at" not in row for row in detail["users_stats"])

    @pytest.mark.asyncio
    async def test_only_members_can_pin(self, client, pools, member):
        _, headers = member  # in pools[0] only
        assert (await client.put(f"/pools/{pools[1].id}/pin", headers=headers)).status_code == 404
        assert (await client.delete(f"/pools/{pools[1].id}/pin", headers=headers)).status_code == 404
        assert (await client.put(f"/pools/{pools[0].id}/pin")).status_code in (401, 403)
