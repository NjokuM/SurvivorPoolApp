# Roadmap to the 2027-28 public launch

Goal: strangers can find, install and run a pool on iOS and Android for the start of the 2027-28 season, and the app looks professional "but not over the top" (decisions 2026-12-12).

_Last updated: 2026-12-13_

**Key dates**
- Premier League 2027-28 starts mid-August 2027 (exact fixture date not published yet; check when the fixture list comes out in June 2027).
- Pre-season interest starts early August, so the stores should show the new app by **2027-08-01**.
- App Store review usually takes 1-3 days, but a rejection costs a week or more. Leave 3 weeks.
- The Play Store needs a closed test with 12+ testers for 14 days in a row, then a production application that Google can take about a week to approve. Leave 6 weeks, and start finding testers now.

Status: Not started / In progress / Waiting on Michael / Blocked / Shipped. Size: S hours, M a day or two, L more. Finding IDs refer to `internal-docs/design/audit-2026-12-12.md`; per-finding status is in `redesign-tracker.md`.

---

## Phase 0 - Decisions (target 2026-12-19) - complete 2026-12-12

Goal: unblock the design system. Details and options in `decisions.md`. W1-W4 decided 2026-12-12. W4 closed by parking the double-week fix unmerged; the work moved to `backlog.md` ("Double weeks: admin editing..."). W5 has moved to Phase 1, where it is needed.

| Item | Status | Owner | Size | Depends on | Link |
|---|---|---|---|---|---|
| Brand direction (W1) | Shipped 2026-12-12: option B, deep purple + green | Michael | S | - | `decisions.md` 2026-12-12 |
| Icon set (W2) | Shipped 2026-12-12: Phosphor + 3 custom icons | Michael | S | - | `decisions.md` 2026-12-12 |
| Product name spelling (W3) | Shipped 2026-12-12: "Survivor Pool" | Michael | S | - | `decisions.md` 2026-12-12 |
| Double-week fix (W4) | Decided 2026-12-12: not merging, parked. Moved to `backlog.md` | Michael | S | - | `fix/double-week-admin-and-confirm` (kept unmerged for reference) |

## Phase 1 - Design system and prototypes (started 2026-12-12, target sign-off 2027-02-26)

Goal: Michael approves how the app will look before anything visual is built. Inputs decided: brand B (purple brand colour in both themes, green for actions and wins), Phosphor icons, name "Survivor Pool", result colours (win green, draw amber, loss red, waiting grey; 2026-12-12), team names and short codes unchanged (T6, T7 dropped 2026-12-12).

Progress 2026-12-12: design system, voice guide and Toast/ConfirmSheet spec written on `docs/design-system` (not yet committed). Visual design system page published for Michael's review: https://claude.ai/artifact/RMEAQ4iAo8ocQwVjJCaAWH. Next: Michael reviews the page, then the 5 prototypes.

