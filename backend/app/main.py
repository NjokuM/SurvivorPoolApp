from app.routers import competition_router
from app.routers import auth_router
from app.routers import user_router
from app.routers import pool_router
from app.routers import pick_router
from app.routers import admin_routes
from app.routers import double_week_router
from app.routers import external_football_router
from app.routers import invite_router
from app.routers import report_router
import os
from fastapi import FastAPI
from starlette.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

app=FastAPI()
app.include_router(user_router.router)
app.include_router(auth_router.router)
app.include_router(competition_router.router)
app.include_router(pool_router.router)
app.include_router(pick_router.router)
app.include_router(admin_routes.router)
app.include_router(double_week_router.router)
app.include_router(external_football_router.router)
app.include_router(invite_router.router)
app.include_router(report_router.router)


@app.on_event("startup")
async def start_live_scores():
    """Live scores every minute while matches are on (services/live_scores.py).
    Off without FOOTBALL_DATA_API_KEY (tests, local) or with LIVE_SCORES=off."""
    import asyncio
    from app.services import live_scores

    if live_scores.api_key() and os.getenv("LIVE_SCORES", "on").lower() != "off":
        app.state.live_scores_task = asyncio.create_task(live_scores.run_forever())


@app.get("/version", tags=["Health"])
async def version():
    """Which commit is deployed - Railway sets RAILWAY_GIT_COMMIT_SHA on
    GitHub deploys. Lets a deploy check confirm the new code is live, not
    just that the old container is still answering."""
    return {"commit": os.getenv("RAILWAY_GIT_COMMIT_SHA")}


# The app's "Update available" prompt (Michael, 2026-12-22). Set per
# environment in Railway after each store release:
#   APP_IOS_LATEST / APP_ANDROID_LATEST    newest version in the store
#   APP_IOS_MINIMUM / APP_ANDROID_MINIMUM  older versions must update first
# Unset = no prompt. Code-only fixes go out as EAS Updates and don't change
# these.
APP_STORE_URL = "https://apps.apple.com/app/id6757318859"
PLAY_STORE_URL = "https://play.google.com/store/apps/details?id=com.njokum.survivorpoolmobile"


def _parse_version(value):
    value = (value or "").strip()
    if not value or not all(part.isdigit() for part in value.split(".")):
        return None
    return tuple(int(part) for part in value.split("."))


def _app_version(platform: str, store_url: str) -> dict:
    prefix = f"APP_{platform.upper()}_"
    latest = (os.getenv(prefix + "LATEST") or "").strip() or None
    minimum = (os.getenv(prefix + "MINIMUM") or "").strip() or None
    # A minimum that isn't a version, or is above the version in the store,
    # would lock everyone out with nothing to install - ignore it.
    lv, mv = _parse_version(latest), _parse_version(minimum)
    if minimum and (mv is None or lv is None or mv > lv):
        minimum = None
    return {"latest": latest, "minimum": minimum, "store_url": store_url}


@app.get("/app-version", tags=["Health"])
async def app_version():
    """Latest and minimum app versions per platform. Public: the app asks
    before signing in."""
    return {"ios": _app_version("ios", APP_STORE_URL), "android": _app_version("android", PLAY_STORE_URL)}

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # You can restrict this later if you want
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)