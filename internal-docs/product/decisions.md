# Product decisions

Every product decision, newest first. Never delete a decided entry: if one is reversed, mark it "Superseded by YYYY-MM-DD" and add the new one above it.

_Last updated: 2026-12-13_

---

## Waiting on Michael

Most blocking first.

| # | Question | Options | Recommendation | Asked | Blocks |
|---|---|---|---|---|---|
| W7 | One password rule. Today signup accepts 6 characters, reset and change need 8, and change password also needs upper case, lower case and a number (checked only in the app) | (a) At least 8 characters everywhere, no other rules / (b) keep today's rules / (c) 8 characters plus the upper, lower and number rules everywhere | (a), recommended by product-designer. If agreed: existing accounts with 6-7 character passwords must keep signing in (only new passwords are checked), and older app versions still allow 6-7 characters at signup, so check what they show when the backend rejects one | Raised by product-designer 2026-12-12 | Field helper and error copy in `voice.md` (written assuming (a)), Sign in prototype, auth copy in Phase 2; backend signup change (tests required) |
| W5 | How ties show in standings (audit P9) | "=1" in the rank column for equal rows (and "=2nd" in sentences) / state the tiebreak in a footnote / other. Also: is there a tiebreak rule at all, and what is it | "=1", proposed by product-designer (`design-system.md` section 9; ranks become plain numbers, no gold/silver/bronze). Michael still needs to confirm the tiebreak rule, if any | 2026-12-12, updated 2026-12-13 | Standings prototype, P9 |
| W6 | Which "Irish league" is the launch target | League of Ireland (season runs Feb-Nov, so the 2027 season starts before the redesign is ready) / NIFL Premiership (Aug-May, same calendar as the Premier League) | Treat August 2027 as the launch for both; Irish pools join when their next season starts. Not urgent | Raised by product-manager 2026-12-12 | Which competitions are curated for launch (CP3), store listing wording |

---

## Decided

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
