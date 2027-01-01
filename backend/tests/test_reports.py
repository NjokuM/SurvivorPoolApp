"""Reporting pictures (Michael, 2027-01-01; App Store guideline 1.2):
members report a pool picture or another player's photo; reports are
reviewed with the cron secret, which removes the picture or dismisses them;
they're cleaned up with the pool, the member and the account."""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import base64
import uuid
import pytest
import pytest_asyncio
from sqlalchemy import select
from app.models.pool import Pool, PoolImage, PoolUserStats
from app.models.report import ContentReport
from app.models.user import User, UserAvatar
from app.utils.auth import create_access_token, hash_password

JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 64 + b"\xff\xd9"
CRON = {"x-cron-secret": "test-cron-secret"}


def _b64(data):
    return base64.b64encode(data).decode()


async def _user(db, name):
    user = User(userName=name, email=f"{name}@example.com", password=hash_password("pw123456"), firstName=name, lastName="X")
    db.add(user)
    await db.commit()
    return user, {"Authorization": f"Bearer {create_access_token(user.id)}"}


@pytest_asyncio.fixture
async def setup(db_session, client, test_user, auth_headers, test_competition):
    """test_user is the admin of a pool with a picture and a profile photo;
    `member` is in the pool; `outsider` isn't."""
    pool = Pool(
        session_code=uuid.uuid4().hex[:6].upper(), name="Reported", competition_id=test_competition.id,
        start_gameweek=1, max_picks_per_team=2, total_lives=3, created_by=test_user.id,
    )
    db_session.add(pool)
    await db_session.commit()
    member, member_h = await _user(db_session, "member")
    outsider, outsider_h = await _user(db_session, "outsider")
    for uid in (test_user.id, member.id):
        db_session.add(PoolUserStats(pool_id=pool.id, user_id=uid, total_points=0, lives_left=3))
    await db_session.commit()
    await client.put(f"/pools/{pool.id}/image", headers=auth_headers, json={"image": _b64(JPEG)})
    await client.put("/users/me/avatar", headers=auth_headers, json={"image": _b64(JPEG)})
    return dict(pool=pool, admin=test_user, admin_h=auth_headers, member=member, member_h=member_h,
                outsider=outsider, outsider_h=outsider_h)


async def _reports(db):
    return (await db.execute(select(ContentReport).execution_options(populate_existing=True))).scalars().all()


class TestReport:
    @pytest.mark.asyncio
    async def test_a_member_reports_the_pool_picture(self, client, setup, db_session):
        res = await client.post("/reports", headers=setup["member_h"],
                                json={"kind": "pool_image", "pool_id": setup["pool"].id, "reason": " rude "})
        assert res.status_code == 201
        [r] = await _reports(db_session)
        assert (r.kind, r.pool_id, r.user_id, r.reporter_id, r.reason) == (
            "pool_image", setup["pool"].id, None, setup["member"].id, "rude")

    @pytest.mark.asyncio
    async def test_a_member_reports_another_players_photo(self, client, setup, db_session):
        res = await client.post("/reports", headers=setup["member_h"], json={"kind": "avatar", "user_id": setup["admin"].id})
        assert res.status_code == 201
        [r] = await _reports(db_session)
        assert (r.kind, r.user_id, r.pool_id) == ("avatar", setup["admin"].id, None)

    @pytest.mark.asyncio
    async def test_reporting_twice_keeps_one_open_report(self, client, setup, db_session):
        body = {"kind": "pool_image", "pool_id": setup["pool"].id}
        first = (await client.post("/reports", headers=setup["member_h"], json=body)).json()["id"]
        second = (await client.post("/reports", headers=setup["member_h"], json=body)).json()["id"]
        assert first == second
        assert len(await _reports(db_session)) == 1

    @pytest.mark.asyncio
    async def test_only_pictures_you_can_see(self, client, setup, db_session):
        pool_id, admin_id = setup["pool"].id, setup["admin"].id
        h = setup["outsider_h"]
        assert (await client.post("/reports", headers=h, json={"kind": "pool_image", "pool_id": pool_id})).status_code == 404
        assert (await client.post("/reports", headers=h, json={"kind": "avatar", "user_id": admin_id})).status_code == 404
        # Not your own photo, and not a photo that isn't there.
        assert (await client.post("/reports", headers=setup["admin_h"], json={"kind": "avatar", "user_id": admin_id})).status_code == 404
        assert (await client.post("/reports", headers=setup["admin_h"],
                                  json={"kind": "avatar", "user_id": setup["member"].id})).status_code == 400
        assert (await client.post("/reports", json={"kind": "pool_image", "pool_id": pool_id})).status_code in (401, 403)
        assert await _reports(db_session) == []


