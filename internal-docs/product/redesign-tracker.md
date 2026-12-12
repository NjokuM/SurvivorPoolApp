# Redesign tracker

One row per finding in `internal-docs/design/audit-2026-12-12.md`, by ID. Severity: M must fix before launch, S should fix, N nice to have. Phase is when the fix is built (see `roadmap.md`); Phase 1 designs everything first. When a new audit appears, carry statuses over by ID.

_Last updated: 2026-12-12_

## Totals

| Status | Must | Should | Nice | Total |
|---|---|---|---|---|
| Not started | 47 | 43 | 4 | 94 |
| In progress | 0 | 1 | 0 | 1 |
| Done | 0 | 0 | 0 | 0 |
| **All** | **47** | **44** | **4** | **95** |

The only finding in progress is A6, on `fix/double-week-admin-and-confirm` (waiting for Michael's phone test). That branch also adds new ⚡ emoji and "!" toasts, which goes against S1 and C7. Remove them before it merges.

## Copy (22)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| C1 | Result push notifications read like a debug message | M | Not started | 3 (backend) | - |
| C2 | Double-week push uses emoji and shorthand | M | Not started | 3 (backend) | - |
| C3 | Reminder pushes inconsistent, vague times | M | Not started | 3 (backend) | - |
| C4 | Help & FAQ wrong for points pools | M | Not started | 2 | - |
| C5 | Terms of Service is a placeholder | M | Not started | 4 (hosted page) | - |
| C6 | Raw server and network errors shown to users | M | Not started | 2 | - |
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
| S1 | ⚡ emoji in UI text | M | Not started | 2 (text), 3 (DoubleWeekTag icon) | - |
| S2 | ✓/✗ glyphs mixed with letters for results | M | Not started | 3 | - |
| S4 | App icon looks AI-generated | M | Not started | 3 | Blocked on W1, W3 |
| S5 | Login logo is clip art | M | Not started | 3 | Blocked on W1, W3 |
| S3 | Typed bullet characters | S | Not started | 2 | - |
| S6 | No icon rules | S | Not started | 3 | Blocked on W2 |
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
| A6 | Double-week on/off asks for confirmation | S | In progress | 0 | `fix/double-week-admin-and-confirm` (alert removed; waiting on phone test, W4) |
| A7 | Contact Support is a three-option alert | S | Not started | 2 | - |

## Type (8)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| T1 | No type scale | M | Not started | 3 | - |
| T2 | 6-point text on Make Pick ribbons | M | Not started | 3 | - |
| T6 | Truncated team names make clubs ambiguous | M | Not started | 3 | Needs a short-name field or map |
| T7 | Three-letter codes as main label in Summary | M | Not started | 3 | - |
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
| K1 | Light and dark themes look like two brands | M | Not started | 3 | Blocked on W1 |
| K4 | Alpha suffixes glued onto colour strings | M | Not started | 3 | - |
| K2 | Too many accent hues | S | Not started | 3 | - |
| K3 | Points badge uses lives colours | S | Not started | 3 | - |
| K5 | Hard-coded colours | S | Not started | 3 | - |
| K6 | Disabled states look like faded colours | S | Not started | 3 | - |
| K7 | Dark mode gaps (not yet seen on screen) | S | Not started | 3 | Needs dark mode screenshots |

## Components and hierarchy (11)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| P1 | No shared components | M | Not started | 3 | - |
| P2 | Everything is a card | M | Not started | 3 | - |
| P3 | Five header styles | M | Not started | 3 | - |
| P11 | Toasts use the library default | M | Not started | 2 | - |
| P4 | Pool Summary has no main message | S | Not started | 3 | - |
| P5 | Make Pick grid busy, shows started teams | S | Not started | 3 | - |
| P6 | Three different segmented controls | S | Not started | 3 | - |
| P7 | Log out styled as destructive | S | Not started | 3 | - |
| P8 | Auth screen mixes concerns (theme toggle) | S | Not started | 3 | - |
| P9 | Ties look like a clear ranking | S | Not started | 3 | Blocked on W5 |
| P10 | Archived pool card repeats itself | N | Not started | 3 | - |

## States (6)

| ID | Finding | Sev | Status | Phase | Fix |
|---|---|---|---|---|---|
| E1 | Pool load failure is silent | M | Not started | 3 | - |
| E2 | My Pools turns failures into "No Pools Yet" | M | Not started | 3 | - |
| E3 | Spinners instead of skeletons | S | Not started | 3 | - |
| E4 | Empty states missing inside pools | S | Not started | 3 | - |
| E5 | Pending results show as dashes | S | Not started | 3 | - |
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
