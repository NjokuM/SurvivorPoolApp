# Redesign tracker

One row per finding in `internal-docs/design/audit-2026-12-12.md`, by ID. Severity: M must fix before launch, S should fix, N nice to have. Phase is when the fix is built (see `roadmap.md`); Phase 1 designs everything first. When a new audit appears, carry statuses over by ID.

_Last updated: 2026-12-13_

## Totals

| Status | Must | Should | Nice | Total |
|---|---|---|---|---|
| Not started | 43 | 44 | 4 | 91 |
| In progress | 2 | 0 | 0 | 2 |
| Done | 0 | 0 | 0 | 0 |
| Dropped | 2 | 0 | 0 | 2 |
| **All** | **47** | **44** | **4** | **95** |
| **Still to fix (all minus dropped)** | **45** | **44** | **4** | **93** |

Dropped 2026-12-12 by Michael: T6 (truncated team names stay) and T7 (three-letter codes stay). See `decisions.md`.

Two findings are in progress: S4 (new app icon on `feat/app-icon-ball-in-pool`, see the table) and S1, in part. The double-week fix (`fix/double-week-admin-and-confirm`) was parked unmerged on 2026-12-12 (`decisions.md`), so A6 is back to Not started and its emoji fixes (`e9a192d`, `969c3bc`) did not land on `main`. As of `main` at `e491d10` (2026-12-12), five ⚡ remain in app strings:

- `PoolDetailScreen.js:254` alert title `'⚡ Play a Double Week?'`
- `PoolDetailScreen.js:844` button `` `⚡ Confirm Second Pick: ${teamName}` ``
- `AdminEditPicksScreen.js:139` `⚡ Double Weeks`
- `AdminEditPicksScreen.js:200` `'⚡ Double week - saving replaces both picks'`
- `TeamPicksScreen.js:183` `{pick.is_double ? '⚡ ' : ''}` before the score

Result colours decided 2026-12-12 (win green, draw amber, loss red, waiting grey; double week moved to blue by the designer): affects S2, X2, E5. Design system, voice guide and Toast/ConfirmSheet spec written 2026-12-12 and waiting on Michael's review; no finding is marked fixed until it is built.

Unblocked 2026-12-12 by decisions W1-W3 (brand B, Phosphor, "Survivor Pool"): S4, S5, S6, K1. Their designs are now being written on `docs/design-system` (Phase 1); the findings stay Not started until the fix is built. S5's login mark decided 2026-12-13 (W9: new app icon artwork), so the Sign in prototype is unblocked.

## Copy (22)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| C1 | Result push notifications read like a debug message | M | Not started | 3 (backend) | - |
| C2 | Double-week push uses emoji and shorthand | M | Not started | 3 (backend) | - |
| C3 | Reminder pushes inconsistent, vague times | M | Not started | 3 (backend) | - |
| C4 | Help & FAQ wrong for points pools | M | Not started | 2 | - |
| C5 | Terms of Service is a placeholder | M | Not started | 4 (hosted page) | - |
| C6 | Raw server and network errors shown to users | M | Not started | 2 | Mapping in `voice.md` 6.2; needs the `apiService` error change (backlog) |
| C7 | Toasts use Title Case, "!", "Error", "Please" | M | Not started | 2 | - |
| C9 | One thing has several names (session code, standings...) | M | Not started | 2 | - |
| C10 | Mixed capitalisation | M | Not started | 2 | - |
| C11 | Dashes and dots as separators | M | Not started | 2 | - |
| C14 | Hard-coded wrong version number | M | Not started | 2 (no design needed) | - |
| C15 | Points pools show lives on Info | M | Not started | 2 (no design needed) | - |
| C8 | Developer words in admin and pick flows | S | Not started | 2 | - |
| C12 | Generic template copy on auth and onboarding | S | Not started | 3 | - |
| C13 | The user has several names | S | Not started | 2 | - |
| C16 | My Pools card says little | S | Not started | 3 | - |
| C17 | Contact Support rework | S | Not started | 2 | - |
| C18 | Password reset email is bare | S | Not started | 4 (with email provider) | - |
| C19 | Empty-state copy cheerful and generic | S | Not started | 2 | - |
| C21 | Double-week card repeats itself and wraps | S | Not started | 3 | - |
| C22 | Standings subtitle packs three instructions | S | Not started | 2 | - |
| C20 | Typed "..." in loading text | N | Not started | 2 | - |

