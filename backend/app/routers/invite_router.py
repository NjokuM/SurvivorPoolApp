"""Invite links and QR codes (Michael, 2026-12-18: a pub puts up a QR code,
people scan it, get the app if they need it, and join the pool).

The QR code holds https://<this host>/join/<CODE>.
- With the app installed, iOS (Universal Links) and Android (App Links) open
  the link straight in the app, which asks "Join <pool>?".
- Without it, the link opens the landing page here: the pool's name and the
  store buttons. Android carries the code through the Play Store install
  (install referrer); on iOS the App Store button copies the link first and
  the app offers to paste it on its first launch.

The two /.well-known files prove to Apple and Google that this host belongs
to the app. These routes must keep working on this host for as long as
printed QR codes point at it, even after a move to a custom domain.
"""
import html
import os
import re
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import HTMLResponse, JSONResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.competiton_data import Competition
from app.models.pool import Pool, PoolUserStats
from app.utils.rate_limit import client_ip, invite_misses

router = APIRouter(tags=["Invites"])

BUNDLE_ID = "com.njokum.survivorpoolmobile"
ANDROID_PACKAGE = "com.njokum.survivorpoolmobile"
APP_STORE_ID = "6757318859"
CODE_RE = re.compile(r"^[0-9A-Za-z]{4,12}$")


def apple_team_id() -> str:
    return os.getenv("APPLE_TEAM_ID", "923W8ZK3JX")


def android_cert_fingerprints() -> list[str]:
    """SHA-256 fingerprints of the app's Android signing certificates
    (Play Console > App integrity > App signing), comma-separated."""
    raw = os.getenv("ANDROID_CERT_SHA256", "")
    return [f.strip().upper() for f in raw.split(",") if f.strip()]


def app_store_url() -> str:
    return f"https://apps.apple.com/app/id{APP_STORE_ID}"


def play_store_live() -> bool:
    """Whether the app is on Google Play for everyone. Until it is, the
    invite page only offers the App Store - a Play link would lead nowhere
    (Michael, 2026-12-20). Set PLAY_STORE_LIVE=1 once it's public."""
    return os.getenv("PLAY_STORE_LIVE", "").strip().lower() in ("1", "true", "yes")


def play_store_url(code: str | None) -> str:
    url = f"https://play.google.com/store/apps/details?id={ANDROID_PACKAGE}"
    if code:
        # Read back by the app on first launch (install referrer).
        url += "&referrer=" + quote(f"invite={code}", safe="")
    return url


async def find_invite(db: AsyncSession, code: str) -> dict | None:
    """The public preview of a pool: name, format, competition, player count.
    Nothing about who is in it."""
    if not CODE_RE.match(code or ""):
        return None
    code = code.upper()
    pool = (
        await db.execute(select(Pool).where(Pool.session_code == code, Pool.is_active.is_(True)))
    ).scalar_one_or_none()
    if not pool:
        return None
    players = (
        await db.execute(select(func.count()).select_from(PoolUserStats).where(PoolUserStats.pool_id == pool.id))
    ).scalar_one()
    competition = None
    if pool.competition_id:
        competition = (
            await db.execute(select(Competition.name).where(Competition.id == pool.competition_id))
        ).scalar_one_or_none()
    return {
        # Anyone holding the code can join, so the id reveals nothing new;
        # the app uses it to open the pool for someone already in it.
        "pool_id": pool.id,
        "code": code,
        "name": pool.name,
        "format": "survivor" if pool.has_lives else "points",
        "competition": competition,
        "players": players,
        # The pool's picture (signed URL), or null for the format icon.
        "image_url": pool.image_url,
    }


@router.get("/invites/{code}")
async def get_invite(code: str, request: Request, db: AsyncSession = Depends(get_db)):
    """Pool preview for the app's "Join <pool>?" screen. No login needed:
    the person may not have an account yet. Wrong codes count towards the
    per-IP limit, so codes can't be guessed."""
    ip = client_ip(request)
    invite_misses.attempt(ip)
    try:
        invite = await find_invite(db, code)
    except Exception:
        invite_misses.forgive_one(ip)  # a server error isn't a wrong code
        raise
    if not invite:
        raise HTTPException(status_code=404, detail="This invite isn't valid any more")
    invite_misses.forgive_one(ip)
    return invite


@router.get("/.well-known/apple-app-site-association", include_in_schema=False)
async def apple_app_site_association():
    app_id = f"{apple_team_id()}.{BUNDLE_ID}"
    return JSONResponse(
        {
            "applinks": {
                "apps": [],
                "details": [
                    {
                        "appIDs": [app_id],
                        "components": [{"/": "/join/*", "comment": "Pool invites"}],
                        # Older iOS versions read appID/paths.
                        "appID": app_id,
                        "paths": ["/join/*"],
                    }
                ],
            }
        }
    )


@router.get("/.well-known/assetlinks.json", include_in_schema=False)
async def asset_links():
    fingerprints = android_cert_fingerprints()
    if not fingerprints:
        return JSONResponse([])
    return JSONResponse(
        [
            {
                "relation": ["delegate_permission/common.handle_all_urls"],
                "target": {
                    "namespace": "android_app",
                    "package_name": ANDROID_PACKAGE,
                    "sha256_cert_fingerprints": fingerprints,
                },
            }
        ]
    )


