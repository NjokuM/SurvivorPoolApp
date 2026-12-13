# Screen spec: Create Pool (3 steps and the success screen)

Prototype 5 of 5. Written 2026-12-13 for Michael's prototype review; nothing is built until he signs off. The structure is the audit's proposal (`audit-2026-12-12.md`, "Create Pool"), which Michael accepted as the basis; this spec makes it drawable.

- **Sources:** `design-system.md` (tokens, 3.4 "each Create Pool step fits an SE without scrolling", 7.2 Button, 7.3 IconButton, 7.4 TextField, 7.5 ListGroup/ListRow, 7.16 EmptyState, 7.17 Skeletons, 4.5 custom icons), `voice.md` (2, 5, 6.1, 7, "Create Pool (CP)" table), `product/decisions.md` (Create Pool in scope, double weeks points-only, W6 open).
- **Fixes:** CP1 to CP13, C9 ("Invite code"), C16 (no generated "{name} survivor pool" description), T8/CP10 (letter-spaced placeholder), S8/CP9 (rainbow rules preview), A3/CP5 (validation toasts).
- **Today:** `JoinCreatePoolScreen.js`; screenshots `60`, `61`, `90` to `98`.
- **Logic kept from today:** `getPickLimits` per competition (`min_max_picks_per_team`, `default_max_picks_per_team`), suggested double weeks (only for a full season, gap 1 to 5), lives 1 to 5, times per team min to 5, double weeks 0 to 5, double weeks only in points pools, the create request fields (`has_lives`, `total_lives`, `max_picks_per_team`, `double_weeks`). Description is no longer sent.

## 1. Flow

```
New pool tab (chooser) ──> Create a pool
   Step 1 Competition ──(tap a row)──> Step 2 Format ──Continue──> Step 3 Name and rules ──Create pool──> Success
                                                                                                     ├─ Share invite (native share sheet)
                                                                                                     ├─ Copy code (toast)
                                                                                                     └─ Go to pool (Pool summary)
```

- Back on any step returns to the previous one with every answer kept. Back on step 1 returns to the chooser and discards the flow.
- Switching bottom tabs mid-flow keeps the flow where it was until the user comes back.
- Success replaces the flow (no back to step 3). Its only exits are its three actions; "Go to pool" resets the New pool tab to the chooser.

## 2. Prototype frames

375 x 667 (SE) light and dark for every step; step 2 and success also at 393 x 852. Scenario: **Joku** creating **"Five-a-side lads"** on Sunday 13 December 2026 (Premier League at Gameweek 15). A second run picks the League of Ireland Premier Division (season not started) to show the full-season defaults.

## 3. Entry: New pool chooser (minimal, for the prototype)

Bottom tab "New pool" (`PlusCircleIcon`, fill when active). `ScreenHeader` large: title "New pool". Then a `ListGroup` with two rows (height 64, chevron, leading icon `md` 24 regular `textSecondary`, bare):
- `TicketIcon` / "Join a pool" / "Enter an invite code from a friend"
- `CrestTickIcon` / "Create a pool" / "Pick a competition, set the rules, invite friends"

Join a pool is out of scope here (static placeholder).

## 4. Shared step chrome

Every step uses the same frame so the flow feels like one thing.

| Element | Spec |
|---|---|
| Header bar | 44pt on `bg`. Left: `IconButton` `CaretLeftIcon` regular 24 `textPrimary`, label "Back". Centre: "Step 1 of 3" in `footnote` `textSecondary`. No title in the bar |
| Progress bar | Directly under the header, inset 16 each side, height 4, `radius.full`. Track `surfaceSunken`, fill `brandText`, width 1/3, 2/3, 3/3. Animates width `motion.base` between steps |
| Step title | `space.lg` below the bar: `title2` `textPrimary`, left at the gutter, max 2 lines |
| Content | `space.lg` below the title |
| Bottom bar (steps 2 and 3) | Sticky, `surfaceRaised` + `elevation.raised`, padding `space.md` top, 16 sides, `space.md` + safe area bottom. `Button` `primary` `large` full width. Rises with the keyboard on step 3 |

Bottom tab bar is hidden during the flow (pushed screens), so the steps get the full height.

Vertical budget on SE: safe area 20 + header 44 + bar 4 + 16 + title 28 + 16 = 128 above the content; bottom bar 76. Content area: 667 − 128 − 76 = 463pt.

