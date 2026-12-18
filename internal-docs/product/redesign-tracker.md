# Redesign tracker

One row per finding in `internal-docs/design/audit-2026-12-12.md`, by ID. Severity: M must fix before launch, S should fix, N nice to have. Phase is when the fix is built (see `roadmap.md`); Phase 1 designs everything first. When a new audit appears, carry statuses over by ID.

_Last updated: 2026-12-17_

## Totals

| Status | Must | Should | Nice | Total |
|---|---|---|---|---|
| Not started | 12 | 21 | 3 | 36 |
| In progress | 13 | 9 | 0 | 22 |
| Done on branch, not shipped | 20 | 14 | 1 | 35 |
| Done (shipped) | 0 | 0 | 0 | 0 |
| Dropped | 2 | 0 | 0 | 2 |
| **All** | **47** | **44** | **4** | **95** |
| **Still to build (not started + in progress)** | **25** | **30** | **3** | **58** |
| **Not yet shipped (all minus dropped)** | **45** | **44** | **4** | **93** |

"Done on branch, not shipped" means built and committed on `feat/redesign-foundation`, not merged to `main`. Under Michael's standing rule of 2026-12-13 ("do not merge anything to main"), none of it reaches users until he decides the redesign ships (`decisions.md` W10). Phase numbers below follow `roadmap.md`: Phase 2 is the foundation (done on branch), Phase 3 is now 3a (core screens, before the go/no-go) and 3b (the rest, after a "go").

Updated 2026-12-17 by product-designer from a code read of `feat/redesign-foundation` at `243e44b` (pool screens, Player picks, Admin edit picks, Create pool, My pools rebuilt): statuses only, no screenshots. Earlier: updated 2026-12-13 for the foundation work on `feat/redesign-foundation` (`4f7bec6`..`465fc7f`, guard script `0f9cf02`) and the new icon merged into it (`a36dc22`). All 31 system alerts are gone from the branch. Symbols still left on the branch: ⚡ at `TeamPicksScreen.js:183`, ✓/✗ at `PlayerPicksScreen.js:34` and `TeamPicksScreen.js:192`, dot placeholders at `ForgotPasswordScreen.js:126,130`. On `main` (`187e069`, unchanged) all five original ⚡ remain.