| Item | Status | Owner | Size | Depends on | Link |
|---|---|---|---|---|---|
| Capture missing screens: dark mode, signup form, push notifications, reset email | Not started | main session (simulator + Maestro) | S | - | audit header "Code only" |
| Design system: colour tokens for both themes, type scale, spacing, radius, elevation, component specs with all states | Written 2026-12-12; Waiting on Michael (review of the visual page) | product-designer | L | W1 (done); dark mode screenshots for K7 still missing | `internal-docs/design/design-system.md` on `docs/design-system` |
| Voice guide `voice.md`: word list, sentence case, punctuation, templates for toasts, errors, empty states, push, email | Written 2026-12-12; password copy confirmed by W7 (decided 2026-12-13) | product-designer | M | W3 (done), W7 (done) | `internal-docs/design/voice.md` on `docs/design-system` |
| Icon spec: Phosphor rules and inventory, the 3 custom icons (double week, survivor shield-heart, pick crest-tick), plus the app mark | Rules and inventory written in `design-system.md` 2026-12-12; Waiting on Michael (review of the visual page). App icon decided 2026-12-13 (W8: ball in a pool of crimson), superseding the flat crest-tick app icon; the crest-tick stays for the Pick tab and empty states | product-designer | M | W1, W2, W3 (all done) | `internal-docs/design/design-system.md` on `docs/design-system` |
| Toast and ConfirmSheet spec (can go first, ahead of the full system) | Written 2026-12-12; Waiting on Michael (approval unlocks the Phase 2 build) | product-designer | S | W1 (done) | `internal-docs/design/specs/toast-and-confirm-sheet.md` on `docs/design-system`; audit A1-A8, P11 |
| Michael reviews the visual design system page (colours, result badges, blue double week, type, icons) | Waiting on Michael | Michael | S | Page published 2026-12-12 | https://claude.ai/artifact/RMEAQ4iAo8ocQwVjJCaAWH |
| Tie display in standings (W5) | Shipped 2026-12-13: points, goal difference, goals scored, then "=1" | Michael | S | - | `decisions.md` 2026-12-13 |
| One password rule (W7) | Shipped 2026-12-13: at least 8 characters everywhere, no other rules | Michael | S | - | `decisions.md` 2026-12-13 |
| App icon direction (W8) | Shipped 2026-12-13: ball in a pool of crimson, floodlit 3D (F2 restyled), first render | Michael | S | - | `decisions.md` 2026-12-13, `internal-docs/design/app-icon-brief.md` |
| Update `design-system.md` section 4.6 and the design system page to the new app icon and the login mark (W9: new icon artwork on Sign in). Done: 4.6 and the page show the new icon, its rules and the login mark; crest-tick kept as the Pick/empty-state icon | In progress 2026-12-13 (4.6 being updated on `feat/app-icon-ball-in-pool`; design system page still to update) | product-designer | S | W8 (done), W9 (done) | `internal-docs/design/design-system.md` 4.6 on `feat/app-icon-ball-in-pool`, https://claude.ai/artifact/RMEAQ4iAo8ocQwVjJCaAWH |
| Login mark for Sign in (W9) | Shipped 2026-12-13: the new app icon artwork (`assets/icon.png`) | Michael | S | - | `decisions.md` 2026-12-13 |
| Prototypes: Pool summary, Make Pick, Standings + Player picks, Sign in, Create Pool | Not started | product-designer | L | Michael's review of the design system page (W5, W7 and W9 decided 2026-12-13, so Standings and Sign in can be final; Sign in uses the new icon artwork as its mark) | audit "Screens to mock up first", "Create Pool" |
| Michael reviews and signs off prototypes | Not started | Michael | S | Prototypes | - |

## Phase 2 - Quick wins (target 2027-03-31, released as an app update to the current pools)

Goal: remove the worst "AI coded" signals early, and let the friends' pools test the new toast and sheet on real phones.

