# Operations

Running notes on how this app is deployed, what needs to happen every season,
and what to check when something looks wrong. Keep this current — it's the
first place to look before debugging from scratch.

_Last updated: 2026-09-04_

---

## Environments

| Env | URL | Purpose |
|---|---|---|
| local | `http://192.168.1.168:8001` (your machine's LAN IP) | Dev-client builds and local backend testing. Update the IP in `frontend/survivorpool-mobile/src/config/environment.js` if your machine's address changes. |
| int | `https://survivorpoolapp-int.up.railway.app` | Pre-prod testing. Currently configured with the 5 major leagues only (Premier League, La Liga, Ligue 1, Bundesliga, Serie A). |
| prod | `https://survivorpoolapp-production.up.railway.app` | Real users. Has 6 extra minor leagues int doesn't (Irish First Division/Premier Division/FAI Cup/Women's President's Cup, Primeira Liga, Eredivisie) — origin unclear, likely leftover test data. |

**Deployment:** both int and prod are Railway services, and **both
auto-deploy from `main` together** (confirmed 2026-09-04) — there's no way
to push to one without the other picking up the same change, so anything
risky needs to be fully ready (env vars set, external dependencies like
cron jobs updated) *before* pushing, not staged in afterward.  Migrations
run automatically as part of container startup (`backend/Dockerfile`'s
`/start.sh` runs `alembic upgrade head` before starting uvicorn) — **a
broken migration chain crashes the whole container**, not just the
affected feature. This already caused a real outage once (see Incident Log
below); always verify `alembic heads` shows a single clean head before
merging a migration.

**Backend env vars needed** (see `.env.example`): `DATABASE_URL`,
`SECRET_KEY`, `CRON_SECRET`, `RAPIDAPI_KEY`/`RAPIDAPI_HOST`, `BASE_URL`,
`GOOGLE_WEB_CLIENT_ID`, `APPLE_BUNDLE_ID`. Email (password reset codes):
`BREVO_API_KEY` or `RESEND_API_KEY`, plus `EMAIL_FROM` - Railway's Hobby
plan blocks outgoing SMTP, so email goes over the provider's HTTPS API
(`app/services/email.py`; SMTP_* still works locally). Without one,
`/forgot-password` returns 503. Live scores: `FOOTBALL_DATA_API_KEY`
(one key shared by int and prod). Android invite links:
`ANDROID_CERT_SHA256` = the Play **app signing** key's SHA-256 (set on int
and prod 2026-12-19; read from the Play API's generatedApks, or Play
Console > App integrity). Google's checker reports `"linked": true`. `PLAY_STORE_LIVE=1`
shows the Google Play button on the /join invite page; leave it unset until
the app is public on Play (Michael, 2026-12-20).

**App Store review account (prod):** user `AppReview`, sign-in
`michaelnjoku1200+appreview@gmail.com`, created 2026-12-20. The password
is in `.secrets/app-store-review-account.md` (git-ignored, on Michael's
Mac only). Put it under App Review Information for every App Store
submission. Keep it out of real pools.

