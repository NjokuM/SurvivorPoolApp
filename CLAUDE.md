# SurvivorPool

Survivor / points pool app for European football. iOS app in `frontend/survivorpool-mobile` (Expo / React Native), backend in `backend` (FastAPI, async SQLAlchemy, Alembic, Postgres). Environments, deploys and incidents are in `internal-docs/operations.md`; the backlog is `internal-docs/bugfixes-and-features.md`.

## Commands

- Backend tests: `backend/venv/bin/python -m pytest -q` (SQLite in memory, ~2 min)
- Migration heads: `cd backend && venv/bin/alembic heads` (must be exactly one)
- App files have no test runner yet - syntax-check changed files with `@babel/core` + `@babel/preset-react`.
- Code-only app fix to everyone (no build): `cd frontend/survivorpool-mobile && npm run update:prod -- "message"` from `main` (1.3.0+ builds; see `internal-docs/operations.md`, "Getting updates to players").

## Workflow

- `/ship` - test, review, commit, merge to main, confirm the deploy, delete the branch
- `/phone-build` - put the current branch on the iPhone for testing
- `/release` - publish a new version to the App Store
- `backend-change-reviewer` agent - run before merging backend changes
- `project-manager` agent - project health, risks and tech gaps
- `product-manager` agent - keeps the product record in `internal-docs/product/` (decisions, roadmap, backlog, redesign tracker); run it whenever Michael makes a decision or something ships
- `product-designer` agent - UI/copy audits, design system and voice guide (`internal-docs/design/`), design reviews of UI branches
- `frontend-engineer` agent - builds and restyles app screens to the design system

## Rules for this project

- **Small changes merge straight away; big ones wait for Michael.** A single requested change or light bug fix merges to `main` once tests pass. Work that spans several screens or needs a lot of new tests is pushed on its branch and waits for his review (Michael, 2026-12-18).
- **Keep the record current as you work.** Whenever a task changes a fact, rule, decision, design or workflow, update the file that records it in the same task - this file, the agent definitions in `.claude/agents/`, `internal-docs/` (design, product, operations) or memory - and delete or shorten guidance that has gone stale or is duplicated elsewhere. Small, accurate context beats long, outdated context (Michael, 2026-12-18).
- **Merging to `main` deploys int and prod together.** Migrations run on container start, so a broken migration takes the whole backend down. New non-null columns need a `server_default`.
- **Never break the app already on people's phones.** Older app versions keep calling the backend for weeks after a release. Only add endpoints and fields - don't rename or remove anything `src/api/apiService.js` uses, or make an existing request field required. If a change has to break the old shape, keep the old one working until the app version that stops using it has shipped.
- **Hide UI behind a feature flag rather than deleting it.** Flags live in `frontend/survivorpool-mobile/src/config/features.js` (e.g. `historyTab`). They ship inside the app, so changing one needs a new build.
- **Replays and backfills must never notify anyone.** Anything that re-runs `process_gameweek_results` over past gameweeks (admin edits, recomputes, data fixes) passes `silent_member` or otherwise suppresses notifications for results that were already announced.
- **New tables linked to users or pools** must be cleaned up in `delete_pool`, `leave_pool` and `delete_user_account`.
- **Pool admin** is `pool.created_by`, checked from the JWT via `require_pool_admin` - never trust a flag sent by the client.
- **Double weeks** are for points-only pools only, never lives pools.
- **The app must look professional, not AI-generated** - it launches publicly for the 2027-28 season. No emoji or unicode symbols in UI, copy or push notifications - use icons from the app's icon set instead. Icons are wanted (hearts, lightning bolts, tab icons): keep them, just consistent and never emoji or AI-style art. No `Alert.alert` for outcomes - success/failure are toasts or inline messages, destructive confirmations use an in-app sheet. Use theme tokens, not one-off colours and sizes. UI changes get a `product-designer` review before merging.
- **Production data is real people's pools. Never test destructive actions on prod:** no deleting or leaving pools, no deleting accounts (not even opening those sheets), and avoid other writes like saving picks or toggling double weeks. Test those on int (`APP_ENV=int`, https://survivorpoolapp-int.up.railway.app) with a throwaway test account and test pools you create and populate there, and report what test data you created.
- **EAS builds are limited to 15 a month.** Never start an `eas build` without the user's go-ahead; say which number it would be.
- The user keeps unrelated local edits in `frontend/survivorpool-mobile/eas.json` and `.gitignore` - leave them out of commits.