@router.get("/join/{code}", response_class=HTMLResponse, include_in_schema=False)
async def join_page(code: str, request: Request, db: AsyncSession = Depends(get_db)):
    """What someone sees after scanning a pool's QR code without the app."""
    ip = client_ip(request)
    wait = invite_misses.retry_after(ip)
    if wait:
        return HTMLResponse(
            render_join_page(None, limited=True), status_code=429, headers={"Retry-After": str(wait)}
        )
    invite_misses.record_failure(ip)
    try:
        invite = await find_invite(db, code)
    except Exception:
        invite_misses.forgive_one(ip)  # a server error isn't a wrong code
        raise
    if invite:
        invite_misses.forgive_one(ip)
    return HTMLResponse(render_join_page(invite), status_code=200 if invite else 404)


def _players(n: int) -> str:
    return f"{n} player" if n == 1 else f"{n} players"


def render_join_page(invite: dict | None, limited: bool = False) -> str:
    if invite:
        code = invite["code"]
        fmt = "Survivor" if invite["format"] == "survivor" else "Points"
        meta = " · ".join(filter(None, [fmt, invite["competition"], _players(invite["players"])]))
        heading = f"Join {html.escape(invite['name'])}"
        body = (
            f'<p class="meta">{html.escape(meta)}</p>'
            "<p>Get Survivor Pool, then open it. It will offer to join this pool for you.</p>"
            f'<p class="code-label">Invite code</p><p class="code">{html.escape(code)}</p>'
            "<p class=\"small\">If it doesn't, choose New pool, then Join a pool, and enter this code.</p>"
        )
    elif limited:
        code = None
        heading = "Too many tries"
        body = "<p>Wait a few minutes and try again. You can still get the app.</p>"
    else:
        code = None
        heading = "This invite isn't valid any more"
        body = "<p>Ask whoever runs the pool for a new code. You can still get the app.</p>"

    # On iOS nothing survives the App Store install, so the App Store button
    # copies this page's link first; the app looks for it on first launch.
    copy_js = "true" if code else "false"
    play_button = (
        f'<a class="btn" id="android" href="{html.escape(play_store_url(code))}">Get it on Google Play</a>'
        if play_store_live()
        else ""
    )
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>{heading} - Survivor Pool</title>
<style>
  :root {{ --bg:#F6F8F7; --card:#FFFFFF; --text:#111A15; --muted:#53605A; --brand:#0F5236; --line:#E1E6E3; }}
  @media (prefers-color-scheme: dark) {{ :root {{ --bg:#0C110E; --card:#141B17; --text:#F2F5F3; --muted:#B3BDB7; --brand:#7FD9A8; --line:#26302A; }} }}
  * {{ box-sizing:border-box }}
  body {{ margin:0; background:var(--bg); color:var(--text); font:16px/1.5 -apple-system, "Segoe UI", Roboto, sans-serif; }}
  main {{ max-width:420px; margin:0 auto; padding:48px 20px; }}
  .card {{ background:var(--card); border:1px solid var(--line); border-radius:16px; padding:24px; }}
  h1 {{ font-size:24px; line-height:1.25; margin:0 0 4px; }}
  .meta {{ color:var(--muted); margin:0 0 16px; }}
  .code-label {{ color:var(--muted); font-size:13px; font-weight:600; margin:20px 0 0; }}
  .code {{ font:600 28px/1.2 ui-monospace, Menlo, monospace; letter-spacing:4px; margin:4px 0 0; }}
  .small {{ color:var(--muted); font-size:14px; }}
  .buttons {{ display:flex; flex-direction:column; gap:12px; margin-top:24px; }}
  .btn {{ display:block; text-align:center; text-decoration:none; font-weight:600; padding:14px; border-radius:12px; border:1px solid var(--line); color:var(--text); }}
  .btn.primary {{ background:var(--brand); border-color:var(--brand); color:var(--bg); }}
</style>
</head>
<body>
<main>
  <div class="card">
    <h1>{heading}</h1>
    {body}
    <div class="buttons">
      <a class="btn" id="ios" href="{html.escape(app_store_url())}">Download on the App Store</a>
      {play_button}
    </div>
  </div>
</main>
<script>
  var isAndroid = /Android/i.test(navigator.userAgent);
  var first = (isAndroid && document.getElementById('android')) || document.getElementById('ios');
  first.classList.add('primary');
  first.parentNode.insertBefore(first, first.parentNode.firstChild);
  if ({copy_js}) {{
    document.getElementById('ios').addEventListener('click', function (e) {{
      var href = this.href;
      if (!navigator.clipboard) return;
      e.preventDefault();
      var gone = false;
      var go = function () {{ if (!gone) {{ gone = true; location.href = href; }} }};
      setTimeout(go, 800);
      navigator.clipboard.writeText(location.href.split('?')[0]).then(go, go);
    }});
  }}
</script>
</body>
</html>"""
