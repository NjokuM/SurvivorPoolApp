"""Rate limits on failed attempts (Michael, 2026-12-18): guessing invite codes
or passwords gets a 429, while normal use - many people in one pub joining
with the right code - never does."""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import asyncio
from datetime import datetime, timedelta, timezone
from types import SimpleNamespace

import pytest
import pytest_asyncio
from app.models.pool import Pool, PoolUserStats
from app.models.user import User
from app.utils import rate_limit
from app.utils.auth import create_access_token, hash_password

PUB_IP = "81.2.69.160"
PUB = {"X-Forwarded-For": PUB_IP}
OTHER = {"X-Forwarded-For": "62.40.32.1"}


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


async def _login(client, password, headers, email="test@example.com"):
    return await client.post("/login", data={"email": email, "password": password}, headers=headers)


class TestClientIp:
    def _req(self, headers=None, host="127.0.0.1"):
        return SimpleNamespace(headers={k.lower(): v for k, v in (headers or {}).items()},
                               client=SimpleNamespace(host=host))

    def test_prefers_x_real_ip_then_the_last_forwarded_hop(self):
        assert rate_limit.client_ip(self._req({"X-Real-IP": "81.2.69.160", "X-Forwarded-For": "62.40.32.1"})) == "81.2.69.160"
        assert rate_limit.client_ip(self._req({"X-Forwarded-For": "1.1.1.1, 81.2.69.160"})) == "81.2.69.160"

    def test_internal_or_odd_addresses_turn_per_ip_limits_off(self):
        # Never lump every user into one bucket behind an internal proxy.
        assert rate_limit.client_ip(self._req({"X-Forwarded-For": "10.0.0.4"})) is None
        assert rate_limit.client_ip(self._req({"X-Forwarded-For": "100.64.1.9"})) is None
        assert rate_limit.client_ip(self._req({"X-Forwarded-For": "not-an-ip"})) is None
        assert rate_limit.client_ip(self._req()) is None  # loopback socket

    def test_ipv4_in_ipv6_form_still_counts(self):
        assert rate_limit.client_ip(self._req({"X-Real-IP": "::ffff:81.2.69.160"})) == "81.2.69.160"

    def test_ipv6_is_grouped_by_64(self):
        a = rate_limit.client_ip(self._req({"X-Real-IP": "2a00:1450:4009:81a::200e"}))
        b = rate_limit.client_ip(self._req({"X-Real-IP": "2a00:1450:4009:81a:ffff::1"}))
        assert a == b == "2a00:1450:4009:81a::/64"


class TestInviteCodeGuessing:
    @pytest.mark.asyncio
    async def test_wrong_codes_are_limited_per_ip(self, client, pool):
        for i in range(rate_limit.invite_misses.limit):
            assert (await client.get(f"/invites/AAAA{i:02d}", headers=PUB)).status_code == 404
        res = await client.get("/invites/9EC60A", headers=PUB)
        assert res.status_code == 429
        assert int(res.headers["retry-after"]) > 0
        # Another IP is unaffected.
        assert (await client.get("/invites/9EC60A", headers=OTHER)).status_code == 200

    @pytest.mark.asyncio
    async def test_a_whole_pub_using_the_right_code_is_never_limited(self, client, db_session, pool):
        for _ in range(60):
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
        assert int(page.headers["retry-after"]) > 0
        res = await client.post("/pools/join_by_code", headers={**PUB, **auth_headers},
                                json={"user_id": 0, "session_code": "9EC60A"})
        assert res.status_code == 429

    @pytest.mark.asyncio
    async def test_spoofed_first_hops_dont_dodge_the_limit(self, client, pool):
        for i in range(rate_limit.invite_misses.limit):
            spoofed = {"X-Forwarded-For": f"1.1.1.{i}, {PUB_IP}"}
            await client.get(f"/invites/DDDD{i:02d}", headers=spoofed)
        assert (await client.get("/invites/9EC60A", headers=PUB)).status_code == 429

    @pytest.mark.asyncio
    async def test_no_usable_ip_never_shares_one_bucket(self, client, pool):
        internal = {"X-Forwarded-For": "10.0.0.4"}
        for i in range(rate_limit.invite_misses.limit + 10):
            assert (await client.get(f"/invites/EEEE{i:02d}", headers=internal)).status_code == 404
        assert (await client.get("/invites/9EC60A", headers=internal)).status_code == 200

    @pytest.mark.asyncio
    async def test_simultaneous_guesses_cant_all_slip_through(self, client, pool):
        n = rate_limit.invite_misses.limit + 20
        results = await asyncio.gather(*[client.get(f"/invites/FFFF{i:02d}", headers=PUB) for i in range(n)])
        assert sum(r.status_code == 404 for r in results) <= rate_limit.invite_misses.limit


