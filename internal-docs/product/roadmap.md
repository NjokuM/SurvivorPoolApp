# Roadmap to the 2027-28 public launch

Goal: strangers can find, install and run a pool on iOS and Android for the start of the 2027-28 season, and the app looks professional "but not over the top" (decisions 2026-12-12).

_Last updated: 2027-01-01. Phases 1-3 below still describe the plan from before the redesign merged on 2026-12-18 and need a full refresh._

**Current state (2027-01-01).** The no-merge rule ended 2026-12-18: the redesign merged to `main` and went out as 1.2.0 (iOS build 13, submitted 2026-12-21). Small changes merge straight away; multi-screen work waits on its branch for Michael's review (CLAUDE.md, 2026-12-18).

## Release 1.3.0 (next store build)

What's in it and what to test: `internal-docs/product/release-1.3.0.md` (on `feat/report-pictures` until merged). Merge order: OTA -> rating -> pool pictures -> pinning -> reporting. Needs a new build (new native modules), so ask before starting it and say which of the month's 15 it is.

| Item | Status | Owner | Size | Depends on | Link |
|---|---|---|---|---|---|
| Apple Developer Program: the App Store listing disappeared in all countries on 2027-01-01, most likely a lapsed membership (unconfirmed). Michael is renewing. Confirm the listing is back before submitting | Blocked (blocks the 1.3.0 submission) | Michael | S | Renewal | - |
| Move a pick, Remove pick, saved-gameweek labels | Shipped to `main` (server live); app reaches players in 1.3.0 | frontend-engineer, backend | - | - | `main` |
| EAS Update and "Update available" prompt | Done on branch | frontend-engineer, backend | M | - | `feat/ota-updates-and-update-prompt` |
| Rating prompt after a win; slower live-chip pulse | Done on branch | frontend-engineer | S | OTA branch | `feat/rating-prompt` |
| Pool pictures (admin picks one; replaces the format icon) | Waiting on Michael: phone test. Reviewed and design-reviewed | frontend-engineer, backend | M | - | `feat/pool-picture` |
| Pin pools to Home (pinned first, always shown; hold a Home card for named options) | Done on branch, design-reviewed; phone test with the build | frontend-engineer, backend | M | Pool pictures | `feat/pin-pools`, hold menu on `feat/report-pictures` |
| Report a pool picture or a player's photo (guideline 1.2), reviewed via `/admin/reports` | Done on branch; phone test with the build. Set `REPORTS_NOTIFY_USER_ID` on prod before submitting | frontend-engineer, backend | M | Pinning | `feat/report-pictures` |
| Phone build, test list ticked, merges, submit | Not started | main session, Michael | S | All above, Apple membership | `release-1.3.0.md` |

**Key dates**
- Premier League 2027-28 starts mid-August 2027 (exact fixture date not published yet; check when the fixture list comes out in June 2027).
- Pre-season interest starts early August, so the stores should show the new app by **2027-08-01**.
- App Store review usually takes 1-3 days, but a rejection costs a week or more. Leave 3 weeks.
- The Play Store needs a closed test with 12+ testers for 14 days in a row, then a production application that Google can take about a week to approve. Leave 6 weeks, and start finding testers now.

Status: Not started / In progress / Waiting on Michael / Blocked / Shipped (on `main` and live), plus "Done on branch" (built and committed, not merged, not shipped). Size: S hours, M a day or two, L more. Finding IDs refer to `internal-docs/design/audit-2026-12-12.md`; per-finding status is in `redesign-tracker.md`.

---

## Phase 0 - Decisions - complete 2026-12-12

W1-W4 decided 2026-12-12 (brand B, Phosphor, "Survivor Pool", double-week fix parked). Details in `decisions.md`.

## Phase 1 - Design system and prototypes (started 2026-12-12, target sign-off 2026-12-31, was 2027-02-26)

Goal: Michael approves how the app will look before anything visual is built. Ahead of plan: the five prototypes were reviewed on 2026-12-13.