## Symbols, icons, brand marks (8)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| S1 | ⚡ emoji in UI text | M | In progress | 2 (plain-text replacement), 3 (DoubleWeekTag icon) | Fixes on parked `fix/double-week-admin-and-confirm` (`e9a192d`, `969c3bc`) did not land on `main`; all 5 ⚡ listed above remain |
| S2 | ✓/✗ glyphs mixed with letters for results | M | Not started | 3 | Result colours decided 2026-12-12; ResultBadge specified in `design-system.md` |
| S4 | App icon looks AI-generated | M | In progress | 3 | W8 decided 2026-12-13: ball in a pool of crimson (supersedes the flat crest-tick). Built on `feat/app-icon-ball-in-pool` (`8d20874`), waiting on Michael's phone test; reaches users with the next store release. Still AI-generated, but meets the brief's rules (no text, one subject, full bleed, reads small); trade-off accepted knowingly |
| S5 | Login logo is clip art | M | Not started | 3 | W9 decided 2026-12-13: use the new app icon artwork (`assets/icon.png`). `design-system.md` 4.6 being updated on `feat/app-icon-ball-in-pool`; next the Sign in prototype, then the Phase 3 build |
| S3 | Typed bullet characters | S | Not started | 2 | - |
| S6 | No icon rules | S | Not started | 3 | Phosphor chosen; rules being written on `docs/design-system` |
| S8 | Every icon in the same pastel circle | S | Not started | 3 | - |
| S7 | Emoji in logs and comments | N | Not started | When files are touched | - |

## System alerts (8)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| A1 | Login errors use `alert()` | M | Not started | 2 | - |
| A2 | Success shown as a blocking alert | M | Not started | 2 | - |
| A3 | Validation errors in alerts | M | Not started | 2 | - |
| A4 | Server errors in alerts titled "Error" | M | Not started | 2 | - |
| A5 | Destructive confirmations use system alert; delete account asks twice | M | Not started | 2 | - |
| A8 | Help & FAQ and Terms are alerts | M | Not started | 2 | - |
| A6 | Double-week on/off asks for confirmation | S | Not started | 1 (design), 3 (build) | To be designed in the Make Pick prototype. First attempt on `fix/double-week-admin-and-confirm` parked unmerged 2026-12-12 |
| A7 | Contact Support is a three-option alert | S | Not started | 2 | - |

## Type (8)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| T1 | No type scale | M | Not started | 3 | - |
| T2 | 6-point text on Make Pick ribbons | M | Not started | 3 | - |
| T6 | Truncated team names make clubs ambiguous | M | Dropped (Michael 2026-12-12) | - | "keep that Manchester one the same" |
| T7 | Three-letter codes as main label in Summary | M | Dropped (Michael 2026-12-12) | - | Short codes stay, for consistency |
| T8 | Placeholder text letter-spaced and cut off | M | Not started | 3 | - |
| T3 | Wide letter spacing | S | Not started | 3 | - |
| T4 | Big-number-over-tiny-caps tile everywhere | S | Not started | 3 | - |
| T5 | Numbers don't line up in tables | S | Not started | 3 | - |

## Spacing and alignment (7)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| L1 | Admin edit picks has no side padding | M | Not started | 3 | - |
| L2 | Pool tabs overflow | M | Not started | 3 | - |
| L4 | Badges collide on Make Pick tiles | M | Not started | 3 | - |
| L5 | No spacing or radius scale | M | Not started | 3 | - |
| L3 | Login scrolls under the status bar | S | Not started | 3 | - |
| L6 | Player picks rows ragged | S | Not started | 3 | - |
| L7 | 69 inline styles | S | Not started | 3 | - |

