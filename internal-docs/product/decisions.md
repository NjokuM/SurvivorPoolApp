# Product decisions

Every product decision, newest first. Never delete a decided entry: if one is reversed, mark it "Superseded by YYYY-MM-DD" and add the new one above it.

_Last updated: 2026-12-12_

---

## Waiting on Michael

Most blocking first.

| # | Question | Options | Recommendation | Asked | Blocks |
|---|---|---|---|---|---|
| W1 | Brand direction | A pitch green, neutral base / **B deep purple + green** / C monochrome with a green signal (audit, "Brand direction") | B (product-designer): evolves the current palette, gives the app icon and login a colour, fixes K1 | 2026-12-12 | All of Phase 1: colour tokens, app icon, all 5 prototypes |
| W2 | Icon set | **Phosphor** (`phosphor-react-native`) / keep Ionicons | Phosphor (product-designer): fill/regular weights express state, duotone replaces pastel circles, football glyphs, same on iOS and Android. Cost 1-2 days frontend + a new native build (needed anyway) | 2026-12-12 | Icon rules in the design system, the `Icon` wrapper, the 3 custom icons, prototypes |
| W3 | Product name spelling | "Survivor Pool" / "SurvivorPool" | None made yet. Note half the pools are points pools, so the name is checked against that too | 2026-12-12 | Wordmark, login mark (S5), app icon (S4), share-invite message, store listing |
| W4 | Phone-test the double-week fix | Test build already made from `fix/double-week-admin-and-confirm` | Test, then merge. Before merging, strip the new emoji and Title Case toasts the branch adds (see note below) | 2026-12-12 (branch waiting since 2026-11-28) | Admins seeing/editing both double-week picks; players confirming both teams with one button. The backend half is already live |
| W5 | How ties show in standings (audit P9) | Show "=1" for equal rows / state the tiebreak in a footnote / other | None yet. Needed before the Standings prototype is final, not before | 2026-12-12 | Standings prototype, P9 |
| W6 | Which "Irish league" is the launch target | League of Ireland (season runs Feb-Nov, so the 2027 season starts before the redesign is ready) / NIFL Premiership (Aug-May, same calendar as the Premier League) | Treat August 2027 as the launch for both; Irish pools join when their next season starts. Not urgent | Raised by product-manager 2026-12-12 | Which competitions are curated for launch (CP3), store listing wording |

Note on W4: the branch (last commit 2026-11-28) removes the "Play a Double Week?" system alert, which matches the toasts decision, but it adds new emoji and toast copy that the 2026-12-12 decisions rule out, e.g. "⚡ Double Week locked in!", "⚡ Confirm Double Week: {names}", "⚡ Uses one of {user}'s double weeks". Recommendation: a small copy pass on the same branch (plain text, sentence case, no "!") before merging, so the app doesn't ship more emoji. The full DoubleWeekTag icon comes later with the redesign.

---

## Decided

### 2026-12-12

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
