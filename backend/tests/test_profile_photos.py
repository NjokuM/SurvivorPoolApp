"""Profile photos (Michael, 2026-12-17): upload, replace, remove, the signed
URL on the user and on leaderboard rows, and cleanup on account deletion."""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import base64
import uuid
import pytest
from sqlalchemy import select
from app.models.pool import Pool, PoolUserStats
from app.models.user import UserAvatar

JPEG = b"\xff\xd8\xff\xe0" + b"\x00" * 64 + b"\xff\xd9"
PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64


def _b64(data):
    return base64.b64encode(data).decode()


async def _upload(client, headers, data):
    return await client.put("/users/me/avatar", headers=headers, json={"image": _b64(data)})


class TestUpload:
    @pytest.mark.asyncio
    async def test_upload_sets_a_signed_url_that_serves_the_image(self, client, test_user, auth_headers):
        res = await _upload(client, auth_headers, JPEG)
        assert res.status_code == 200
        url = res.json()["avatar_url"]
        assert url.startswith(f"/users/{test_user.id}/avatar/")

        img = await client.get(url)  # no auth header needed
        assert img.status_code == 200
        assert img.content == JPEG
        assert img.headers["content-type"] == "image/jpeg"
        assert "immutable" in img.headers["cache-control"]

        me = await client.get(f"/users/{test_user.id}", headers=auth_headers)
        assert me.json()["avatar_url"] == url

    @pytest.mark.asyncio
    async def test_a_data_uri_is_accepted(self, client, test_user, auth_headers):
        res = await client.put("/users/me/avatar", headers=auth_headers, json={"image": "data:image/png;base64," + _b64(PNG)})
        assert res.status_code == 200
        img = await client.get(res.json()["avatar_url"])
        assert img.headers["content-type"] == "image/png"

    @pytest.mark.asyncio
    async def test_no_photo_means_null_url(self, client, test_user, auth_headers):
        me = await client.get(f"/users/{test_user.id}", headers=auth_headers)
        assert me.json()["avatar_url"] is None

    @pytest.mark.asyncio
    async def test_rejects_non_images_and_oversized_files(self, client, test_user, auth_headers):
        assert (await _upload(client, auth_headers, b"GIF89a....")).status_code == 400
        assert (await client.put("/users/me/avatar", headers=auth_headers, json={"image": "not base64!!"})).status_code == 400
        big = b"\xff\xd8\xff" + b"\x00" * (512 * 1024)
        assert (await _upload(client, auth_headers, big)).status_code == 413

    @pytest.mark.asyncio
    async def test_requires_auth(self, client):
        res = await client.put("/users/me/avatar", json={"image": _b64(JPEG)})
        assert res.status_code in (401, 403)


class TestSignedUrl:
    @pytest.mark.asyncio
    async def test_a_guessed_or_old_url_is_404(self, client, test_user, auth_headers, db_session):
        first = (await _upload(client, auth_headers, JPEG)).json()["avatar_url"]
        assert (await client.get(f"/users/{test_user.id}/avatar/123-deadbeef")).status_code == 404
        # Another user's id with this user's token
        token = first.rsplit("/", 1)[-1]
        assert (await client.get(f"/users/{test_user.id + 1}/avatar/{token}")).status_code == 404
        # Non-ASCII token: a 404, not a 500
        assert (await client.get(f"/users/{test_user.id}/avatar/%C3%A9")).status_code == 404

    @pytest.mark.asyncio
    async def test_a_new_photo_gets_a_new_url(self, client, test_user, auth_headers):
        first = (await _upload(client, auth_headers, JPEG)).json()["avatar_url"]
        second = (await _upload(client, auth_headers, PNG)).json()["avatar_url"]
        assert first != second
        assert (await client.get(first)).status_code == 404
        assert (await client.get(second)).content == PNG


class TestRemove:
    @pytest.mark.asyncio
    async def test_remove_clears_url_and_image(self, client, test_user, auth_headers, db_session):
        url = (await _upload(client, auth_headers, JPEG)).json()["avatar_url"]
        res = await client.delete("/users/me/avatar", headers=auth_headers)
        assert res.status_code == 200
        assert res.json()["avatar_url"] is None
        assert (await client.get(url)).status_code == 404
        rows = (await db_session.execute(select(UserAvatar))).scalars().all()
        assert rows == []


class TestLeaderboard:
    @pytest.mark.asyncio
    async def test_rows_carry_the_photo_url(self, client, test_user, auth_headers, db_session, test_competition):
        pool = Pool(
            session_code=uuid.uuid4().hex[:10].upper(), name="Photos", competition_id=test_competition.id,
            start_gameweek=1, max_picks_per_team=2, total_lives=3, created_by=test_user.id,
        )
        db_session.add(pool)
        await db_session.commit()
        db_session.add(PoolUserStats(pool_id=pool.id, user_id=test_user.id, total_points=0, lives_left=3))
        await db_session.commit()

        url = (await _upload(client, auth_headers, JPEG)).json()["avatar_url"]
        board = await client.get(f"/pools/{pool.id}/leaderboard", headers=auth_headers)
        assert board.status_code == 200
        assert board.json()[0]["avatar_url"] == url


class TestAccountDeletion:
    @pytest.mark.asyncio
    async def test_deleting_the_account_deletes_the_photo(self, client, test_user, auth_headers, db_session):
        await _upload(client, auth_headers, JPEG)
        res = await client.delete("/users/me", headers=auth_headers)
        assert res.status_code == 200
        rows = (await db_session.execute(select(UserAvatar))).scalars().all()
        assert rows == []
