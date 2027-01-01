"""Invite links and QR codes (Michael, 2026-12-18): the public pool preview,
the landing page someone sees without the app, and the files that let iOS
and Android open /join/<code> links in the app."""
import os
os.environ["SECRET_KEY"] = "test-secret-key-do-not-use-in-production"
os.environ["CRON_SECRET"] = "test-cron-secret"

import pytest
import pytest_asyncio
from app.models.pool import Pool, PoolUserStats


@pytest_asyncio.fixture
async def pub_pool(db_session, test_user, test_competition):
    pool = Pool(
        session_code="9EC60A",
        name="The Crown <Sunday> League",
        competition_id=test_competition.id,
        start_gameweek=1,
        has_lives=False,
        created_by=test_user.id,
    )
    db_session.add(pool)
    await db_session.commit()
    await db_session.refresh(pool)
    db_session.add(PoolUserStats(pool_id=pool.id, user_id=test_user.id, lives_left=3))
    await db_session.commit()
    return pool


class TestPreview:
    @pytest.mark.asyncio
    async def test_shows_the_pool_without_logging_in(self, client, pub_pool):
        res = await client.get("/invites/9EC60A")
        assert res.status_code == 200
        assert res.json() == {
            "pool_id": pub_pool.id,
            "code": "9EC60A",
            "name": "The Crown <Sunday> League",
            "format": "points",
            "competition": "Premier League",
            "players": 1,
            "image_url": None,
        }

    @pytest.mark.asyncio
    async def test_code_is_not_case_sensitive(self, client, pub_pool):
        res = await client.get("/invites/9ec60a")
        assert res.status_code == 200
        assert res.json()["code"] == "9EC60A"

    @pytest.mark.asyncio
    async def test_unknown_malformed_and_closed_pools_are_not_found(self, client, db_session, pub_pool):
        assert (await client.get("/invites/ABCDEF")).status_code == 404
        assert (await client.get("/invites/9EC60A%20OR%201")).status_code == 404
        pub_pool.is_active = False
        await db_session.commit()
        assert (await client.get("/invites/9EC60A")).status_code == 404


class TestJoinPage:
    @pytest.mark.asyncio
    async def test_page_names_the_pool_and_links_both_stores(self, client, pub_pool, monkeypatch):
        monkeypatch.setenv("PLAY_STORE_LIVE", "1")
        res = await client.get("/join/9EC60A")
        assert res.status_code == 200
        assert res.headers["content-type"].startswith("text/html")
        page = res.text
        # Pool name is escaped, never injected as HTML.
        assert "Join The Crown &lt;Sunday&gt; League" in page
        assert "<Sunday>" not in page
        assert "Points · Premier League · 1 player" in page
        assert "https://apps.apple.com/app/id6757318859" in page
        # Android carries the code through the install.
        assert "id=com.njokum.survivorpoolmobile&amp;referrer=invite%3D9EC60A" in page
        # Pool names stay out of search results.
        assert '<meta name="robots" content="noindex">' in page

    @pytest.mark.asyncio
    async def test_no_google_play_button_until_the_app_is_on_play(self, client, pub_pool, monkeypatch):
        # Android is internal testing only, so a Play link would lead nowhere
        # (Michael, 2026-12-20).
        monkeypatch.delenv("PLAY_STORE_LIVE", raising=False)
        page = (await client.get("/join/9EC60A")).text
        assert "Google Play" not in page
        assert "play.google.com" not in page
        assert "https://apps.apple.com/app/id6757318859" in page

    @pytest.mark.asyncio
    async def test_bad_code_still_offers_the_app(self, client, pub_pool):
        res = await client.get("/join/ZZZZZZ")
        assert res.status_code == 404
        assert "isn't valid any more" in res.text
        assert "https://apps.apple.com/app/id6757318859" in res.text
        assert "referrer=" not in res.text


class TestAppLinkFiles:
    @pytest.mark.asyncio
    async def test_apple_file_claims_join_links_for_the_app(self, client):
        res = await client.get("/.well-known/apple-app-site-association")
        assert res.status_code == 200
        assert res.headers["content-type"] == "application/json"
        detail = res.json()["applinks"]["details"][0]
        assert detail["appIDs"] == ["923W8ZK3JX.com.njokum.survivorpoolmobile"]
        assert detail["components"][0]["/"] == "/join/*"

    @pytest.mark.asyncio
    async def test_android_file_lists_the_signing_fingerprints(self, client, monkeypatch):
        monkeypatch.setenv("ANDROID_CERT_SHA256", "aa:bb:cc, DD:EE:FF")
        res = await client.get("/.well-known/assetlinks.json")
        assert res.status_code == 200
        target = res.json()[0]["target"]
        assert target["package_name"] == "com.njokum.survivorpoolmobile"
        assert target["sha256_cert_fingerprints"] == ["AA:BB:CC", "DD:EE:FF"]

    @pytest.mark.asyncio
    async def test_android_file_is_empty_until_fingerprints_are_set(self, client, monkeypatch):
        monkeypatch.delenv("ANDROID_CERT_SHA256", raising=False)
        res = await client.get("/.well-known/assetlinks.json")
        assert res.json() == []