Dropped 2026-12-12 by Michael: T6 (truncated team names stay) and T7 (three-letter codes stay). Result colours decided 2026-12-12 (win green, draw amber, loss red, waiting grey; double week blue, the designer's choice): affects S2, X2, E5. Prototype review 2026-12-13: rank as position only, fixed column grids, 28pt icon slot, row padding (T5, L6, L1); crests in the prototype are stand-ins (CP3); Make Pick keeps the list (P5); Create Pool starts on Points (CP1); teams never show "=" (P9).

## Copy (22)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| C1 | Result push notifications read like a debug message | M | Not started | 3 (backend) | - |
| C2 | Double-week push uses emoji and shorthand | M | Not started | 3 (backend) | - |
| C3 | Reminder pushes inconsistent, vague times | M | Not started | 3 (backend) | - |
| C4 | Help & FAQ wrong for points pools | M | Not started | 2 | - |
| C5 | Terms of Service is a placeholder | M | Not started | 4 (hosted page) | - |
| C6 | Raw server and network errors shown to users | M | In progress | 2 | `describeError` mapping (`d8a6fcf`) used on Login, Change password, Edit profile, Join/Create, Admin picks. Left: Signup, Forgot password, Team picks still show `err.message` |
| C7 | Toasts use Title Case, "!", "Error", "Please" | M | In progress | 2 | New toast copy on the screens touched by the alert work. Rest in the copy pass |
| C9 | One thing has several names (session code, standings...) | M | In progress | 2 | Rebuilt screens use Invite code / Table / Pick / Admin. Old Profile, Signup, Forgot password still to do |
| C10 | Mixed capitalisation | M | In progress | 2 | Sentence case on rebuilt screens. Left: Profile, Signup, Forgot password, Archived pools, Team picks |
| C11 | Dashes and dots as separators | M | Not started | 2 | - |
| C14 | Hard-coded wrong version number | M | Not started | 2 (no design needed) | Still "Survivor Pool v1.0.2" at `ProfileScreen.js:362` on the branch |
| C15 | Points pools show lives on Info | M | Done on branch, not shipped | 2 (no design needed) | Info tab hides lives in points pools (rebuild, checked 2026-12-17) |
| C8 | Developer words in admin and pick flows | S | In progress | 2 | Admin toast and info copy rewritten (`4ec954b`). Left: "pool default" and "member" in `AdminEditPicksScreen.js` |
| C12 | Generic template copy on auth and onboarding | S | Not started | 3 | - |
| C13 | The user has several names | S | Not started | 2 | - |
| C16 | My Pools card says little | S | Not started | 3 | - |
| C17 | Contact Support rework | S | Done on branch, not shipped | 2 | Mail composer with one template, copy-address fallback (`cf24f66`) |
| C18 | Password reset email is bare | S | Not started | 4 (with email provider) | - |
| C19 | Empty-state copy cheerful and generic | S | In progress | 2 | EmptyState presets rewritten. Left: "No Archived Pools" in `ArchivedPoolsScreen.js` |
| C21 | Double-week card repeats itself and wraps | S | Done on branch, not shipped | 3 | Double-week toggle card with count and info button (`PickTab.js`) |
| C22 | Standings subtitle packs three instructions | S | Done on branch, not shipped | 2 | Table: player count above, footnote below (`TableTab.js`) |
| C20 | Typed "..." in loading text | N | Not started | 2 | - |

## Symbols, icons, brand marks (8)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| S1 | ⚡ emoji in UI text | M | In progress | 2 (plain-text replacement), 3 (DoubleWeekTag icon) | Only `TeamPicksScreen.js:185` `{pick.is_double ? '⚡ ' : ''}` left |
| S2 | ✓/✗ glyphs mixed with letters for results | M | In progress | 3 | Player picks uses ResultBadge. Only `TeamPicksScreen.js:194` (✓/✗) left |
| S4 | App icon looks AI-generated | M | Done on branch, not shipped | 3 | W8. `8d20874` on `feat/app-icon-ball-in-pool`, merged into `feat/redesign-foundation` (`a36dc22`), not `main`. In the combined phone build for Michael. Still AI-generated, but meets the brief (no text, one subject, full bleed, reads small); trade-off accepted knowingly |
| S5 | Login logo is clip art | M | Not started | 3 | W9 decided 2026-12-13: use the new app icon artwork (`assets/icon.png`). `design-system.md` 4.6 being updated on `feat/app-icon-ball-in-pool`; next the Sign in prototype, then the Phase 3 build |
| S3 | Typed bullet characters | S | In progress | 2 | " • " separators now commas, password placeholder dots gone on touched screens (`465fc7f`). Left: dot placeholders in `ForgotPasswordScreen.js:126,130` |
| S6 | No icon rules | S | In progress | 3 | `Icon` wrapper with Phosphor and the 3 custom icons (`fa1e4ba`); rules in `design-system.md` 4 |
| S8 | Every icon in the same pastel circle | S | Not started | 3 | - |
| S7 | Emoji in logs and comments | N | Not started | When files are touched | - |

## System alerts (8)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| A1 | Login errors use `alert()` | M | Done on branch, not shipped | 2 | Inline form error on Sign in (`d7f71cb`) |
| A2 | Success shown as a blocking alert | M | Done on branch, not shipped | 2 | Success toasts via the toast helper (`7c72042`, screen commits `d7f71cb`..`dcff001`) |
| A3 | Validation errors in alerts | M | Done on branch, not shipped | 2 | Field errors under inputs: Change password, Edit profile, Join/Create (`f07c098`, `bbe0f5d`, `0b7c563`) |
| A4 | Server errors in alerts titled "Error" | M | Done on branch, not shipped | 2 | Mapped error toasts and load error states via `describeError` (`d8a6fcf`, `bbe0f5d`, `dcff001`) |
| A5 | Destructive confirmations use system alert; delete account asks twice | M | Done on branch, not shipped | 2 | ConfirmSheet for leave/delete pool; delete account is one sheet with type-to-confirm (`ff1085b`, `cf24f66`) |
| A8 | Help & FAQ and Terms are alerts | M | Done on branch, not shipped | 2 | Help opens the hosted support page until the Help screen ships; Terms hidden behind `FEATURES.termsOfUse` until the hosted page exists (`cf24f66`) |
| A6 | Double-week on/off asks for confirmation | S | Done on branch, not shipped | 1 (design), 3 (build) | Turns on and off straight away with an Undo toast, per toast spec 5.6 (`ff1085b`). The wider double-week flow is still to be designed with Michael (backlog, W4) |
| A7 | Contact Support is a three-option alert | S | Done on branch, not shipped | 2 | Email support opens the mail composer with one template; copy-address toast if no mail app (`cf24f66`) |

## Type (8)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| T1 | No type scale | M | In progress | 3 | Type styles in the tokens (`4f7bec6`); applied in the rebuilds |
| T2 | 6-point text on Make Pick ribbons | M | Done on branch, not shipped | 3 | Make Pick ribbons gone with the match-list rebuild |
| T6 | Truncated team names make clubs ambiguous | M | Dropped (Michael 2026-12-12) | - | "keep that Manchester one the same" |
| T7 | Three-letter codes as main label in Summary | M | Dropped (Michael 2026-12-12) | - | Short codes stay, for consistency |
| T8 | Placeholder text letter-spaced and cut off | M | Not started | 3 | - |
| T3 | Wide letter spacing | S | Not started | 3 | - |
| T4 | Big-number-over-tiny-caps tile everywhere | S | Not started | 3 | - |
| T5 | Numbers don't line up in tables | S | Done on branch, not shipped | 3a | Fixed column grid in `TableRow.js` (layout.table tokens) |

## Spacing and alignment (7)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| L1 | Admin edit picks has no side padding | M | Done on branch, not shipped | 3 | Admin edit picks rebuilt on the gutter (`4ec954b`) |
| L2 | Pool tabs overflow | M | Done on branch, not shipped | 3 | PoolTabBar with four tabs |
| L4 | Badges collide on Make Pick tiles | M | Done on branch, not shipped | 3 | Make Pick is a match list; no tile badges |
| L5 | No spacing or radius scale | M | In progress | 3 | Spacing and radius scales in the tokens (`4f7bec6`); applied in the rebuilds |
| L3 | Login scrolls under the status bar | S | Not started | 3 | - |
| L6 | Player picks rows ragged | S | Done on branch, not shipped | 3 | Player picks rebuilt with a fixed gameweek column |
| L7 | 69 inline styles | S | Not started | 3 | - |

## Colour (7)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| K1 | Light and dark themes look like two brands | M | In progress | 3 | Tokens for both themes and ThemeProvider (`4f7bec6`); screens adopt them in the Phase 3a rebuilds |
| K4 | Alpha suffixes glued onto colour strings | M | In progress | 3 | Guard script fails on alpha strings (`0f9cf02`); Profile switches fixed (`465fc7f`). Legacy style files still flagged until rebuilt |
| K2 | Too many accent hues | S | Not started | 3 | - |
| K3 | Points badge uses lives colours | S | Not started | 3 | - |
| K5 | Hard-coded colours | S | Not started | 3 | - |
| K6 | Disabled states look like faded colours | S | Not started | 3 | - |
| K7 | Dark mode gaps (not yet seen on screen) | S | Not started | 3 | Needs dark mode screenshots; `userInterfaceStyle` must become "automatic" (backlog) |

## Components and hierarchy (11)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| P1 | No shared components | M | In progress | 3 | Button, TextField, InlineError, ConfirmSheet built (`7c72042`); the rest being built by frontend-engineer from 2026-12-13 |
| P2 | Everything is a card | M | Not started | 3 | - |
| P3 | Five header styles | M | In progress | 3 | ScreenHeader on rebuilt screens. Old screens keep their own headers |
| P11 | Toasts use the library default | M | Done on branch, not shipped | 2 | Dark toast chip with success, error, info and undo helpers (`7c72042`) |
| P4 | Pool Summary has no main message | S | Done on branch, not shipped | 3 | Summary hero leads with this gameweek |
| P5 | Make Pick grid busy, shows started teams | S | Done on branch, not shipped | 3a | Match list grouped by day |
| P6 | Three different segmented controls | S | In progress | 3 | SegmentedControl on Table. Old Profile theme toggle still to do |
| P7 | Log out styled as destructive | S | Not started | 3 | - |
| P8 | Auth screen mixes concerns (theme toggle) | S | Not started | 3 | - |
| P9 | Ties look like a clear ranking | S | Done on branch, not shipped | 3 | Table shows backend rank with "=" for players; teams never "=" |
| P10 | Archived pool card repeats itself | N | Not started | 3 | - |

## States (6)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| E1 | Pool load failure is silent | M | Done on branch, not shipped | 3 | Pool screen error, offline and not-found states |
| E2 | My Pools turns failures into "No Pools Yet" | M | Done on branch, not shipped | 3 | My pools error state (`243e44b`) |
| E3 | Spinners instead of skeletons | S | In progress | 3 | Skeletons on pool and My pools screens. Spinners left: Admin edit picks, Team picks, auth screens |
| E4 | Empty states missing inside pools | S | Not started | 3 | - |
| E5 | Pending results show as dashes | S | In progress | 3 | Waiting state on rebuilt screens. Left: "-" in `TeamPicksScreen.js:194` |
| E6 | No pressed state | S | Not started | 3 | - |

## Accessibility (5)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| X1 | No accessibility labels anywhere | M | In progress | 3 | Labels on rebuilt screens and components. Old screens still to do |
| X2 | Colour alone shows results | S | Not started | 3 | - |
| X3 | Small touch targets | S | Not started | 3 | - |
| X4 | Large text sizes not handled | S | In progress | 3 | Rebuilt rows stack above 1.3x (layout.table.stackAbove). Old screens still to do |
| X5 | Low contrast | S | Not started | 3 | - |

## Create Pool (13)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| CP1 | Game format badly named and explained | M | Done on branch, not shipped | 3a | Format step: Points / Survivor cards, Points first |
| CP2 | Order is backwards (format comes fourth) | M | Done on branch, not shipped | 3 | Competition, format, name |
| CP3 | Competition list not fit for strangers (test leagues, wrong crests) | M | Not started | 3 | Needs prod data cleanup; which leagues (W6) |
| CP4 | Settings are raw counters with no context | M | Done on branch, not shipped | 3 | StepperRow with helper and info button |
| CP5 | Validation done in toasts | M | Done on branch, not shipped | 3 | On the current screen: Join/Create disabled until valid, errors under fields (`0b7c563`). The Phase 3a Create Pool rebuild keeps this |
| CP6 | No way to share the invite after creating | M | Done on branch, not shipped | 3 | Share invite, Copy code, Go to pool |
| CP10 | Broken placeholder spacing | M | Not started | 3 | - |
| CP7 | Join and Create share one screen | S | Done on branch, not shipped | 3 | New pool chooser, separate Join screen |
| CP8 | One long card with a hero circle | S | Done on branch, not shipped | 3 | StepLayout steps |
| CP9 | Rules preview repeats the form in six colours | S | Done on branch, not shipped | 3 | Rules as list rows |
| CP11 | Steppers inconsistent | S | In progress | 3 | StepperRow in Create pool and Admin edit picks. Info tab admin stepper is still its own |
| CP12 | Header pinned, form scrolls under it | S | Done on branch, not shipped | 3 | StepLayout |
| CP13 | "Create Another Pool" in the success modal | N | Done on branch, not shipped | 3 | Removed |
