"""Pool pictures (Michael, 2027-01-01): the admin sets or removes a picture
that the app shows instead of the format icon. Stored and served like
profile photos; only the admin can change it; cleaned up with the pool."""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import base64
import uuid
from datetime import datetime, timezone
import pytest
import pytest_asyncio
from sqlalchemy import select
from app.models.pool import Pool, PoolImage, PoolUserStats
from app.models.user import User
from app.utils.auth import create_access_token, hash_password
from app.utils.avatars import avatar_token, pool_image_token_matches, pool_image_url

JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 64 + b"\xff\xd9"
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64


def _b64(data):
    return base64.b64encode(data).decode()


@pytest_asyncio.fixture
async def pool(db_session, test_user, test_competition):
    pool = Pool(
        session_code=uuid.uuid4().hex[:6].upper(), name="Picture Pool", competition_id=test_competition.id,
        start_gameweek=1, max_picks_per_team=2, total_lives=3, created_by=test_user.id,
    )
    db_session.add(pool)
    await db_session.commit()
    db_session.add(PoolUserStats(pool_id=pool.id, user_id=test_user.id, total_points=0, lives_left=3))
    await db_session.commit()
    return pool


@pytest_asyncio.fixture
async def member_headers(db_session, pool):
    user = User(userName="member", email="member@example.com", password=hash_password("pw123456"),
                firstName="M", lastName="B")
    db_session.add(user)
    await db_session.commit()
    db_session.add(PoolUserStats(pool_id=pool.id, user_id=user.id, total_points=0, lives_left=3))
    await db_session.commit()
    return {"Authorization": f"Bearer {create_access_token(user.id)}"}


async def _upload(client, headers, pool_id, data):
    return await client.put(f"/pools/{pool_id}/image", headers=headers, json={"image": _b64(data)})


class TestUpload:
    @pytest.mark.asyncio
    async def test_admin_sets_a_picture_members_see_on_the_pool(self, client, pool, auth_headers, member_headers):
        res = await _upload(client, auth_headers, pool.id, JPEG)
        assert res.status_code == 200
        url = res.json()["image_url"]
        assert url.startswith(f"/pools/{pool.id}/image/")

        img = await client.get(url)  # no auth header needed
        assert img.status_code == 200
        assert img.content == JPEG
        assert img.headers["content-type"] == "image/jpeg"
        assert "immutable" in img.headers["cache-control"]

        seen = await client.get(f"/pools/{pool.id}", headers=member_headers)
        assert seen.json()["image_url"] == url

    @pytest.mark.asyncio
    async def test_no_picture_means_null_url(self, client, pool, auth_headers):
        res = await client.get(f"/pools/{pool.id}", headers=auth_headers)
        assert res.json()["image_url"] is None

    @pytest.mark.asyncio
    async def test_only_the_admin_can_change_or_remove_it(self, client, pool, auth_headers, member_headers, db_session):
        assert (await _upload(client, member_headers, pool.id, JPEG)).status_code == 403
        url = (await _upload(client, auth_headers, pool.id, JPEG)).json()["image_url"]
        assert (await client.delete(f"/pools/{pool.id}/image", headers=member_headers)).status_code == 403
        assert (await client.get(url)).status_code == 200  # still there

    @pytest.mark.asyncio
    async def test_unknown_pool_is_404_and_sign_in_is_required(self, client, pool, auth_headers):
        assert (await _upload(client, auth_headers, pool.id + 999, JPEG)).status_code == 404
        res = await client.put(f"/pools/{pool.id}/image", json={"image": _b64(JPEG)})
        assert res.status_code in (401, 403)

    @pytest.mark.asyncio
    async def test_rejects_non_images_and_oversized_files(self, client, pool, auth_headers):
        assert (await _upload(client, auth_headers, pool.id, b"GIF89a....")).status_code == 400
        bad = await client.put(f"/pools/{pool.id}/image", headers=auth_headers, json={"image": "not base64!!"})
        assert bad.status_code == 400
        big = b"\xff\xd8\xff" + b"\x00" * (512 * 1024)
        assert (await _upload(client, auth_headers, pool.id, big)).status_code == 413
        res = await client.get(f"/pools/{pool.id}", headers=auth_headers)
        assert res.json()["image_url"] is None


class TestSignedUrl:
    @pytest.mark.asyncio
    async def test_a_new_picture_gets_a_new_url_and_the_old_one_stops_working(self, client, pool, auth_headers):
        first = (await _upload(client, auth_headers, pool.id, JPEG)).json()["image_url"]
        second = (await _upload(client, auth_headers, pool.id, PNG)).json()["image_url"]
        assert first != second
        assert (await client.get(first)).status_code == 404
        img = await client.get(second)
        assert img.content == PNG and img.headers["content-type"] == "image/png"

    @pytest.mark.asyncio
    async def test_guessed_or_borrowed_tokens_are_404(self, client, pool, auth_headers):
        url = (await _upload(client, auth_headers, pool.id, JPEG)).json()["image_url"]
        token = url.rsplit("/", 1)[-1]
        assert (await client.get(f"/pools/{pool.id}/image/123-deadbeef")).status_code == 404
        assert (await client.get(f"/pools/{pool.id + 1}/image/{token}")).status_code == 404
        assert (await client.get(f"/pools/{pool.id}/image/%C3%A9")).status_code == 404

    def test_a_profile_photo_token_never_opens_a_pool_picture(self):
        # Same id and time, different label.
        when = datetime(2027, 1, 1, tzinfo=timezone.utc)
        assert pool_image_token_matches(7, when, pool_image_url(7, when).rsplit("/", 1)[-1])
        assert not pool_image_token_matches(7, when, avatar_token(7, when))


class TestRemove:
    @pytest.mark.asyncio
    async def test_remove_clears_url_and_image(self, client, pool, auth_headers, db_session):
        url = (await _upload(client, auth_headers, pool.id, JPEG)).json()["image_url"]
        res = await client.delete(f"/pools/{pool.id}/image", headers=auth_headers)
        assert res.status_code == 200
        assert res.json()["image_url"] is None
        assert (await client.get(url)).status_code == 404
        assert (await client.get(f"/pools/{pool.id}", headers=auth_headers)).json()["image_url"] is None
        assert (await db_session.execute(select(PoolImage))).scalars().all() == []


class TestInvitePreview:
    @pytest.mark.asyncio
    async def test_the_join_preview_shows_the_picture(self, client, pool, auth_headers):
        assert (await client.get(f"/invites/{pool.session_code}")).json()["image_url"] is None
        url = (await _upload(client, auth_headers, pool.id, JPEG)).json()["image_url"]
        assert (await client.get(f"/invites/{pool.session_code}")).json()["image_url"] == url


class TestCleanup:
    @pytest.mark.asyncio
    async def test_deleting_the_pool_deletes_the_picture(self, client, pool, auth_headers, db_session):
        await _upload(client, auth_headers, pool.id, JPEG)
        assert (await client.delete(f"/pools/{pool.id}", headers=auth_headers)).status_code == 200
        assert (await db_session.execute(select(PoolImage))).scalars().all() == []

    @pytest.mark.asyncio
    async def test_deleting_the_admins_account_deletes_the_picture(self, client, pool, auth_headers, db_session):
        await _upload(client, auth_headers, pool.id, JPEG)
        assert (await client.delete("/users/me", headers=auth_headers)).status_code == 200
        assert (await db_session.execute(select(PoolImage))).scalars().all() == []