## 5. Step 1: Which competition?

### Layout

- Title: "Which competition?"
- `ListGroup` (no header), one row per supported competition, height 64:
  - Leading: competition logo 32 (real crest image; missing: `SoccerBallIcon` regular 32 `textTertiary`). No container behind it.
  - Title: competition name, `body` `textPrimary`, up to 2 lines.
  - Subtitle: "{country or league} · {status}" in `subhead` `textSecondary`. Status: "Gameweek 15 of 38" when the season is running, "Starts Fri 19 Feb" when it hasn't started.
  - Trailing: `CaretRightIcon` regular 16 `textTertiary`. If this competition was already chosen (user came back), `CheckCircleIcon` fill 20 `brandText` instead, row title `bodyStrong`.
  - Pressed: `pressed` overlay. Tapping a row selects it and goes to step 2 immediately (no Continue button on this step).
- Search field (`TextField` with `MagnifyingGlassIcon` leading, placeholder "Search competitions") above the list only when there are more than 8 competitions. Not shown in the prototype.
- No bottom bar on this step.

### States

| State | What shows |
|---|---|
| Loading | `ListGroup` with 3 skeleton rows: 32 circle, 140 x 16 bar, 100 x 12 bar. |
| Loaded | List. |
| Load failed | `EmptyState` `inline` in place of the list: `WarningCircleIcon` duotone 32 (second tone `warning`), "Couldn't load competitions", "Check your connection and try again.", `Button` `secondary` medium "Try again" (inline variant allows one action). Never a silently empty list (CP3). |
| No competitions open | `EmptyState` `inline`: `SoccerBallIcon` duotone 32, "No competitions are open right now", "New seasons appear here before they start." |
| Search, no results | "No competitions match “{query}”" / "Check the spelling, or clear the search." / text action "Clear search". |

## 6. Step 2: How do you want to play?

### Layout

- Title: "How do you want to play?"
- Two **option cards**, stacked, `space.md` apart, full content width:
  - Container: `surface`, `radius.lg`, padding `space.lg`. Unselected: 1pt `borderStrong`. Selected: 2pt `brandText` border and `brandSubtle` fill. Border width change is absorbed by padding (padding 15 when selected) so nothing moves.
  - Layout: a row. Left: icon 48 `duotone`. Right of it (`space.md` gap), a text column. Top-right corner: the radio.
  - Icon: Points `TrophyIcon` duotone (stroke `textSecondary`, second tone `brand`); Survivor custom `ShieldHeartIcon` duotone (`lives`).
  - Title: `title3` `textPrimary`.
  - Body: `subhead` `textSecondary`.
  - Example: `space.sm` below the body, `footnote` `textSecondary`.
  - Radio (24, `space.sm` from the card edge): selected `CheckCircleIcon` fill 24 `brandText`; unselected `CircleIcon` regular 24 `textTertiary` (add `radioOff` = `CircleIcon` to the icon inventory).
  - Whole card is one pressable, role `radio`, `accessibilityState.checked`.