| Item | Status | Owner | Size | Depends on | Link |
|---|---|---|---|---|---|
| Capture missing screens: dark mode, signup form, push notifications, reset email | Not started | main session (simulator + Maestro) | S | - | audit header "Code only" |
| Design system, voice guide, icon spec, Toast/ConfirmSheet spec | Written 2026-12-12; the foundation is built from them. Explicit approval of the design system page not recorded | product-designer | L | - | `internal-docs/design/design-system.md`, `voice.md`, `specs/toast-and-confirm-sheet.md`; https://claude.ai/artifact/RMEAQ4iAo8ocQwVjJCaAWH |
| `design-system.md` 4.6 updated to the new app icon and login mark (W8, W9) | Done on branch 2026-12-13 (`9943ac1`); the design system page itself still to update | product-designer | S | - | `feat/redesign-foundation` |
| Five screen specs: Pool summary, Make Pick, Table + Player picks, Sign in, Create Pool | Done on branch 2026-12-13 (`2049597`), review applied (`f4fd724`, `cff457f`) | product-designer | L | - | `internal-docs/design/specs/screens/` on `feat/redesign-foundation` |
| Prototypes of the five screens | Reviewed by Michael 2026-12-13; feedback applied (position-only rank, fixed column grids, 28pt icon slot, row padding; crests are stand-ins). Decided: Make Pick list, Points default, no "=" for teams | product-designer | L | - | https://claude.ai/artifact/B5dj62GkUtoLHkAAjvyYCw |
| Double-week player flow (Make Pick section 2.3.C) | Not started: to be designed with Michael; parked since 2026-12-12 (W4) | product-designer, Michael | M | A conversation about the intended behaviour | `backlog.md`, `specs/screens/make-pick.md` 2.3.C |

## Phase 2 - Foundation on the redesign branch (done on branch 2026-12-13; not shipped)

Was "Quick wins, released as an app update to the current pools by 2027-03-31". Under the standing rule nothing is released; the work is on `feat/redesign-foundation` and reaches users only after a "go" (W10).

| Item | Status | Owner | Size | Depends on | Link |
|---|---|---|---|---|---|
| Tokens and ThemeProvider, `Icon` wrapper with Phosphor and the 3 custom icons, `describeError` and API error status, Toast config, ConfirmSheet, Button, TextField, InlineError | Done on branch 2026-12-13 | frontend-engineer | L | - | `4f7bec6`, `fa1e4ba`, `d8a6fcf`, `7c72042` |
| Replace all 31 system alerts (24 `Alert.alert`, 7 `alert()`) with toasts, sheets and inline errors | Done on branch 2026-12-13; none left on the branch | frontend-engineer | M | - | `d7f71cb`..`dcff001`; A1-A8, P11 |
| Symbols: ⚡ to the double-week icon, ✓/✗ to W/D/L in History, bullets to commas | Partly done on branch (`465fc7f`). Left: ⚡ in `TeamPicksScreen.js:183`, ✓/✗ in `PlayerPicksScreen.js:34` and `TeamPicksScreen.js:192`, dot placeholders in `ForgotPasswordScreen.js:126,130` | frontend-engineer | S | - | S1, S2, S3 |
| Design guard script (fails on alerts, hex colours, alpha strings, emoji) | Done on branch | frontend-engineer | S | - | `0f9cf02`, `scripts/check-design.sh` |
| Password rule, app: 8 characters, no other rules, real signup errors | Done on branch (`2c63b6c`, merged into `feat/redesign-foundation`) | frontend-engineer | S | - | `fix/password-rule-app` |
| New app icon (iOS, Android adaptive, navy splash, favicon) | Done on branch (`8d20874`, merged into `feat/redesign-foundation` at `a36dc22`) | main session | S | - | `feat/app-icon-ball-in-pool`; S4 |
| Combined phone build (foundation + password fix + new icon) | In progress 2026-12-13: building for Michael to test | main session, Michael | S | - | `/phone-build` |
| Copy pass to the voice guide on the screens not yet touched (Signup, Forgot password, Team picks still show raw errors; hard-coded "v1.0.2" in `ProfileScreen.js:362`; lives on Info for points pools) | Not started | frontend-engineer | M | - | C4, C6-C15, C19-C22 |

## Phase 3a - Core screens on the branch (target 2027-03-31)

Goal: the five prototyped screens rebuilt from shared components on `feat/redesign-foundation` (or branches off it), each tested on the phone, so Michael can judge the redesign. Nothing merges to `main`.

| Item | Status | Owner | Size | Depends on | Link |
|---|---|---|---|---|---|
| Shared components for the screen rebuilds (ListRow, ScreenHeader, SegmentedControl, ResultBadge, TeamLabel, StatBlock, EmptyState, skeletons) with accessibility labels, fixed column grids and the 28pt icon slot | In progress 2026-12-13 | frontend-engineer | L | Foundation (done on branch) | P1, T1, L5, K1, K4, S6, X1 |
| Pool screen: header, fixed tab bar, Summary ("1st", not "1st of 8") | Not started | frontend-engineer | M | Components, W11 | L2, P3, P4, K2, K3 |
| Make Pick (list of matches, confirm bar); double-week card restyled only, behaviour unchanged until designed with Michael | Not started | frontend-engineer | L | Components, W11 | P5, T2, L4, S1 |
| Table + Player picks + Team picks: players show the backend rank with "=1"; teams show plain positions, never "=" | Not started | frontend-engineer | M | Components, W11; backend tiebreak is already live | P9, S2, T5, L6, E5 |
| Sign in, signup, forgot password; login mark is the app icon artwork (W9) | Not started | frontend-engineer | M | Components, W11 | S5, P8, T8, L3, C12 |
| Create Pool (chooser, Join, 3 steps starting on Points, share-invite success) | Not started | frontend-engineer | L | Components, W11 | CP1-CP13 |

