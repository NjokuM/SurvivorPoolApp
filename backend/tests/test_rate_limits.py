"""Rate limits on failed attempts (Michael, 2026-12-18): guessing invite codes
or passwords gets a 429, while normal use - many people in one pub joining
with the right code - never does."""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import pytest
import pytest_asyncio
from app.models.pool import Pool, PoolUserStats
from app.models.user import User
from app.utils import rate_limit
from app.utils.auth import create_access_token, hash_password

PUB = {"X-Forwarded-For": "203.0.113.7"}
OTHER = {"X-Forwarded-For": "198.51.100.9"}


@pytest_asyncio.fixture
async def pool(db_session, test_user, test_competition):
    p = Pool(session_code="9EC60A", name="The Crown", competition_id=test_competition.id,
             start_gameweek=1, has_lives=False, created_by=test_user.id)
    db_session.add(p)
    await db_session.commit()
    await db_session.refresh(p)
    db_session.add(PoolUserStats(pool_id=p.id, user_id=test_user.id, lives_left=3))
    await db_session.commit()
    return p


async def _make_user(db_session, n):
    u = User(userName=f"punter{n}", email=f"punter{n}@example.com", password=hash_password("password123"),
             firstName="P", lastName=str(n))
    db_session.add(u)
    await db_session.commit()
    await db_session.refresh(u)
    return u


class TestInviteCodeGuessing:
    @pytest.mark.asyncio
    async def test_wrong_codes_are_limited_per_ip(self, client, pool):
        for i in range(rate_limit.invite_misses.limit):
            res = await client.get(f"/invites/AAAA{i:02d}", headers=PUB)
            assert res.status_code == 404
        res = await client.get("/invites/9EC60A", headers=PUB)
        assert res.status_code == 429
        assert int(res.headers["retry-after"]) > 0
        # Another IP is unaffected.
        assert (await client.get("/invites/9EC60A", headers=OTHER)).status_code == 200

    @pytest.mark.asyncio
    async def test_a_whole_pub_using_the_right_code_is_never_limited(self, client, db_session, pool):
        for i in range(60):
            assert (await client.get("/invites/9EC60A", headers=PUB)).status_code == 200
            assert (await client.get("/join/9EC60A", headers=PUB)).status_code == 200
        for i in range(40):
            user = await _make_user(db_session, i)
            headers = {**PUB, "Authorization": f"Bearer {create_access_token(user.id)}"}
            res = await client.post("/pools/join_by_code", headers=headers,
                                    json={"user_id": user.id, "session_code": "9EC60A"})
            assert res.status_code == 200

    @pytest.mark.asyncio
    async def test_landing_page_and_join_share_the_count(self, client, pool, auth_headers):
        limit = rate_limit.invite_misses.limit
        for i in range(limit // 2):
            assert (await client.get(f"/join/BBBB{i:02d}", headers=PUB)).status_code == 404
        for i in range(limit - limit // 2):
            res = await client.post("/pools/join_by_code", headers={**PUB, **auth_headers},
                                    json={"user_id": 0, "session_code": f"CCCC{i:02d}"})
            assert res.status_code == 404
        page = await client.get("/join/9EC60A", headers=PUB)
        assert page.status_code == 429
        assert "Too many tries" in page.text
        res = await client.post("/pools/join_by_code", headers={**PUB, **auth_headers},
                                json={"user_id": 0, "session_code": "9EC60A"})
        assert res.status_code == 429

    @pytest.mark.asyncio
    async def test_uses_the_address_railways_proxy_added(self, client, pool):
        # A client can put anything first in X-Forwarded-For; the last entry
        # is the one the proxy saw.
        for i in range(rate_limit.invite_misses.limit):
            spoofed = {"X-Forwarded-For": f"10.0.0.{i}, 203.0.113.7"}
            await client.get(f"/invites/DDDD{i:02d}", headers=spoofed)
        assert (await client.get("/invites/9EC60A", headers=PUB)).status_code == 429


class TestPasswordGuessing:
    @pytest.mark.asyncio
    async def test_wrong_passwords_lock_the_account_for_a_while(self, client, test_user):
        for _ in range(rate_limit.login_failures_by_email.limit):
            res = await client.post("/login", data={"email": "test@example.com", "password": "nope"}, headers=PUB)
            assert res.json()["success"] is False
        # Even the right password is refused until the window passes.
        res = await client.post("/login", data={"email": "TEST@example.com", "password": "password123"}, headers=OTHER)
        assert res.status_code == 429

    @pytest.mark.asyncio
    async def test_signing_in_clears_the_account_count(self, client, test_user):
        for _ in range(2):
            for _ in range(rate_limit.login_failures_by_email.limit - 1):
                await client.post("/login", data={"email": "test@example.com", "password": "nope"}, headers=PUB)
            res = await client.post("/login", data={"email": "test@example.com", "password": "password123"}, headers=PUB)
            assert res.status_code == 200
            assert res.json()["success"] is True

    @pytest.mark.asyncio
    async def test_one_ip_trying_many_accounts_is_limited(self, client):
        for i in range(rate_limit.login_failures_by_ip.limit):
            await client.post("/login", data={"email": f"victim{i}@example.com", "password": "nope"}, headers=PUB)
        res = await client.post("/login", data={"email": "someone@example.com", "password": "x"}, headers=PUB)
        assert res.status_code == 429


class TestWindow:
    def test_failures_expire_after_the_window(self, monkeypatch):
        clock = [1000.0]
        monkeypatch.setattr(rate_limit.time, "monotonic", lambda: clock[0])
        limiter = rate_limit.FailureLimiter("t", limit=2, window=60)
        limiter.record_failure("k")
        limiter.record_failure("k")
        assert limiter.retry_after("k") == 61
        clock[0] += 30
        assert 0 < limiter.retry_after("k") <= 31
        clock[0] += 31
        assert limiter.retry_after("k") == 0