class TestReview:
    @pytest.mark.asyncio
    async def test_review_needs_the_cron_secret(self, client, setup):
        assert (await client.get("/admin/reports", headers=setup["admin_h"])).status_code == 401
        assert (await client.post("/admin/reports/1/remove", headers=setup["admin_h"])).status_code == 401

    @pytest.mark.asyncio
    async def test_remove_takes_the_pool_picture_down_and_closes_its_reports(self, client, setup, db_session):
        pool_id = setup["pool"].id
        await client.post("/reports", headers=setup["member_h"], json={"kind": "pool_image", "pool_id": pool_id})
        [open_] = (await client.get("/admin/reports", headers=CRON)).json()
        assert open_["image_url"].startswith(f"/pools/{pool_id}/image/")

        res = await client.post(f"/admin/reports/{open_['id']}/remove", headers=CRON)
        assert res.json() == {"removed": True, "reports_closed": 1}
        assert (await client.get(f"/pools/{pool_id}", headers=setup["member_h"])).json()["image_url"] is None
        assert (await db_session.execute(select(PoolImage))).scalars().all() == []
        assert (await client.get("/admin/reports", headers=CRON)).json() == []
        assert (await client.post(f"/admin/reports/{open_['id']}/remove", headers=CRON)).status_code == 404

    @pytest.mark.asyncio
    async def test_remove_takes_a_profile_photo_down(self, client, setup, db_session):
        await client.post("/reports", headers=setup["member_h"], json={"kind": "avatar", "user_id": setup["admin"].id})
        [open_] = (await client.get("/admin/reports", headers=CRON)).json()
        await client.post(f"/admin/reports/{open_['id']}/remove", headers=CRON)
        me = (await client.get(f"/users/{setup['admin'].id}", headers=setup["admin_h"])).json()
        assert me["avatar_url"] is None
        assert (await db_session.execute(select(UserAvatar))).scalars().all() == []

    @pytest.mark.asyncio
    async def test_dismiss_keeps_the_picture(self, client, setup, db_session):
        pool_id = setup["pool"].id
        await client.post("/reports", headers=setup["member_h"], json={"kind": "pool_image", "pool_id": pool_id})
        [open_] = (await client.get("/admin/reports", headers=CRON)).json()
        res = await client.post(f"/admin/reports/{open_['id']}/dismiss", headers=CRON)
        assert res.json() == {"removed": False, "reports_closed": 1}
        assert (await client.get(f"/pools/{pool_id}", headers=setup["member_h"])).json()["image_url"] is not None
        [r] = await _reports(db_session)
        assert r.resolution == "kept"


class TestCleanup:
    @pytest.mark.asyncio
    async def test_deleting_the_pool_deletes_its_reports(self, client, setup, db_session):
        await client.post("/reports", headers=setup["member_h"], json={"kind": "pool_image", "pool_id": setup["pool"].id})
        assert (await client.delete(f"/pools/{setup['pool'].id}", headers=setup["admin_h"])).status_code == 200
        assert await _reports(db_session) == []

    @pytest.mark.asyncio
    async def test_leaving_the_pool_deletes_your_reports_about_it(self, client, setup, db_session):
        await client.post("/reports", headers=setup["member_h"], json={"kind": "pool_image", "pool_id": setup["pool"].id})
        assert (await client.delete(f"/pools/{setup['pool'].id}/leave", headers=setup["member_h"])).status_code == 200
        assert await _reports(db_session) == []

    @pytest.mark.asyncio
    async def test_deleting_an_account_deletes_reports_by_and_about_it(self, client, setup, db_session):
        await client.post("/reports", headers=setup["member_h"], json={"kind": "avatar", "user_id": setup["admin"].id})
        assert (await client.delete("/users/me", headers=setup["member_h"])).status_code == 200
        assert await _reports(db_session) == []

        member2, h2 = await _user(db_session, "member2")
        db_session.add(PoolUserStats(pool_id=setup["pool"].id, user_id=member2.id, total_points=0, lives_left=3))
        await db_session.commit()
        await client.post("/reports", headers=h2, json={"kind": "avatar", "user_id": setup["admin"].id})
        assert len(await _reports(db_session)) == 1
        assert (await client.delete("/users/me", headers=setup["admin_h"])).status_code == 200
        assert await _reports(db_session) == []


class TestNotify:
    @pytest.mark.asyncio
    async def test_a_failed_push_never_fails_the_report(self, client, setup, db_session, monkeypatch):
        from app.models.notification import PushToken
        from app.routers import report_router

        db_session.add(PushToken(user_id=setup["admin"].id, token="ExponentPushToken[test]"))
        await db_session.commit()
        monkeypatch.setenv("REPORTS_NOTIFY_USER_ID", str(setup["admin"].id))
        sent = []

        async def failing_push(token, title, body, data=None):
            sent.append((token, title, body))
            raise RuntimeError("Expo is down")

        monkeypatch.setattr(report_router, "send_push_notification", failing_push)
        try:
            res = await client.post("/reports", headers=setup["member_h"],
                                    json={"kind": "pool_image", "pool_id": setup["pool"].id})
        except RuntimeError:
            res = None  # the test client re-raises background-task errors
        assert len(await _reports(db_session)) == 1
        assert sent and sent[0][1] == "New report"
        if res is not None:
            assert res.status_code == 201


class TestCronSecret:
    @pytest.mark.asyncio
    async def test_no_header_is_refused(self, client, setup):
        assert (await client.get("/admin/reports")).status_code == 401
        assert (await client.get("/admin/reports", headers={"x-cron-secret": "wrong"})).status_code == 401

    @pytest.mark.asyncio
    async def test_an_unset_secret_refuses_everything(self, client, setup, monkeypatch):
        from app.dependencies import security
        monkeypatch.setattr(security, "CRON_SECRET", None)
        assert (await client.get("/admin/reports")).status_code == 401
        assert (await client.get("/admin/reports", headers={"x-cron-secret": ""})).status_code == 401
