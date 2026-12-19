# Backlog

Ideas, requests and known issues that are not scheduled. Items move into `roadmap.md` only when Michael agrees. Size: S hours, M a day or two, L more.

_Last updated: 2026-12-16 (added Michael's next three projects; the Irish clubs that the FAI Cup had claimed were moved back to their leagues on prod and the cups deleted, 2026-12-16. Before that, 2026-12-13: the `apiService` error item was built on `feat/redesign-foundation`, `d8a6fcf`, and removed from here). Migrated from `internal-docs/bugfixes-and-features.md` (last updated 2026-09-04) on the same day._

Already scheduled on the roadmap, so not repeated here: the token-logging fix, forgot-password email (domain + provider), push notification copy, competition list cleanup, the Android closed test and store forms, and capturing the missing screens.

## Next up, in Michael's order (2026-12-16)

After the 1.2.0 (8) TestFlight round with his testers. Not scheduled on the roadmap yet.

| # | Item | Notes | Size |
|---|---|---|---|
| 1 | **Live matchday.** Picks with live scores, the table moving as games are played, players moving up and down, points added to tallies as goals go in. | Builds on the planned live-score polling (football-data.org for in-game scores, free tier, a few minutes delayed; API-Football stays the source of results). Needs a football-data.org API key from Michael. | L |
| 2 | **Light and dark mode pass.** Make sure the two are properly distinct, everything contrasts well, nothing is unreadable, accessibility holds, including league and team colours. | Includes switching `userInterfaceStyle` to `"automatic"` (item below), so it needs a build. | M |
| 3 | **QR code invites.** Scan to join a pool; if the app isn't installed, install it and land in that pool straight after (deferred deep link). | The most complex of the three (universal/app links, store redirect, deferred link after install). Michael's long-term goal. | L |

## Known issues

| Item | Asked by / found by | Why it matters | Size |
|---|---|---|---|
| A team can belong to only one competition (`Team.competition_id` is a single foreign key). When two competitions share clubs (e.g. an Irish cup drawing from several divisions), the last one synced "owns" the team and the other's team list comes back empty. Fixtures are unaffected. Seen only on prod's minor Irish leagues/cup. Real fix: a Team-Competition membership table. | Found 2026-09 | Matters if Irish cups are offered at launch (see decisions W6, CP3). Not for the big 5 leagues | L |
| `internal-docs/operations.md` still lists "is anything calling smart-sync on a schedule?" as an open question. The December stale-connection fix was for random 500s on the smart-sync cron, so a cron is running. The doc needs updating by whoever owns operations. | product-manager 2026-12-12 | Stale ops doc could send someone chasing a solved problem | S |
| Old branches: `feature/frontend-redesign` (last commit 2025-12-25, empty and far behind main; the redesign should start from a fresh branch off main) and `ci-cd-pipeline` (2026-01-03, has a worktree). Ask Michael before deleting either. Not to be confused with `fix/password-rule-app` and `feat/app-icon-ball-in-pool`: both are merged into `feat/redesign-foundation` but not into `main`, so keep them under the no-merge rule (2026-12-13). | product-manager 2026-12-12 | Keeps the branch list showing only real work | S |

## Technical items raised by the design work

Raised by product-designer 2026-12-12. Each is a prerequisite of work already on the roadmap, so it should be done as part of (or just before) that item rather than scheduled separately. The hosted Terms page was re-raised too; it is already on the roadmap (Phase 4, blocked on the domain).

| Item | Asked by / found by | Why it matters | Size |
|---|---|---|---|
| `app.json` has `userInterfaceStyle: "light"`, so the OS forces light mode and the app never follows the phone's dark mode (`useColorScheme()` never reports dark). Change to `"automatic"` and add the Profile Appearance row (System / Light / Dark) from `design-system.md`. Needs a new build; fits the `react-native-svg` build in Phase 3. | product-designer 2026-12-12 | Without it the dark theme only works through the in-app switch | S (plus a build) |

## Feature ideas and tooling

| Item | Asked by | Why | Size |
|---|---|---|---|
| **Double weeks: admin editing of double-week picks, and the player double-week flow.** Two problems Michael reported on 2026-11-28: (1) as admin he could not see or enter both picks of a double week (only Tottenham showed, not Bournemouth); (2) players found confirming two picks unintuitive and ended up with a double week used but no second team. A first attempt (`fix/double-week-admin-and-confirm`, kept unmerged on GitHub for reference) did not match what he intended and was parked 2026-12-12 (`decisions.md`). Needs a conversation with Michael about the intended behaviour before any new attempt. The player side belongs in the redesign's Make Pick prototype (A6). The backend endpoint `POST /pools/{pool_id}/double-weeks/picks` is live on prod and unused; reuse or remove it. | Michael 2026-11-28 | Problem (2) leaves players with a wasted double week; problem (1) means the admin cannot correct double-week picks | M-L (after the behaviour is agreed) |
| **Use the second app icon render (matchday artwork)** `frontend/survivorpool-mobile/assets/brand/matchday-artwork.png` somewhere in the app or listings. Candidates: App Store / Play listing artwork, a splash or onboarding hero (the Sign in mark is the app icon artwork per W9, 2026-12-13). Decide when those screens are designed (Phase 4 store listing). | Michael 2026-12-13: "we can use the other one somewhere else within the application" | Reuses artwork already made, in the same look as the app icon | S (once a place is chosen) |
| Frontend test runner (Jest). Test files already exist in `frontend/survivorpool-mobile/__tests__/` (api, apiService, tokenStorage) but `package.json` has no Jest or test script, so they never run. | Raised 2026-12 (optional tooling) | The redesign rewrites most screens; component tests would catch regressions that a phone test misses | M |
| Over-the-air updates (EAS Update) | Raised 2026-12 (optional tooling) | Copy and small UI fixes could reach phones without a store release. Feature flags still need a build today | M |
| CI/CD pipeline: feature branch to int automatically, manual approval for prod; richer int test data | Michael deferred 2026-08 ("not needed immediately") | Merging to main deploys int and prod together; a broken migration takes both down | L |
| Live in-game score updates | Deferred 2026-08 | Nice for match days; the audit's Summary hero (P4) and "Live" state would use it | L |
| Rate limiting on the API | Deferred 2026-08 (low risk with a known user base) | Becomes relevant once strangers can sign up at launch | M |
| Leaderboard membership check: `GET /pools/{id}/leaderboard` checks login but not pool membership, so any signed-in user can read any pool's table (and now each player's double weeks left). Add a member check, keeping public pools in mind. | backend-change-reviewer 2026-12-19 | Low sensitivity today; tidy before strangers sign up at launch | S |