## Phase 3b - Remaining screens (target 2027-06-15, only after a "go")

| Item | Status | Owner | Size | Depends on | Link |
|---|---|---|---|---|---|
| My Pools, Info, Profile, Archived, Admin edit, Help | Not started | frontend-engineer | L | Core screens | C16, L1, P2, P7, P10, S8, E1-E4 |
| Curate the competition list and fix wrong crests on prod (real crests replace the prototype stand-ins) | Not started; a prod data change, so after "go" | backend + Michael (which leagues) | M | W6, W10 | CP3 |
| Push notification copy rewrite | Not started; backend, so needs `main` after "go" | backend | M | W10, voice.md | C1-C3 (tests required; replays stay silent) |
| Accessibility pass: large text, contrast, touch targets | Not started | frontend-engineer | M | Screens rebuilt | X2-X5 |

## Phase 4 - Ship and launch prep (after "go"; 2027-05-01 to 2027-08-01)

| Item | Status | Owner | Size | Depends on | Link |
|---|---|---|---|---|---|
| Recruit 12+ Android testers (friends/family, tester-exchange communities; avoid paid services) | Not started, should start now (no merge needed) | Michael | M | - | memory: Android release status |
| Play closed test: 12+ testers for 14 days, start by 2027-06-01 | Not started | Michael, main session | M | Testers, release | - |
| Play production application, store listing, Data safety form, content rating | Not started | Michael, main session | M | Closed test complete | - |
| Domain + email provider (e.g. Resend) for forgot-password; branded reset email | Not started | backend, Michael (buy domain) | M | Domain | C18, backlog "Forgot password" |
| Hosted Terms of Service page (and app links to it) | Done 2026-12-18 on GitHub Pages (`docs/terms.html`); move with the other pages when the domain exists | main session | S | - | C5 |
| Store screenshots and listing copy for the new design (both stores) | Not started | product-designer, main session | M | Phase 3b done | - |
| Final design audit pass on the release build | Not started | product-designer | M | Phase 3b done | new `audit-*.md` |
| Blocking users and other user content (usernames, pool names) for guideline 1.2 | Waiting on Michael (W14) | product-designer, then frontend-engineer, backend | M | W14 | `backlog.md` |
| Launch build submitted to the App Store by 2027-07-16 | Not started | main session | S | All above | `/release` |

---

## Shipped

| Date | What | Version |
|---|---|---|
| 2026-12-18 | Redesign merged to `main` (`b8e1478`), Expo SDK 58; 1.2.0 build 13 submitted 2026-12-21 with live matchday, light/dark pass and QR invites | 1.2.0 |
| 2026-12-13 | Leaderboard tiebreak on goals scored after goal difference (`5ed0fe0`, merged `6676059`); live on prod, the shipped app shows the new order but not "=1" | backend |
| 2026-12-13 | Signup requires at least 8 characters (`f49236f`, merged `187e069`); live on prod. Old app gap: `decisions.md` W13 | backend |
| 2026-12-13 | Design system, voice guide, Toast/ConfirmSheet spec, app icon brief merged to `main` | docs |
| 2026-12-12 | Stop logging login tokens and pool data (`7681d9e`, merged `e491d10`); reaches phones with the next app release | app (unreleased) |
| 2026-12-12 | Design audit (95 findings), icon proposal and Create Pool review | docs |
| 2026-12 | product-designer and frontend-engineer agents; `development-simulator` EAS profile and Maestro for screenshots | tooling |
| 2026-12 | DB stale-connection fix (random 500s on the smart-sync cron); flaky tampered-token auth test made deterministic | backend |
| 2026-12 | Double week "play with both picks" endpoint `POST /pools/{pool_id}/double-weeks/picks` (backend half of the parked `fix/double-week-admin-and-confirm`; unused by the app, left in place, see `backlog.md`) | backend |
| 2026-11 | iOS 1.1.0 (build 6) on the App Store; Android 1.1.0 (versionCode 2) on Play internal testing only | 1.1.0 |
| 2026-11 | Double weeks for points pools with per-player allowances set by the admin; standings as a league table; Teams merged into Standings; History tab behind a flag; opponent, score and points in player pick history | 1.1.0 |
| 2026-11 | Admin edits and shared phones no longer send other players' notifications; `/version` endpoint | backend |
