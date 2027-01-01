import pytest


@pytest.mark.asyncio
async def test_version_reports_deployed_commit(client, monkeypatch):
    monkeypatch.setenv("RAILWAY_GIT_COMMIT_SHA", "abc1234")
    res = await client.get("/version")
    assert res.status_code == 200
    assert res.json() == {"commit": "abc1234"}


@pytest.mark.asyncio
async def test_version_without_railway_is_null(client, monkeypatch):
    monkeypatch.delenv("RAILWAY_GIT_COMMIT_SHA", raising=False)
    res = await client.get("/version")
    assert res.json() == {"commit": None}


# The app's "Update available" prompt (Michael, 2026-12-22).
APP_VARS = ["APP_IOS_LATEST", "APP_IOS_MINIMUM", "APP_ANDROID_LATEST", "APP_ANDROID_MINIMUM"]


@pytest.mark.asyncio
async def test_app_version_reports_latest_and_minimum_per_platform(client, monkeypatch):
    monkeypatch.setenv("APP_IOS_LATEST", "1.3.0")
    monkeypatch.setenv("APP_IOS_MINIMUM", "1.2.0")
    monkeypatch.setenv("APP_ANDROID_LATEST", "1.3.0")
    monkeypatch.delenv("APP_ANDROID_MINIMUM", raising=False)
    res = await client.get("/app-version")  # no sign-in needed
    assert res.status_code == 200
    body = res.json()
    assert body["ios"] == {
        "latest": "1.3.0",
        "minimum": "1.2.0",
        "store_url": "https://apps.apple.com/app/id6757318859",
    }
    assert body["android"]["latest"] == "1.3.0"
    assert body["android"]["minimum"] is None
    assert "com.njokum.survivorpoolmobile" in body["android"]["store_url"]


@pytest.mark.asyncio
async def test_app_version_unset_means_no_prompt(client, monkeypatch):
    for var in APP_VARS:
        monkeypatch.delenv(var, raising=False)
    body = (await client.get("/app-version")).json()
    assert body["ios"]["latest"] is None and body["ios"]["minimum"] is None
    assert body["android"]["latest"] is None and body["android"]["minimum"] is None


@pytest.mark.asyncio
async def test_app_version_ignores_a_minimum_that_would_lock_everyone_out(client, monkeypatch):
    # A minimum above what the store has (e.g. set while 1.4.0 is still in
    # review), or one that isn't a version, would block every user.
    monkeypatch.setenv("APP_IOS_LATEST", "1.3.0")
    monkeypatch.setenv("APP_IOS_MINIMUM", "1.4.0")
    monkeypatch.setenv("APP_ANDROID_LATEST", "1.3.0")
    monkeypatch.setenv("APP_ANDROID_MINIMUM", "soon")
    body = (await client.get("/app-version")).json()
    assert body["ios"]["minimum"] is None
    assert body["android"]["minimum"] is None
    monkeypatch.setenv("APP_IOS_MINIMUM", "1.3.0")
    assert (await client.get("/app-version")).json()["ios"]["minimum"] == "1.3.0"
