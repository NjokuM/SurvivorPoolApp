# Product decisions

Every product decision, newest first. Never delete a decided entry: if one is reversed, mark it "Superseded by YYYY-MM-DD" and add the new one above it.

_Last updated: 2027-01-01_

---

## Waiting on Michael

Most blocking first.

| # | Question | Options | Recommendation | Asked | Blocks |
|---|---|---|---|---|---|
| W14 | Build blocking another user before the public launch (App Store guideline 1.2 asks for reporting and blocking of user content; 1.3.0 only reports pictures) | (a) Schedule it, with usernames and pool names counted as user content too, before the launch build / (b) launch with reporting only | (a), product-manager: cheaper than a rejection on the launch build. Needs a design first | Raised 2027-01-01 (from the reporting review) | Launch build submission (target 2027-07-16) |
| W6 | Which "Irish league" is the launch target | League of Ireland (season runs Feb-Nov, so the 2027 season starts before the redesign is ready) / NIFL Premiership (Aug-May, same calendar as the Premier League) | Treat August 2027 as the launch for both; Irish pools join when their next season starts. Not urgent | Raised by product-manager 2026-12-12 | Which competitions are curated for launch (CP3), store listing wording |

---

## Decided

### 2027-01-01

- **Pool pictures.** The pool's admin can choose a picture that replaces the format icon (heart / table) wherever the pool appears. Built, reviewed and design-reviewed on `feat/pool-picture`; waiting for Michael's phone test. Ships in 1.3.0. Affects: Home, All pools, Finished pools, invite Join screen, Info tab.
- **Pin pools to Home.** Michael: "my pools is showing the ones I pin, or the most relevant to me... so they always show on my screen without me having to dig deeper." Pinned pools show first on Home and always show, even past three; pin from All pools or from the Home card's hold menu. Built on `feat/pin-pools`; ships in 1.3.0.
- **A hold never acts on its own.** Holding a Home card opens named options instead of pinning straight away: "a lot of people are oblivious to things like that". Only Pin / Unpin today; more pool actions go in the same sheet later. General rule for every hidden gesture (`design-system.md` 7.22). Built on `feat/report-pictures` (`902fbf7`).
- **Members can report a pool picture or another player's photo** (App Store guideline 1.2). Reviewed through `/admin/reports` with the cron secret (`operations.md`, "Reviewing reported pictures"). Built on `feat/report-pictures`; ships in 1.3.0. Still open for the public launch: blocking users (W14), usernames and pool names as user content, and `GET /pools` exposing every pool (`backlog.md`).
- **A maintained list of everything in a release and what to test.** Michael: "it's important to remember what will need to be tested". For 1.3.0 it is `internal-docs/product/release-1.3.0.md` (on `feat/report-pictures` until merged); keep it current as work lands.
- **Open questions closed as stale:** W10 (redesign go / no-go), W11 (prototype sign-off), W12 (urgent fixes under the no-merge rule) and W13 (old-app signup gap) were settled by the 2026-12-18 merge and the 1.2.0 release.

### 2026-12-18