- Order: Points first, then Survivor.
- **Default: Points selected** (audit proposal; today's form defaults to survivor, see the open question in the handback).
- Survivor card, when the chosen competition has already started: one more line under the example, `space.sm`: `InfoIcon` regular 16 `textSecondary` + "The season has started, but everyone in the pool starts level." `footnote` `textSecondary`.
- Bottom bar: "Continue" (always enabled, a format is always selected).

Card height at 375 with this copy: about 185 (points) and 205 (survivor, started). Both cards plus gaps: about 400, inside the 463 available.

## 7. Step 3: Name your pool

### Layout

- Title: "Name your pool"
- **Pool name** `TextField`, auto-focused on arrival:
  - Label "Pool name"; placeholder "Office league"; helper "Everyone in the pool sees this name."
  - `autoCapitalize="sentences"`, `returnKeyType="done"`, `letterSpacing: 0`. Max length: the backend's existing limit, counter not shown.
  - Error (only after the field has been left empty, or on submit): "Give your pool a name."
- `space.xxl`.
- **Rules** `ListGroup`:
  - Header row: "Rules" (`footnote` semibold `textSecondary`) at the left; `Button` `text` small at the right: "Adjust rules" (collapsed) / "Done" (expanded).
  - Collapsed: summary rows, height 52, leading icon `sm` 20, title `body` `textPrimary`, no trailing, not pressable.
  - Expanded: the adjustable rows become stepper rows (below); fixed facts stay as summary rows.

**Summary rows, points pool:**

| Icon | Title |
|---|---|
| `TrophyIcon` regular 20 `textSecondary` | 3 for a win, 1 for a draw |
| `RepeatIcon` regular 20 `textSecondary` | Each team up to 2 times |
| `DoubleBoltIcon` regular 20 `double` | 2 double weeks each (or "No double weeks", icon `textTertiary`) |
| `UsersThreeIcon` regular 20 `textSecondary` | Anyone with the invite code can join |

**Summary rows, survivor pool:**

| Icon | Title |
|---|---|
| `ShieldHeartIcon` regular 20 `lives` | 3 lives each |
| `RepeatIcon` regular 20 `textSecondary` | Each team up to 2 times |
| `ProhibitIcon` regular 20 `textSecondary` | A loss or a missed week costs a life. |
| `UsersThreeIcon` regular 20 `textSecondary` | Anyone with the invite code can join |

Only the lives and double-week icons take their meaning colour; the rest are neutral (fixes CP9).

**Stepper rows (expanded)**, min height 76, padding 16:
- Left column (flex): title `body` `textPrimary`; helper `footnote` `textSecondary`, up to 3 lines.
- Right: stepper, `space.md` from the text: `IconButton` round 36 (1pt `borderStrong`, `radius.full`) with `MinusIcon` regular 20 `textPrimary`; value `headline` tabular `textPrimary`, min width 32, centred; `IconButton` round 36 with `PlusIcon`. Hit areas 44. At a limit the button is disabled: icon `textDisabled`, border `border`. Labels "Fewer lives" / "More lives", "Fewer times per team" / "More times per team", "Fewer double weeks" / "More double weeks"; the value is announced on change.

| Row | Pools | Title | Helper | Range |
|---|---|---|---|---|
| Lives | survivor | Lives | How many losses a player can take. 1 to 5. | 1 to 5, default 3 |
| Times per team | both | Times each team can be picked | Stops everyone backing the favourites every week. This competition needs at least 2. | min from `getPickLimits` to 5, default `default_max_picks_per_team` |
| Double weeks | points | Double weeks | Weeks where a player picks two teams and scores both. Players choose when to use them. | 0 to 5, default suggested (full season) or 0 |

- When the competition has started (points pool), a note under the double-weeks row inside the group: "The season has started, so double weeks are off unless you add them." `footnote` `textSecondary`.
- Changing times per team updates the suggested double weeks until the user touches the double-weeks stepper (today's logic).

- **Bottom bar:** "Create pool". Disabled until the name has at least one non-space character. Loading: spinner; fields and steppers disabled; Back disabled.

### SE fit

Title 28 + 16 + name field (18 + 4 + 48 + 4 + 18 = 92) + 24 + rules header 32 + 4 rows x 52 = 208 → about 400 of 463 at rest, collapsed. With the keyboard up the content scrolls and the bottom bar sits on the keyboard. Expanded rules scroll.

### States

| State | What shows |
|---|---|
| Arrival | Name focused, keyboard up, button disabled. |
| Name entered | Button enabled. |
| Name left empty | Field error "Give your pool a name." |
| Creating | Button spinner. |
| Create failed | Toast error "Couldn't create the pool" / mapped detail (offline: "Check your connection and try again."). Stays on step 3 with everything kept. |
| Created | Success screen (section 8). No toast. |

## 8. Success screen

Full screen, not a modal. No header bar, no back. Background `bg`. Bottom tab bar visible again.

Top to bottom (content block vertically centred in the space above the buttons, top at least safe area + `space.xxxl`):

| # | Element | Spec |
|---|---|---|
| 1 | Icon | `CrestTickIcon` duotone 48, stroke `textSecondary`, second tone `brand`, centred |
| | Gap | `space.lg` |
| 2 | Title | "{Pool name} is ready", `title2` `textPrimary`, centred, up to 2 lines. Pool name exactly as typed |
| | Gap | `space.sm` |
| 3 | Body | "Send friends the invite code. They enter it under New pool, then Join a pool." `subhead` `textSecondary`, centred, max width 300 |
| | Gap | `space.xxl` |
| 4 | Code card | `surface`, `radius.lg`, `elevation.flat`, padding `space.lg`, full content width. Label "Invite code" `footnote` semibold `textSecondary`, centred; `space.xs`; the code in `code` style (28/34 semibold, tabular, letterSpacing 2), `textPrimary`, centred, selectable. Long-press copies, same as the Copy button |
| 5 | Buttons | Pinned to the bottom above the tab bar, `space.lg` padding: `Button` `primary` `large` "Share invite" with leading share icon; `space.sm`; `Button` `secondary` `large` "Copy code" with leading `CopyIcon`; `space.sm`; `Button` `text` medium "Go to pool" |

SE: safe 20 + 32 + icon 48 + 16 + title 28 + 8 + body 40 + 24 + card 86 ≈ 302; buttons 52 + 8 + 52 + 8 + 44 + 32 = 196; tab bar 49. Total about 547, fits in 667.

Actions:
- **Share invite:** native share sheet (`Share.share`) with the message below. Dismissing the sheet does nothing. No toast after sharing.
- **Copy code:** copies the code; toast success "Code copied". Button doesn't change.
- **Go to pool:** opens the new pool's Summary (pool header shows "Five-a-side lads", subtitle "Premier League · Points", hero state "You haven't picked yet").

Share message (exact, typographic quotes): `Join my pool “Five-a-side lads” on Survivor Pool. Invite code: K7Q2MX`
The store link is appended once the listing exists.

## 9. Copy (exact)

| Where | Text |
|---|---|
| Chooser | New pool / Join a pool / Enter an invite code from a friend / Create a pool / Pick a competition, set the rules, invite friends |
| Step captions | Step 1 of 3 / Step 2 of 3 / Step 3 of 3 |
| Step 1 | Which competition? / Search competitions |
| Step 1 rows | Premier League / England · Gameweek 15 of 38 |
| Step 1 errors | Couldn't load competitions / Check your connection and try again. / Try again / No competitions are open right now / New seasons appear here before they start. |
| Step 2 | How do you want to play? |
| Points card | Points / Pick one team each gameweek. 3 points for a win, 1 for a draw. Most points at the end of the season wins. / Everyone plays every week, so nobody is knocked out. |
| Survivor card | Survivor / Pick one team each gameweek. A loss or a missed week costs a life. Last player standing wins. / Players start with 3 lives. You can change this next. / The season has started, but everyone in the pool starts level. |
| Button | Continue |
| Step 3 | Name your pool / Pool name / Office league / Everyone in the pool sees this name. / Give your pool a name. |
| Rules | Rules / Adjust rules / Done |
| Summary rows | 3 for a win, 1 for a draw / Each team up to 2 times / 2 double weeks each / No double weeks / Anyone with the invite code can join / 3 lives each / A loss or a missed week costs a life. |
| Stepper rows | Lives / How many losses a player can take. 1 to 5. / Times each team can be picked / Stops everyone backing the favourites every week. This competition needs at least 2. / Double weeks / Weeks where a player picks two teams and scores both. Players choose when to use them. / The season has started, so double weeks are off unless you add them. |
| Button | Create pool |
| Error toast | Couldn't create the pool / Check your connection and try again. |
| Success | Five-a-side lads is ready / Send friends the invite code. They enter it under New pool, then Join a pool. / Invite code / Share invite / Copy code / Go to pool |
| Copy toast | Code copied |
| Share message | Join my pool “Five-a-side lads” on Survivor Pool. Invite code: K7Q2MX |

Pluralise: "1 time", "1 life each", "1 double week each". Removed: "Join or Create Pool", "Start competing with friends", "Set up your own survivor pool", "League" as a format, "POOL NAME *", "DESCRIPTION", "e.g., Office Champ", "Pool Rules Preview", "Pool Created!", "Session Code", "Create Another Pool", the toasts "Missing Name" / "Missing League" / "Failed to Create".

## 10. Icons

| Where | Icon | Weight, size, colour |
|---|---|---|
| Chooser | `TicketIcon`, `CrestTickIcon` | regular 24 `textSecondary`, bare; row chevrons `CaretRightIcon` 16 `textTertiary` |
| Back | `CaretLeftIcon` | regular 24 `textPrimary` |
| Step 1 | competition logos 32; selected `CheckCircleIcon` | fill 20 `brandText` |
| Step 2 cards | `TrophyIcon` / `ShieldHeartIcon` (custom) | duotone 48, second tone `brand` / `lives` |
| Step 2 radio | `CheckCircleIcon` / `CircleIcon` | fill 24 `brandText` / regular 24 `textTertiary` |
| Step 2 note | `InfoIcon` | regular 16 `textSecondary` |
| Step 3 rules | `TrophyIcon`, `ShieldHeartIcon`, `RepeatIcon`, `DoubleBoltIcon`, `ProhibitIcon`, `UsersThreeIcon` | regular 20; `lives` and `double` coloured, rest `textSecondary` |
| Steppers | `MinusIcon`, `PlusIcon` | regular 20 in 36 round outlines |
| Field error | `WarningCircleIcon` | fill 16 `dangerText` |
| Success | `CrestTickIcon` | duotone 48, second tone `brand` |
| Success buttons | `ExportIcon` (iOS) / `ShareNetworkIcon` (Android), `CopyIcon` | regular 20, label colour |

No pastel circles, no trophy hero, no multicoloured rule icons.

## 11. Behaviour

- **Large text:** steps may scroll (the SE no-scroll rule applies at default size). Stepper rows put the stepper under the text, right-aligned. Option cards stack the icon above the text.
- **Large screens:** same layout, more space; option cards stay full width up to 600.
- **Dark mode:** option cards `surface` `#1B1520` with `borderStrong` `#423A4B`; selected `brandSubtle` `#2A2033` with `brandText` `#D3B3E2` border; progress fill `#D3B3E2`.
- **Accessibility:** progress announced with the step ("Step 2 of 3, How do you want to play?"). Option cards are a radio group. Summary rows are static text.

## 12. Sample data for the prototype

**Competitions (step 1):**

| Logo | Name | Subtitle |
|---|---|---|
| Premier League lion | Premier League | England · Gameweek 15 of 38 |
| League of Ireland crest | Premier Division | League of Ireland · Starts Fri 19 Feb |
| League of Ireland crest | First Division | League of Ireland · Starts Fri 19 Feb |

The Irish entries depend on decision W6 (which Irish league launches). Women's President's Cup, FAI Cup and Ligue 1 are not in the curated list.

**Run A (default frames):** Premier League, Points, name "Five-a-side lads".
- Limits: 20 teams, season started, minimum times per team 2, default 2, double weeks 0.
- Summary rows: "3 for a win, 1 for a draw", "Each team up to 2 times", "No double weeks", "Anyone with the invite code can join". Expanded shows the "season has started" note.
- Success code: K7Q2MX.

**Run B (full season):** League of Ireland Premier Division, Points, name "Shels and friends".
- Limits: 10 teams, 36 gameweeks, minimum 4, default 4, suggested double weeks 10 x 4 − 36 = 4.
- Summary rows: "Each team up to 4 times", "4 double weeks each". Helper: "This competition needs at least 4."

**Run C (survivor):** Premier League, Survivor, name "Last man standing".
- Rows: "3 lives each", "Each team up to 2 times", "A loss or a missed week costs a life.", "Anyone with the invite code can join". Step 2 survivor card shows the "season has started" line.

Frames to draw: chooser; step 1 loaded, loading, error; step 2 Points selected, Survivor selected; step 3 empty with keyboard, filled, name error, rules expanded (points and survivor), creating, create-failed toast; success, success with "Code copied" toast, share sheet (system).

## 13. Prototype interactions

- Chooser "Create a pool" → step 1. Tap Premier League → step 2. Tap a card to select it. Continue → step 3.
- Type a name (or tap a prototype "fill" control) to enable Create pool. "Adjust rules" toggles the stepper rows; steppers change values within the limits and disable at them.
- Create pool: spinner 0.8 s → success. Copy code → toast. Share invite → system share sheet image. Go to pool → Pool summary prototype with the new pool name.
- Back keeps answers on every step.

## 14. Changes from Michael's prototype review (2026-12-13)

- **Chooser rows and rules rows put their icon in a fixed 28pt slot** and have 12pt top and bottom padding. Two-line subtitles never touch the row edge, and titles line up between rows.