| Item | Status | Owner | Size | Depends on | Link |
|---|---|---|---|---|---|
| Stop logging access and refresh tokens on login (`console.log("Response:", response)` in `LoginScreen.js:37`) | Merged to main 2026-12-12; reaches phones with the next app release | frontend-engineer | S | - | `7681d9e`, merged `e491d10` |
| Shared Toast component plus ConfirmSheet; replace all 24 `Alert.alert` and 7 `alert()` calls | Not started | frontend-engineer | M | Toast/ConfirmSheet spec approved; `apiService` error change (backlog) for the error mapping | A1-A8, P11 |
| Copy pass to the voice guide: toasts, error mapping, capitalisation, separators, naming, version number, help screen | Not started | frontend-engineer | M | voice.md | C4, C6-C15, C17, C19-C22, S3 |
| Password rule, backend: `/signup` rejects passwords under 8 characters with a 400 and a plain-text `detail` ("Password must be at least 8 characters"), matching how it reports "Email already in use". Reset and change already require 8. Login is unchanged, so existing 6-7 character passwords keep working. Done: pytest for 7 rejected, 8 accepted, and an existing 6-character account still signs in; full suite green; backend-change-reviewer run | Not started, can start now | backend | S | W7 (done) | `fix/password-min-length` (to create); `backend/app/routers/auth_router.py` |
| Password rule, app: Signup checks 8 instead of 6; Change password drops the upper, lower and number checks and keeps 8; field helper and error copy from `voice.md`. Done: Babel syntax check, phone test of signup with 7 and 8 characters and of change password | Not started, can start now | frontend-engineer | S | W7 (done) | `fix/password-rule-app` (to create); `SignupScreen.js:28`, `ChangePasswordScreen.js:25-27` |
| Leaderboard tiebreak, backend: add goals scored (the picked teams' goals, summed over scored picks the same way goal difference is) as the next tiebreak after goal difference; players share a rank only when lives, points, goal difference and goals scored are all equal. Add `goals_scored` to the response and to `LeaderboardEntry` (additive). Done: pytest for goals scored breaking a points+GD tie, all-equal players sharing a rank with the next rank skipped, and a double week counting both picks; full suite green; backend-change-reviewer run | Not started, can start now | backend | S | W5 (done) | `feat/leaderboard-goals-scored` (to create); `backend/app/services/leaderboard.py` |
| Plain-text replacement for every ⚡ in app strings (5 on `main`, listed in `redesign-tracker.md`; full icon comes in Phase 3) | Not started | frontend-engineer | S | voice.md | S1 |
| App release (iOS + Android internal) with the above, phone-tested | Not started | main session, Michael | S | Items above | `/release` |

C14/C15 (wrong version number, lives shown in points pools) need no design work and could go out on their own branches at any time.

Notes on the password rule (decided 2026-12-13):
- Backend signup today has no length check at all; only the app enforces 6 (`SignupScreen.js:28`).
- What older app versions show: 1.1.0 allows 6-7 characters, and its `signup` call does not use `getErrorMessage`, so a rejected signup shows axios's generic "Request failed with status code 400" in the form's error line. It does not crash, and it is what 1.1.0 already shows for "Email already in use". Plan: merge the backend piece in the same window as the Phase 2 app release so the gap is short; the friends' pools rarely sign up new people.

Notes on the leaderboard tiebreak (decided 2026-12-13):
- Today `get_leaderboard` sorts by lives left, points, goal difference, eliminated gameweek, user id, and shares a rank when lives, points and goal difference match. The change inserts goals scored after goal difference in both the sort and the shared-rank check; lives left stays first (lives pools).
- The shipped app ignores the backend rank in the players table and shows list position (`PoolDetailScreen.js`, `index + 1`), so the backend change only changes the order on current phones. Showing "=1" needs the app to use the backend `rank`; that is part of the Phase 3 Standings rebuild (P9).

## Phase 3 - Rebuild to the design system (target 2027-06-30)

Goal: every screen built from shared components, core screens first. Each screen is its own branch and phone test.

| Item | Status | Owner | Size | Depends on | Link |
|---|---|---|---|---|---|
| Tokens + core components (Button, TextField, ListRow, ScreenHeader, SegmentedControl, ResultBadge, TeamLabel, StatBlock, EmptyState, skeletons) with accessibility labels built in; `Icon` wrapper and icon family swap | Not started | frontend-engineer | L | Phase 1 sign-off, new native build for `react-native-svg` (same build can set `userInterfaceStyle` to "automatic", backlog) | P1, T1, L5, K1, K4, S6, X1 |
| Pool screen: header, fixed tab bar, Summary | Not started | frontend-engineer | M | Components | L2, P3, P4, K2, K3 |
| Make Pick (fixture list, confirm bar, double-week control) | Not started | frontend-engineer | L | Components | P5, T2, L4, S1 |
| Standings + Player picks + Team picks; players table shows the backend rank with "=1" for shared positions | Not started | frontend-engineer | M | Components, W5 (done), backend tiebreak | P9, S2, T5, L6, E5 |
| Sign in, signup, forgot password; new login mark (app icon artwork, W9) | Not started | frontend-engineer | M | Components, Sign in prototype approved (W9 decided 2026-12-13) | A1, S5, P8, T8, L3, C12 |
| Create Pool (chooser, Join, 3 steps, share-invite success) | Not started | frontend-engineer | L | Components, curated competition list | CP1-CP13 |
| Curate the competition list and fix wrong crests on prod | Not started | backend + Michael (which leagues) | M | W6 | CP3 |
| My Pools, Info, Profile, Archived, Admin edit, Help | Not started | frontend-engineer | L | Core screens done | C16, L1, P2, P7, P10, S8, E1-E4 |
| Push notification copy rewrite | Not started | backend | M | voice.md | C1-C3 (tests required; replays stay silent) |
| New app icon (iOS + Android adaptive, navy #010c22 splash, favicon, sources in `assets/brand/`) | In progress, moved forward from Phase 3: built 2026-12-13, phone build running; merges after Michael approves it on his home screen, reaches users with the next store release | main session, Michael (phone test) | S | W8 (done) | `feat/app-icon-ball-in-pool` (`8d20874`); S4 |
| Accessibility pass: large text, contrast, touch targets | Not started | frontend-engineer | M | Screens rebuilt | X2-X5 |

## Phase 4 - Launch prep (2027-05-01 to 2027-08-01)

| Item | Status | Owner | Size | Depends on | Link |
|---|---|---|---|---|---|
| Recruit 12+ Android testers (friends/family, tester-exchange communities; avoid paid services) | Not started, should start now | Michael | M | - | memory: Android release status |
| Play closed test: 12+ testers for 14 days, start by 2027-06-01 | Not started | Michael, main session | M | Testers | - |
| Play production application, store listing, Data safety form, content rating | Not started | Michael, main session | M | Closed test complete | - |
| Domain + email provider (e.g. Resend) for forgot-password; branded reset email | Not started | backend, Michael (buy domain) | M | Domain | C18, backlog "Forgot password" |
| Hosted Terms of Service page (and app links to it) | Blocked on the domain (re-raised by product-designer 2026-12-12) | Michael + main session | S | Domain | C5 |
| Store screenshots and listing copy for the new design (both stores) | Not started | product-designer, main session | M | Phase 3 done | - |
| Final design audit pass on the release build | Not started | product-designer | M | Phase 3 done | new `audit-*.md` |
| Launch build submitted to the App Store by 2027-07-16 | Not started | main session | S | All above | `/release` |

---

## Shipped

| Date | What | Version |
|---|---|---|
| 2026-12-12 | Design audit (95 findings), icon proposal and Create Pool review | docs |
| 2026-12 | product-designer and frontend-engineer agents; `development-simulator` EAS profile and Maestro for screenshots | tooling |
| 2026-12 | DB stale-connection fix (random 500s on the smart-sync cron); flaky tampered-token auth test made deterministic | backend |
| 2026-12 | Double week "play with both picks" endpoint `POST /pools/{pool_id}/double-weeks/picks` (backend half of the parked `fix/double-week-admin-and-confirm`; unused by the app, left in place, see `backlog.md`) | backend |
| 2026-11 | iOS 1.1.0 (build 6) on the App Store; Android 1.1.0 (versionCode 2) on Play internal testing only | 1.1.0 |
| 2026-11 | Double weeks for points pools with per-player allowances set by the admin; standings as a league table; Teams merged into Standings; History tab behind a flag; opponent, score and points in player pick history | 1.1.0 |
| 2026-11 | Admin edits and shared phones no longer send other players' notifications; `/version` endpoint | backend |