- **Pool members can see each other's picks before kickoff - intended.** Michael: "the app is exactly how it intends to be." Don't hide picks until kickoff. Affects: Summary, privacy policy wording ("other players can see your picks").
- **Legal pages live on GitHub Pages** (`docs/`): privacy policy and support updated, terms of use added and shown in Profile (2026-12-18). Move them with the domain later.
- **Redesign merged to `main` and shipped to TestFlight as 1.2.0 (10)** (merge `b8e1478`, build bump `db561f8`). Michael: "If everything is good by your standards, then let's get this merged and start the test flight build." Ends the 2026-12-13 no-merge rule, which is superseded by 2026-12-18. Includes the Expo SDK 58 upgrade so App Store builds use Xcode 27 (Apple's ITMS-90725 warning, deadline April 2027).
- **Icons: no tinted tiles anywhere.** Michael: the tiles "give a bit of an AI vibe". Icons are drawn on their own in their colour; list-row icons are 80% of the old tile size, pool-card format icons full size. Affects: Home, All pools, Profile, Info, New pool.
- **Survivor pools use the red heart (heartbeat) icon; points pools use the podium with a ball** (option I from the icon options page, chosen for points pools, not competitions). The competition icon stays the plain ball for now.
- **List rows fade to 70% on press** (the original Profile behaviour) instead of a grey overlay; the shared pressed overlay is 12% light / 16% dark so buttons visibly respond (accessibility).

### 2026-12-13

- **Superseded by 2026-12-18. Standing rule: commit to branches, merge nothing to `main` until Michael says otherwise.** Michael: "you can commit work, but do not merge anything to main. This project could be complete bust, and we are just trying to see if a redesign is the solution." All redesign work stays on branches: `feat/redesign-foundation`, the password app fix (`fix/password-rule-app`) and the new app icon (`feat/app-icon-ball-in-pool`). The icon branch was merged into `feat/redesign-foundation` (`a36dc22`), not into `main`; `main` stays at `187e069`. Because merging to `main` deploys int and prod, nothing reaches prod or the stores until he decides the redesign is worth shipping (W10). Affects: the whole roadmap (Phase 2 no longer ships to the friends' pools; Phase 3 and 4 dates now hang on the go/no-go), the `/ship` and `/release` workflows, the August 2027 launch.
  - Already live before the rule: the backend 8-character signup check (`f49236f`) and the goals-scored tiebreak (`5ed0fe0`), both merged to `main` 2026-12-13. Consequence for the old app: W13.
- **Prototype review (https://claude.ai/artifact/B5dj62GkUtoLHkAAjvyYCw), feedback applied to the prototype and the screen specs** (`internal-docs/design/specs/screens/`, commits `f4fd724`, `cff457f` on `feat/redesign-foundation`):
  - Rank shows the position only: "1st", not "1st of 8". Affects: Pool summary, Table.
  - Icons were misaligned and missized, and table margins and the GD column were inconsistent. Fixed by the designer with fixed column grids for table and pick rows, a 28pt icon slot and row padding, now in the specs. Affects: every list and table in Phase 3.
  - The crests in the prototype are stand-ins; real crests come in development. Affects: Phase 3 builds, CP3.
  - Not recorded: an explicit sign-off of the prototypes (W11).
- **Make Pick keeps the list of matches, not the grid.** Michael's answer to the designer's question. Affects: Make Pick spec and build (P5).
- **Create Pool starts with Points selected.** Michael's answer to the designer's question. Affects: Create Pool spec (format step) and build (CP1, CP2).
- **The Teams table never shows "=" for tied teams.** Michael answered "no" to tied teams sharing a position. Teams show plain positions 1 to 20 in the backend order (points, goal difference, times picked). Closes the open note under W5 below. Affects: Table spec, Standings build. The players table keeps "=1" (W5).
- **W9 Login mark: the Sign in screen uses the new app icon artwork (ball in a pool of crimson, `assets/icon.png`) as its mark, not the crest-tick in a purple brand tile.** Michael: "use the new icon artwork for the login". Recommended by product-manager (option (a)): the first thing a new user sees after installing matches the icon they tapped. Affects: Sign in prototype (unblocked), Phase 3 Sign in build (audit S5), `design-system.md` section 4.6 (product-designer updating it now on `feat/app-icon-ball-in-pool`). The crest-tick stays as the Pick tab and empty-state icon (W2 unchanged).
- **W8 App icon: the "ball in a pool of crimson" concept, floodlit stylised 3D version (F2 restyled), first of the two final renders.** Michael: "yes go ahead with the first one". Earlier: "I think that's the best app icon route to go" and "Survivor Pool... Football, crimson blood. It makes sense." Generated with ChatGPT from the brief in `internal-docs/design/app-icon-brief.md`. Recommended by the main session: the first render's ball is bigger and reads better at 29pt, and it is cleaner and more icon-like. Affects: app icon (S4), Android adaptive icon, splash, favicon, store listing art, login mark (S5, now W9), `design-system.md` 4.6 and the design system page.
  - Supersedes the design system's flat crest-tick app icon (`design-system.md` 4.6, Michael found it "too plain and simple"). The crest-tick stays as a custom icon for the Pick tab and empty states (W2 unchanged).
  - Conscious trade-off: audit S4 warned the old icon looked AI-generated. The new one is AI-generated too, but it follows the brief's rules that S4 was about: no text, one clear subject, full bleed, reads at home-screen size. Michael and the main session accepted this knowingly.
  - The second render is kept for use elsewhere. Michael: "we can use the other one somewhere else within the application". Saved as `frontend/survivorpool-mobile/assets/brand/matchday-artwork.png`; where it goes is in `backlog.md`.
  - Build: in progress on `feat/app-icon-ball-in-pool` (`8d20874`). Merges after Michael approves it on his phone; reaches users with the next store release.
- **W7 Password rule: at least 8 characters everywhere, no other rules.** Michael: "8 characters is fine". Applies to signup, reset and change password. Only new passwords are checked: existing accounts with 6-7 character passwords keep signing in. The app's change-password screen drops its upper case, lower case and number checks. Recommended by product-designer (option (a)). Affects: backend signup (today it has no length check at all; only the app checks 6), app Signup and Change password screens, `voice.md` password copy (already written for this rule), Sign in prototype. Roadmap Phase 2.
- **W5 Ties in the players table: points, then goal difference, then goals scored; if all three are equal, players share the position, shown as "=1".** Michael: "ties should then be decided by goals scored if goal difference is equal. If all those factors are equal then we can have the =1." Goals scored means the goals the picked teams scored. Shared positions show as "=1", "=2" and so on (the "=1" display was product-designer's proposal, `design-system.md` section 9). Lives pools still rank by lives left first, as today. Affects: backend leaderboard sort and shared ranks (`backend/app/services/leaderboard.py`), the app's players table (it shows its own 1, 2, 3 by list position, not the backend rank), Standings prototype (can now be final), audit P9. Roadmap Phases 2 and 3.
  - Not covered by his words: the Teams table (ranks teams by points, goal difference, times picked). Unchanged unless Michael says otherwise. Decided later the same day: the Teams table never shows "=" (see above).

### 2026-12-12

- **Result colours: win green, draw amber, loss red, waiting grey.** Michael: "Amber is a good color for a draw. And gray is actually a better color for when a pick hasn't been made. AKA waiting." Waiting covers no pick yet, result pending and match not played. A pick missed after the deadline is still a loss (red). Affects: result tokens and ResultBadge in `design-system.md`, S2, X2, E5, Standings, Player picks and Summary prototypes.
  - Consequence, the designer's choice, not Michael's: double weeks move from amber to **blue**, so they can't be confused with a draw (`design-system.md` 1.4). Michael sees it in the design system page and prototypes; he has not decided it.
- **Team short codes stay as they are.** Michael: "I don't think we will be making the change to the short names. For Nottingham, Newcastle, Sunderland, etc. because those are just short names. And I'd like to keep that consistent." Audit T7 dropped. Affects: Summary and Player picks prototypes, roadmap Phase 3 (the "short display names" item is removed).
- **Truncated team names stay as they are.** Michael: "keep that Manchester one the same. We will not be making any changes there." Audit T6 dropped. Affects: Make Pick prototype, roadmap Phase 3 (no short-name field or map).
- **W4 Double-week fix: not merging, parked.** Michael: "I don't think we executed as I intended it to be. So we can actually scrap that. As a whole and get back to it, circle back at a later date." The branch `fix/double-week-admin-and-confirm` stays on GitHub unmerged, for reference; do not delete it. It contained (a) the admin pick editor showing both picks in a double week and letting the admin tick two teams, and (b) players choosing both double-week teams and confirming with one button, instead of "Play" using the double week immediately plus the system popup. Its backend half, `POST /pools/{pool_id}/double-weeks/picks` (play a double week and save both picks in one request; `backend/app/routers/double_week_router.py`, commit `7112c0d`, merged `e679b15`), is already live on prod. It is additive and unused by the shipped app, so it is harmless and left in place; whoever revisits double weeks should reuse or remove it. Affects: A6 (back to Not started), S1 (the branch's emoji fixes did not land), backlog "Double weeks: admin editing of double-week picks, and the player double-week flow".
- **W1 Brand direction: option B, deep purple and green.** Michael: "B". Purple is the brand colour in both light and dark themes; green is for actions and wins. Recommended by product-designer. Affects: colour tokens, app icon (S4), login mark (S5), one brand across themes (K1), all 5 prototypes.
- **W2 Icon set: Phosphor** (`phosphor-react-native`), plus three custom icons: double week, survivor (shield-heart), pick (crest-tick). Michael: "Phosphor". Recommended by product-designer. Affects: icon rules (S6), the `Icon` wrapper, S8, prototypes; needs a new native build for `react-native-svg` in Phase 3.
- **W3 Product name: "Survivor Pool", two words.** Michael: "Survivor Pool". Affects: wordmark, login mark (S5), app icon (S4), voice guide, share-invite message, store listings. The repo and code name `SurvivorPool` do not need to change.
- **The app must stop looking "AI coded" / "vibe coded" before the public launch.** Launch is "next year properly when the Premier League starts again, or the Irish Football League starts again for people who are not my friends" - the 2027-28 season. Target look: professional "but not over the top". Affects: the whole redesign (roadmap Phases 1-4).
- **No emoji anywhere** in the UI, copy or push notifications. Affects: S1, S3, S7, C2, push copy, any new branch (including `fix/double-week-admin-and-confirm`).
- **Icons stay and matter.** "An app with just texts is boring... the icons to the app are going to be very important. They just can't look AI generated, and they cannot be emojis." Hearts, lightning bolts and tab icons are good ideas. Never propose removing icons or text-only tabs. Affects: S6, S8, L2, the icon proposal, W2.
- **No system alerts to confirm actions.** Modern apps use toasts "or they have a little pop-up appear rather than a full-blown iPhone or Android alert"; the double-week "Play" popup "is just weird". Affects: audit section 3 (A1-A8), the toast and ConfirmSheet components (P11).
- **Design before build.** Design work is done by the product-designer agent and built by the frontend-engineer agent; nothing visual is built until Michael approves the prototypes. Michael will get prototypes of: Pool summary, Make Pick, Standings + Player picks, Sign in, and Create Pool. Affects: roadmap order (Phase 1 sign-off gates Phase 3).
- **Create Pool is in scope.** Michael called it "one of the worst screens that needs change". The designer's proposal (3 steps: competition, format, name; then a share-invite success screen) is the basis for the Create Pool prototype. It is a proposal until Michael approves the prototype. Affects: CP1-CP13.
- **Design audit accepted.** "The designer did some good work... everything else has been said is good." `internal-docs/design/audit-2026-12-12.md`: 95 findings (47 must / 44 should / 4 nice), including CP1-CP13 and the Icon proposal section. The brand and icon-set choices inside it are still open (W1, W2). Affects: `redesign-tracker.md`.
- **A product manager keeps the product record** (decisions, roadmap, redesign tracker, backlog in `internal-docs/product/`) and follows it through. Affects: this folder.

### 2026-11

- **Double weeks are for points-only pools, never lives pools.** Affects: pool creation, Make Pick, admin screens.
- **Per-player double-week allowances are set by the pool admin from Pool Members** (the admin edit member screen). Affects: AdminEditPicks, Info.
- **History tab hidden behind a feature flag** (`historyTab: false` in `src/config/features.js`), not deleted. Its views moved to Summary (by week) and Standings (by player).
- **Teams merged into Standings.**
- **Standings shown as a league table** (P/W/D/L).

### 2026-11-17

- **Forgot password can ship broken for now.** It returns 503 on prod until SMTP is configured; Michael: "not urgent". Plan: a domain plus an email provider (e.g. Resend) before the wider launch. Affects: roadmap Phase 4, C18.

### 2026-08-29

- **One admin per pool: `pool.created_by`**, checked from the JWT via `require_pool_admin` ("one admin is more than enough"). Historical pick corrections use reset-and-replay.