**Local Postgres runs in Docker, not Homebrew.** The local dev database is
a Docker container named `my_postgres` (`docker start my_postgres` /
`docker ps` to check), bound to host port 5432 — matches `DATABASE_URL` in
the root `.env` (`postgresql+asyncpg://postgres:...@localhost:5432/SurvivorPool`).
**Do not** `brew services start postgresql@14` (or any other local Postgres)
to "fix" a connection-refused error without checking this first — a
long-idle Homebrew Postgres install exists on this machine from an
unrelated older setup (empty, no `SurvivorPool` db, data directory dated
Nov 2023) and will silently grab port 5432 out from under the Docker
container if started, blocking it from binding on next start. If local
dev suddenly can't reach the DB (common after the machine sleeps - the
container doesn't survive a sleep/wake cycle), the fix is `docker start
my_postgres`, not starting a different Postgres.

---

## Getting updates to players (Michael, 2026-12-22)

From the first build with `expo-updates` (1.3.0) on:

- **Code-only changes** (screens, copy, colours, logic) go out as an **EAS
  Update**, no build or review: from `frontend/survivorpool-mobile` on
  `main`, `npm run update:prod -- "what it does"`. Phones download it in the
  background and switch to it the next time the app is opened. Doesn't use
  an EAS build. Always use the script: it sets `APP_ENV=prod`, which
  `app.config.js` bakes into the update - publishing without it would point
  everyone at the wrong server.
- **Native changes** (new native library, permission, Expo SDK, icon,
  splash, `expo-updates` settings) need a store build **with a new
  `version` in app.json**. Updates only reach builds with the same
  `version` (`runtimeVersion` policy `appVersion`), so a native change
  without a version bump could send code to binaries that can't run it.
- **After a store release is approved**, set `APP_IOS_LATEST` /
  `APP_ANDROID_LATEST` in Railway (prod) to the new version: older apps then
  show "Update available" once. Set `APP_IOS_MINIMUM` /
  `APP_ANDROID_MINIMUM` only when old versions must stop working (a
  breaking backend change), and only once that version is live in the
  store: older apps get a full-screen "Update required". The server
  ignores a minimum above `LATEST` or one that isn't a version.
  Unset = no prompt. Served by `GET /app-version`.
- Build profiles map to update channels: `production` -> `production`,
  `preview` -> `preview`, `int` -> `int`.

## Season rollover checklist

**Automatic since 2026-12-16:** the weekly refresh
(`POST /external/football/scheduler/weekly-refresh`) checks every league
whose latest season has no upcoming fixtures and imports the next season
(league row, teams, fixtures) as soon as API-Football has its fixtures.
Until then the app shows the league as between seasons and the backend
refuses new pools on it. This only works if the weekly refresh is actually
scheduled; the manual steps below are the fallback.

Do this once a year, ahead of each new season (European domestic leagues
typically start mid-August):

1. **Confirm the new season's data exists in the API** before syncing —
   hit `GET /external/football/leagues?id=<external_id>&season=<year>`
   against one league first. API-Football labels a season by its *start*
   year (e.g. the 2026-27 season is `season=2026`).
2. **Sync each league**, in order (fixtures depends on teams already
   existing, teams sync depends on the league row already existing). As of
   2026-08-29 every `/external/football/*` route requires an
   `x-cron-secret: <CRON_SECRET>` header (previously unauthenticated):
   ```
   POST /external/football/leagues/sync?id=<external_id>&season=<year>
   POST /external/football/teams/sync?league=<external_id>&season=<year>
   POST /external/football/fixtures/sync?league=<external_id>&season=<year>
   ```
   (add `-H "x-cron-secret: <value>"` to each `curl` call). Run this against
   **int first**, verify, then **prod**. Check the response
   `skipped` counts — nonzero skips on fixtures usually means teams didn't
   fully sync (check for a 500 on the teams call).
3. **Verify**: team count and fixture count per league should match reality
   (20 teams / 380 fixtures for a 20-team league, 18/306 for 18-team, etc.),
   and fixture dates should span the new season's actual window.
4. Competitions are stored one row per `(external_id, season)` — the old
   season's row is untouched by this, so don't worry about clobbering last
   season's data.
5. **Known gap:** leagues that share clubs with another competition in the
   same sync batch (e.g. a league + its associated cup) can have those
   shared teams' `competition_id` end up pointing at whichever competition
   was synced *last*, since a team can only belong to one competition at a
   time in the current schema. Only matters for leagues with genuine
   crossover (seen on prod's minor Irish leagues/cup, not the 5 majors,
   which don't share clubs with each other). See bugfixes-and-features.md.

This whole flow was broken until 2026-08 — see the Incident Log for what was
wrong and fixed.

---

## Git / branch workflow

- Feature work happens on a branch (usually via a separate `git worktree`
  rather than switching the primary checkout, so unrelated work-in-progress
  never blocks a live investigation). Merge to `main` with `--no-ff` once
  tested.
- **Delete branches once merged and deployed** — both local and remote:
  ```
  git branch -d branch-name
  git push origin --delete branch-name
  ```
  (`-D` instead of `-d` if git doesn't recognize it as merged, e.g. after a
  squash-merge.)
- Before merging anything with a new Alembic migration, confirm
  `alembic heads` shows exactly one head from a clean checkout of the
  merge result — not just from the feature branch in isolation. A migration
  chained onto a revision that only exists locally (never committed) will
  crash every real deployment; this happened once already.
- No CI/CD pipeline exists yet (no `.github/workflows`). Tests are run
  manually before merging. See bugfixes-and-features.md for the planned
  pipeline (deprioritized, not urgent).

---

## Monitoring & health checks

- No dashboard exists yet — health is checked manually via `curl` against
  `/docs` (cheap, doesn't touch the DB) and `/competitions/leagues` (touches
  the DB, so a stronger signal that things actually work end-to-end).
- **How results get graded.** An external cron calls
  `POST /external/football/scheduler/smart-sync` (with `x-cron-secret`)
  every 30 min on prod and every 15 min on int - seen in the Railway logs,
  2026-12-26; there's no Railway cron service. Each call that finds a match
  due fetches that league's whole season from API-Football (1 request,
  keeps reschedules current) and processes every finished gameweek. On top
  of that, the live-scores loop asks for the same sync about 2 min after
  the live feed says a match has finished, retrying every 5 min (max 3)
  until API-Football says "FT" - so results land a few minutes after the
  whistle, not up to 30 (or, after a failed sync, 60+). `FULL_TIME_SYNC=off`
  turns that part off; it's off on int.
- **API-Football quota: 100 requests a day (RapidAPI free plan), shared by
  int and prod**, resetting around 17:00 UK time. To save it, smart-sync
  skips matches the live feed shows in play (updated in the last 5 min) -
  there's no result to fetch until full time. Matches the feed isn't
  showing (delayed kick-off, Irish leagues, feed down) sync every tick as
  before. Rough cost: a few requests per kick-off slot per league. The
  usage is in the `x-ratelimit-requests-remaining` header of any
  API-Football response (RapidAPI has no free status call).
- **Reviewing reported pictures** (App Store guideline 1.2, 2027-01-01).
  Members can report a pool picture or another player's photo. Each report
  logs `CONTENT REPORT <id>` in Railway and, if `REPORTS_NOTIFY_USER_ID` is
  set to a user id, pushes "New report" to that account. Review with the
  cron secret (same one as smart-sync):
  - `curl -s $API/admin/reports -H "x-cron-secret: $CRON_SECRET"` lists
    open reports, with `image_url` (open `$API$image_url` to see it).
  - `curl -s -X POST $API/admin/reports/<id>/remove -H "x-cron-secret: ..."`
    takes the picture down and closes every open report on it.
  - `.../dismiss` keeps the picture and closes them.
  Aim to deal with a report within a day; Apple expects reports to be
  acted on quickly.

---

## Incident log

Keep this short — just enough to not repeat a mistake.

- **2026-12-26 — results graded an hour late.** The 15:00 PL matches
  finished ~16:55; the 17:00 smart-sync timed out fetching the season from
  API-Football (httpx's 5s default; logged as a blank error) and picks were
  graded at 18:00. Fixed with a 30s timeout and a sync at full time from the
  live feed (see "How results get graded" above).
- **2026-12-19 — no live scores on prod.** Live scores (shipped 2026-12-16)
  asked football-data.org for `dateFrom=dateTo=<today>`; its `dateTo` is
  exclusive, so every request returned no matches. The app showed "Live"
  with no score, no pulse and no live table. Fixed in `5a7f9b8` (dateTo =
  the day after) mid-matchday, no build needed. The free plan sends no
  match minute. A worked-out minute (`4d42183`) was several minutes out,
  so it was dropped the same day: the server keeps `status` at 1H / HT /
  2H in play (API-Football's stale "HT" had shown all through the second
  half) and the app says "1st half" / "2nd half". Polling is every 30s.
  The free feed is delayed, and some of its servers return stale copies
  (even "TIMED" mid-match), so a goal can take several minutes to show.
  **Lesson:**
  check a new external feed against a real response, not only mocks.
- **2026-08-21 — int/prod crash loop.** A migration's `down_revision`
  pointed at a revision that only existed locally (never committed to git).
  `alembic upgrade head` threw `KeyError` while resolving the revision
  graph — before any SQL ran, so no data was affected — but since migrations
  run before the server starts, the container crash-looped through all of
  Railway's retries. Fixed by re-pointing the migration at the actual last
  committed revision. **Lesson:** always double check a new migration's
  `down_revision` resolves in a fresh clone, not just your local machine
  (which has every file you've ever created, committed or not).
- **2026-08-24 — `GET /competitions/leagues` returning empty on int.**
  Bumping a filter schema's default `season` value to the new year also
  silently changed what an unfiltered "list all leagues" call returned,
  since that endpoint reuses the same filter object. No data was lost — it
  was a query filter, not a delete. **Lesson:** a shared filter schema used
  by both a "sync to this season" endpoint and a "list everything" endpoint
  needs the season field to default to unfiltered (`None`), not a hardcoded
  year.