class TestPasswordGuessing:
    @pytest.mark.asyncio
    async def test_wrong_passwords_from_one_ip_are_limited(self, client, test_user):
        for _ in range(rate_limit.login_failures_by_email_ip.limit):
            assert (await _login(client, "nope", PUB)).json()["success"] is False
        assert (await _login(client, "password123", PUB)).status_code == 429

    @pytest.mark.asyncio
    async def test_someone_else_cant_lock_you_out_from_their_ip(self, client, test_user):
        for _ in range(rate_limit.login_failures_by_email_ip.limit):
            await _login(client, "nope", PUB)
        res = await _login(client, "password123", OTHER)
        assert res.status_code == 200 and res.json()["success"] is True

    @pytest.mark.asyncio
    async def test_guessing_one_account_from_many_ips_is_limited(self, client, test_user):
        per_ip = rate_limit.login_failures_by_email_ip.limit - 1
        ips = [f"81.2.69.{i}" for i in range(1, 30)]
        tries = 0
        for ip in ips:
            for _ in range(per_ip):
                if tries == rate_limit.login_failures_by_email.limit:
                    break
                await _login(client, "nope", {"X-Forwarded-For": ip})
                tries += 1
        # Every source that took part is refused now...
        assert (await _login(client, "password123", {"X-Forwarded-For": ips[0]})).status_code == 429
        # ...but the owner on a clean connection still gets in.
        res = await _login(client, "password123", {"X-Forwarded-For": "62.40.32.99"})
        assert res.status_code == 200 and res.json()["success"] is True

    @pytest.mark.asyncio
    async def test_signing_in_clears_the_count(self, client, test_user):
        for _ in range(2):
            for _ in range(rate_limit.login_failures_by_email_ip.limit - 1):
                await _login(client, "nope", PUB)
            res = await _login(client, "password123", PUB)
            assert res.status_code == 200 and res.json()["success"] is True

    @pytest.mark.asyncio
    async def test_resetting_the_password_lifts_the_lockout(self, client, db_session, test_user):
        for _ in range(rate_limit.login_failures_by_email_ip.limit):
            await _login(client, "nope", PUB)
        assert (await _login(client, "password123", PUB)).status_code == 429
        test_user.password_reset_code_hash = hash_password("123456")
        test_user.password_reset_expires_at = datetime.now(timezone.utc) + timedelta(minutes=10)
        test_user.password_reset_attempts = 0
        await db_session.commit()
        res = await client.post("/reset-password",
                                json={"email": "test@example.com", "code": "123456", "new_password": "newpassword1"})
        assert res.status_code == 200
        res = await _login(client, "newpassword1", PUB)
        assert res.status_code == 200 and res.json()["success"] is True

    @pytest.mark.asyncio
    async def test_one_ip_trying_many_accounts_is_limited(self, client):
        for i in range(rate_limit.login_failures_by_ip.limit):
            await _login(client, "nope", PUB, email=f"victim{i}@example.com")
        assert (await _login(client, "x", PUB, email="someone@example.com")).status_code == 429

    @pytest.mark.asyncio
    async def test_simultaneous_wrong_passwords_cant_all_slip_through(self, client, test_user):
        n = rate_limit.login_failures_by_email_ip.limit + 15
        results = await asyncio.gather(*[_login(client, "nope", PUB) for _ in range(n)])
        assert sum(r.status_code == 200 for r in results) <= rate_limit.login_failures_by_email_ip.limit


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

    def test_old_keys_are_swept_so_memory_doesnt_grow(self, monkeypatch):
        clock = [1000.0]
        monkeypatch.setattr(rate_limit.time, "monotonic", lambda: clock[0])
        limiter = rate_limit.FailureLimiter("t", limit=5, window=60)
        for i in range(100):
            limiter.record_failure(f"old{i}")
        clock[0] += 61
        for i in range(rate_limit.SWEEP_EVERY):
            limiter.record_failure("fresh")
        assert set(limiter._hits) == {"fresh"}
