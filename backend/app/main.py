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

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # You can restrict this later if you want
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)