## Colour (7)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| K1 | Light and dark themes look like two brands | M | Not started | 3 | Brand B: purple in both themes; tokens being written on `docs/design-system` |
| K4 | Alpha suffixes glued onto colour strings | M | Not started | 3 | - |
| K2 | Too many accent hues | S | Not started | 3 | - |
| K3 | Points badge uses lives colours | S | Not started | 3 | - |
| K5 | Hard-coded colours | S | Not started | 3 | - |
| K6 | Disabled states look like faded colours | S | Not started | 3 | - |
| K7 | Dark mode gaps (not yet seen on screen) | S | Not started | 3 | Needs dark mode screenshots; `userInterfaceStyle` must become "automatic" (backlog) |

## Components and hierarchy (11)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| P1 | No shared components | M | Not started | 3 | - |
| P2 | Everything is a card | M | Not started | 3 | - |
| P3 | Five header styles | M | Not started | 3 | - |
| P11 | Toasts use the library default | M | Not started | 2 | Spec written (`specs/toast-and-confirm-sheet.md`), waiting on Michael |
| P4 | Pool Summary has no main message | S | Not started | 3 | - |
| P5 | Make Pick grid busy, shows started teams | S | Not started | 3 | - |
| P6 | Three different segmented controls | S | Not started | 3 | - |
| P7 | Log out styled as destructive | S | Not started | 3 | - |
| P8 | Auth screen mixes concerns (theme toggle) | S | Not started | 3 | - |
| P9 | Ties look like a clear ranking | S | Not started | 3 | W5 decided 2026-12-13: points, GD, goals scored, then "=1". Needs backend tiebreak (Phase 2) and app using backend rank (Phase 3) |
| P10 | Archived pool card repeats itself | N | Not started | 3 | - |

## States (6)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| E1 | Pool load failure is silent | M | Not started | 3 | - |
| E2 | My Pools turns failures into "No Pools Yet" | M | Not started | 3 | - |
| E3 | Spinners instead of skeletons | S | Not started | 3 | - |
| E4 | Empty states missing inside pools | S | Not started | 3 | - |
| E5 | Pending results show as dashes | S | Not started | 3 | Waiting state is grey (decided 2026-12-12) |
| E6 | No pressed state | S | Not started | 3 | - |

## Accessibility (5)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| X1 | No accessibility labels anywhere | M | Not started | 3 | - |
| X2 | Colour alone shows results | S | Not started | 3 | - |
| X3 | Small touch targets | S | Not started | 3 | - |
| X4 | Large text sizes not handled | S | Not started | 3 | - |
| X5 | Low contrast | S | Not started | 3 | - |

## Create Pool (13)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| CP1 | Game format badly named and explained | M | Not started | 3 | - |
| CP2 | Order is backwards (format comes fourth) | M | Not started | 3 | - |
| CP3 | Competition list not fit for strangers (test leagues, wrong crests) | M | Not started | 3 | Needs prod data cleanup; which leagues (W6) |
| CP4 | Settings are raw counters with no context | M | Not started | 3 | - |
| CP5 | Validation done in toasts | M | Not started | 3 | - |
| CP6 | No way to share the invite after creating | M | Not started | 3 | - |
| CP10 | Broken placeholder spacing | M | Not started | 3 | - |
| CP7 | Join and Create share one screen | S | Not started | 3 | - |
| CP8 | One long card with a hero circle | S | Not started | 3 | - |
| CP9 | Rules preview repeats the form in six colours | S | Not started | 3 | - |
| CP11 | Steppers inconsistent | S | Not started | 3 | - |
| CP12 | Header pinned, form scrolls under it | S | Not started | 3 | - |
| CP13 | "Create Another Pool" in the success modal | N | Not started | 3 | - |
