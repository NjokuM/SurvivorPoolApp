# Backlog

Ideas, requests and known issues that are not scheduled. Items move into `roadmap.md` only when Michael agrees. Size: S hours, M a day or two, L more.

_Last updated: 2026-12-12. Migrated from `internal-docs/bugfixes-and-features.md` (last updated 2026-09-04) on the same day._

Already scheduled on the roadmap, so not repeated here: the token-logging fix, forgot-password email (domain + provider), push notification copy, competition list cleanup, the Android closed test and store forms, and capturing the missing screens.

## Known issues

| Item | Asked by / found by | Why it matters | Size |
|---|---|---|---|
| A team can belong to only one competition (`Team.competition_id` is a single foreign key). When two competitions share clubs (e.g. an Irish cup drawing from several divisions), the last one synced "owns" the team and the other's team list comes back empty. Fixtures are unaffected. Seen only on prod's minor Irish leagues/cup. Real fix: a Team-Competition membership table. | Found 2026-09 | Matters if Irish cups are offered at launch (see decisions W6, CP3). Not for the big 5 leagues | L |
| `internal-docs/operations.md` still lists "is anything calling smart-sync on a schedule?" as an open question. The December stale-connection fix was for random 500s on the smart-sync cron, so a cron is running. The doc needs updating by whoever owns operations. | product-manager 2026-12-12 | Stale ops doc could send someone chasing a solved problem | S |
| Old branches: `feature/frontend-redesign` (last commit 2025-12-25, empty and far behind main; the redesign should start from a fresh branch off main) and `ci-cd-pipeline` (2026-01-03, has a worktree). Ask Michael before deleting either. | product-manager 2026-12-12 | Keeps the branch list showing only real work | S |

## Feature ideas and tooling

| Item | Asked by | Why | Size |
|---|---|---|---|
| Frontend test runner (Jest). Test files already exist in `frontend/survivorpool-mobile/__tests__/` (api, apiService, tokenStorage) but `package.json` has no Jest or test script, so they never run. | Raised 2026-12 (optional tooling) | The redesign rewrites most screens; component tests would catch regressions that a phone test misses | M |
| Over-the-air updates (EAS Update) | Raised 2026-12 (optional tooling) | Copy and small UI fixes could reach phones without a store release. Feature flags still need a build today | M |
| CI/CD pipeline: feature branch to int automatically, manual approval for prod; richer int test data | Michael deferred 2026-08 ("not needed immediately") | Merging to main deploys int and prod together; a broken migration takes both down | L |
| Live in-game score updates | Deferred 2026-08 | Nice for match days; the audit's Summary hero (P4) and "Live" state would use it | L |
| Rate limiting on the API | Deferred 2026-08 (low risk with a known user base) | Becomes relevant once strangers can sign up at launch | M |
