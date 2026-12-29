# Screen spec: Make Pick (Pick tab)

Prototype 2 of 5. Written 2026-12-13 for Michael's prototype review; nothing is built until he signs off.

- **Sources:** `design-system.md` (tokens, 7.2 Button, 7.3 IconButton, 7.5 ListGroup, 7.8 PoolTabBar, 7.9 Toast, 7.12 TeamLabel, 7.16 EmptyState, 7.17 Skeletons, 7.18 LiveDot), `voice.md` (5, 6.2, C21), `product/decisions.md`.
- **Fixes:** P5 (busy grid, started teams mixed in), T2 (6pt ribbons), L4 (badges collide), K2 (blue "your pick"), K6 (faded disabled), C7/C9/C10/C11 (copy), S1 (⚡ in the confirm button), E3.
- **Today:** `PoolDetailScreen.js` Pick tab (lines ~600-855); screenshots `20-make-pick.png` to `22-make-pick-scrolled2.png`.
- **Kept as today (decided):** team names exactly as today (full `team.name`, one line, tail truncation, so "Manchester…" stays ambiguous by Michael's choice), 3-letter codes, the rule that a pick can change until its match kicks off, the times-per-team limit, future gameweeks pickable.
- **Double weeks: to be designed with Michael.** The player double-week flow is parked (`decisions.md` W4, `backlog.md`). This spec restyles today's double-week card and keeps today's behaviour, except that no system alert is drawn. The area is marked in the prototype with a visible note. Do not build from section 2.3.C until Michael and the designer have agreed the behaviour.

## 1. Prototype frames

375 x 667 (SE) light and dark, plus the default frame at 393 x 852. Scenario clock: **Saturday 12 December 2026, 13:10**, Gameweek 15 (fixtures in `pool-summary.md` section 7). You are **Joku** in **PL POOL**, already picked Newcastle.

## 2. Layout, top to bottom (375pt)

### 2.1 Pool header and `PoolTabBar`

Identical to `pool-summary.md` 2.1 and 2.2. Active tab: Pick (`CrestTickIcon` fill `brandText`).

### 2.2 Layout decision: fixtures, not a team grid

The 20-tile grid becomes a **list of matches**, grouped by day, home team on the left and away team on the right, the way the Premier League and FotMob apps list fixtures (audit P5). Each team is one tap target. Matches that have kicked off move to a "Kicked off" group at the bottom. This removes the four competing ribbons and badges, and puts the kick-off time, which decides whether you can still change, on every row.

Team text is unchanged: `team.name` with tail truncation. At 375pt each side has about 84pt for the name, so long names truncate much as they do in today's tiles ("Bournem…", "Manches…").

### 2.3 Scroll content

Background `bg`, gutter 16, `space.lg` top padding. Bottom padding = 32, or the confirm bar height + 16 when the bar shows.

#### A. Heading

- "Pick a team" in `title2` `textPrimary`, left-aligned.
- `space.xs`, then "You can pick each team up to 2 times." in `subhead` `textSecondary` (number from `pool.max_picks_per_team`; "1 time" when 1).
- `space.lg`.

#### B. Gameweek stepper

A row, full content width, height 52, no container (sits on `bg`):
- Left: `IconButton` `CaretLeftIcon` regular 24 `textPrimary`, label "Previous gameweek". Disabled (`textDisabled`) at the current gameweek, as today.
- Centre: "Gameweek 15" in `headline` tabular `textPrimary`; under it `caption` `textSecondary`: "This gameweek" for the current one, "Starts Fri 19 Dec" for a future one (first kick-off).
- Right: `IconButton` `CaretRightIcon`, label "Next gameweek". Disabled at gameweek 38 (the competition's last).
- `space.lg` below; `space.xs` when the Remove pick row follows.

**Remove pick** (Michael, 2026-12-29): `Button` `text` `small` (`brandText`, not `danger`: it can be undone), centred under the stepper, `space.sm` below it. Label "Remove pick", or "Remove picks" when a double week has two removable picks. Shown only for the current or a future gameweek, outside the double-week draft, when the gameweek has picks whose match hasn't kicked off. Disabled while saving. Accessibility hint "Leaves Gameweek 19 with no pick". Placed under the stepper rather than in the double-week card because survivor pools have no card. Tapping removes at once, no confirm sheet; the toast offers Undo (section 3). If the gameweek ends up empty, the server also turns its double week off and Undo turns it back on.

#### C. Double-week card (points pools with an allowance only) - TO BE DESIGNED WITH MICHAEL

Prototype note, drawn above the card: a dashed 1pt `borderStrong` outline around the card with a `caption` label "Double weeks: to be designed with Michael" in `textTertiary` at its top-left. It is a prototype annotation, not app UI.

Restyled today's card, today's behaviour:
- Container: `surface`, `radius.lg`, hairline `border`, padding `space.lg`. When double week is on: fill `doubleSubtle`, no border.
- Leading: `DoubleBoltIcon` 24, `double`, regular when available, fill when on.
- Text column (`space.md` gap): title `headline` `textPrimary`, subtitle `subhead` `textSecondary`, up to 2 lines.
- Trailing: `Button` `secondary` `small`.

| Today's state | Title | Subtitle | Trailing |
|---|---|---|---|
| Available | Double week | Pick two teams this gameweek. 2 of 2 left. | "Play" |
| On, one pick made | Double week on | Pick a second team from a different match. | "Turn off" |
| On, both picks made | Double week on | Both picks count this gameweek. | "Turn off". Below the text, `space.md`, a row "Change" (`footnote` semibold `textSecondary`) and the two picks as selectable chips (36pt tall, `radius.full`, `surfaceSunken`; selected: `brandSubtle` fill + `brandText` label); a chip whose match has kicked off is disabled with label "Arsenal, kicked off" |
| All used | Double weeks used (2 of 2) | (none) | none |
| Gameweek not open and not on | card hidden | | |

Behaviour kept from today, minus the system alert: "Play" turns the double week on and lets you add a second pick from a different match; "Turn off" removes the second pick and gives the double week back. In the prototype, tapping "Play" and "Turn off" switches state directly with no confirmation, and the annotation says: "Today a system alert confirms both. How this should work is the open conversation." Copy above follows `voice.md` C21 without the parts that depend on the redesigned flow.

`space.lg` below the card.

#### D. Fixture list

One `ListGroup` per day, separated by `space.xxl`. Group header: the day in `footnote` semibold `textSecondary`, "Saturday 12 December". Order within a day: kick-off time, then home team name.

**Match row** (height 64, padding 4, dividers hairline `border` inset 16):

```
| [home cell, flex 1] | [centre 64] | [away cell, flex 1] |
```

- **Team cell** (min height 56, `radius.md`, padding `space.sm`, pressable):
  - Home: crest 24 at the left, text column right of it (`space.sm` gap), left-aligned.
  - Away: mirrored. Text column right-aligned, crest 24 at the right edge.
  - Line 1: `team.name` in `subhead` semibold `textPrimary`, 1 line, tail truncation.
  - Line 2 (only when there is something to say), `caption`:
    - Team used before: "1 left" in `textSecondary` (remaining = limit − times used). If it is also picked for other gameweeks that haven't kicked off: "1 left · GW31" (Michael, 2026-12-29), the saved gameweeks as in the next-but-two item.
    - Never used: no line 2; line 1 centres vertically.
    - Your current pick: `CheckCircleIcon` fill 16 `winText` + "Your pick" `captionStrong` `winText`.
    - Selected (not yet confirmed): "Selected" `captionStrong` `brandText`.
    - Used up: "None left" in `textTertiary`.
    - Used up, but one of its picks in another gameweek hasn't kicked off or been graded (Michael, 2026-12-29): "GW28" in `textSecondary`, pressable; several are listed earliest first, "GW24, GW31", and more than two as "GW24, GW28 +1". Picking it moves the furthest-ahead pick here after a confirm sheet (section 4). Not offered while the double-week toggle draft is on (the cell shows "None left"). "GW28" is the voice guide's space-forced exception: a half-width cell on SE at default text size has room for about 13 caption characters, and "In Gameweek 28" truncates to "In Gamewee…", losing the number. Keep line 2 within 13 characters: "1 left · GW31" fits exactly.
    - Double week, same match as your first pick: "Same match" in `textTertiary` (today's rule).
- **Centre column** (64 wide, centred text):
  - Not started: kick-off "15:00" in `subhead` tabular `textSecondary`.
  - Live: `LiveDot` + "Live" (`caption` `accentText`) on line 1, score "1–0" in `headline` tabular `textPrimary` on line 2. Home score first here (match view, not pick view).
  - Finished: "2–1" in `headline` tabular `textPrimary`, "Full time" `caption` `textSecondary` under it.
- **Team cell states:**
  - Default: no fill.
  - Pressed: `pressed` overlay, `motion.fast`.
  - Selected: fill `brandSubtle`, 2pt `brandText` border inside the cell (no layout shift: the 2pt border is always there, `transparent` at rest).
  - Your current pick: no fill; marked by its line 2. When you select a different team, your current pick keeps "Your pick" until the new one is confirmed.
  - Disabled (used up with nothing to move, same match, or locked): name `textDisabled`, crest opacity 0.4 (the one allowed opacity use), line 2 `textTertiary`, not pressable. No faded brand colours.
- **Kicked off group** (last, header "Kicked off"): matches that have started or finished this gameweek. Both cells disabled with no line 2, except your own pick if it is in there ("Your pick" stays in `winText`). Centre shows Live or the score.

#### E. Locked notice (only when your pick's match has kicked off)

No separate notice (Michael, 2026-12-20: the boxed notice was too big and wordy). The heading's subtitle, normally "You can pick each team up to 2 times.", becomes "Your pick has kicked off and can’t be changed." in `subhead` `warningText`. Every team cell is disabled (today's rule).

#### F. Confirm bar (sticky, only while a team is selected)

- Fixed to the bottom of the screen above the safe area, full width, `surfaceRaised` with `elevation.raised` (top hairline in dark).
- Padding `space.md` top, `space.lg` sides, bottom `space.md` + safe-area inset. Height on SE: 12 + 52 + 12 = 76.
- `Button` `primary` `large`, full width, label per case (exact copy in section 4). One line; if the label is wider than the button, the team name truncates with an ellipsis, never the verb.
- Slides up `motion.base` when the first team is selected; slides away after a successful save or when the selection is cleared (tap the selected cell again).
- Loading: spinner in the button, every team cell temporarily not pressable.

## 3. States

| State | What shows |
|---|---|
| **No pick yet** | No "Your pick" anywhere. Pick tab dot shows (grey, or orange under 24h). |
| **Picked, can change** (default) | Newcastle cell shows "Your pick". Tapping another available team selects it and shows the bar "Change pick to …". |
| **Moving a pick** | Tapping a "GW28" cell selects it as usual; the bar reads "Move pick: Liverpool". Pressing it opens the confirm sheet (section 4). Confirm saves; cancel keeps the selection. Gameweek 28 is left without a pick. |
| **Removing a pick** | Tap "Remove pick": the gameweek's picks that haven't kicked off are removed at once. Toast undo "Pick removed" (two: "Picks removed") / "Gameweek 19 has no pick." / Undo. If a kicked-off double-week pick stays, no detail. Undo puts the picks (and the double week) back; failure: toast error "Couldn’t bring back your pick". Remove failure: toast error "Couldn’t remove your pick" + mapped detail. |
| **Saving** | Button spinner. |
| **Saved** | Bar slides away. Toast success: first pick "Pick saved" / "Bournemouth for Gameweek 15."; change "Pick changed" / "Bournemouth for Gameweek 15."; second double-week pick "Double week saved" / "Newcastle and Brighton for Gameweek 15." Cells update. |
| **Save failed** | Toast error "Couldn't save your pick" with the mapped reason from `voice.md` 6.2 as detail, e.g. "That match has already kicked off. Pick another team." or "Check your connection and try again." Selection and bar stay so the user can retry. |
| **Locked** (your match kicked off) | Notice E; all cells disabled; no bar. |
| **Every match kicked off, no pick** | `EmptyState` `inline` in place of the list: `ProhibitIcon` duotone 32 (second tone `loss`), "You missed Gameweek 15", "A missed week counts as a loss." (survivor: "A missed week costs a life."). Kicked off group below it. |
| **Future gameweek** | Same list; caption "Starts Fri 19 Dec". Your pick, if made, can be changed. Double-week card per today's rules. |
| **Future gameweek with no fixtures yet** | `EmptyState` `inline`: `ClockCountdownIcon` duotone 32, "Gameweek 16 isn't scheduled yet", "Matches appear here once the fixtures are confirmed." |
| **Survivor, you're out** | Heading and stepper hidden. `EmptyState` screen: `HeartBreakIcon` duotone 48 (second tone `lives`), "You're out of LAST MAN STANDING", "You can still follow the table.", `Button` `secondary` medium "View table" (goes to the Table tab). |
| **Loading** | Heading drawn. Stepper with a 96 x 18 skeleton for the label. `PickListSkeleton`: a day-header bar 120 x 12, then a `ListGroup` with 6 rows, each 24 circle + 72 x 14 bar on the left, 32 x 14 centre bar, mirrored right. No spinner. |
| **Load error / offline** | As `pool-summary.md` 3.2 (whole pool screen shares one load). |

**Points vs survivor:** survivor pools never show the double-week card. The heading, list and bar are the same. Locked/missed copy differs as above.

## 4. Copy (exact)

| Where | Text |
|---|---|
| Heading | Pick a team |
| Subheading | You can pick each team up to 2 times. |
| Stepper | Gameweek 15 / This gameweek / Starts Fri 19 Dec |
| Day headers | Saturday 12 December / Sunday 13 December / Monday 14 December / Kicked off |
| Cell line 2 | 1 left / 1 left · GW31 / None left / GW28 / GW24, GW31 / GW24, GW28 +1 / Your pick / Selected / Same match |
| Remove button | Remove pick / Remove picks |
| Remove toast | "Pick removed" (or "Picks removed") / "Gameweek 19 has no pick." / Undo. Errors "Couldn’t remove your pick", "Couldn’t bring back your pick" |
| Centre | 15:00 / Live / 1–0 / Full time |
| Locked | Your pick has kicked off and can’t be changed. (subtitle, `warningText`) |
| Bar, first pick | Confirm pick: Bournemouth |
| Bar, change | Change pick to Bournemouth |
| Bar, second double-week pick | Confirm second pick: Brighton |
| Bar, moving a pick | Move pick: Liverpool |
| Move confirm sheet | `primary` variant. Title "Move Liverpool to Gameweek 19?" Body "You’ve picked them for Gameweek 28. Moving them leaves Gameweek 28 without a pick." (several: "You’ve picked them for Gameweeks 24 and 31. Moving one here leaves Gameweek 31 without a pick.") Confirm "Move pick", cancel "Cancel". Inline error prefix "Couldn’t move your pick." |
| Move toast | "Pick moved" / "Liverpool for Gameweek 19. Gameweek 28 needs a new pick." |
| Toasts | Pick saved / Pick changed / Double week saved, details as in section 3 |
| Error toast | Couldn't save your pick + mapped detail |
| Missed | You missed Gameweek 15 / A missed week counts as a loss. / A missed week costs a life. |
| Not scheduled | Gameweek 16 isn't scheduled yet / Matches appear here once the fixtures are confirmed. |
| Out | You're out of LAST MAN STANDING / You can still follow the table. / View table |
| Double-week card | per 2.3.C (to be designed with Michael) |

Removed: "Select Your Team", "Choose wisely - …", "Current"/"Future", "YOUR PICK", "STARTED", "1/2", "Confirm Pick Edit", "⚡ Confirm Second Pick".

Accessibility:
- Team cell: "Bournemouth, away at Arsenal, Saturday 17:30, 1 pick left" (+ ", selected" / ", your pick" / ", not available, none left" / ", not available, kicked off" / for a movable team, no "picks left" part and ", none left, picked for Gameweeks 24 and 31, can move here"; a team with picks left that is saved elsewhere adds ", picked for Gameweek 31"). Role `button`, `accessibilityState` `selected` / `disabled`.
- Confirm button: its visible label.
- Live centre: "Live, Manchester City 1, Chelsea 0".

## 5. Icons

| Where | Icon | Weight, size, colour |
|---|---|---|
| Tab | `CrestTickIcon` | fill 24 `brandText` |
| Stepper | `CaretLeftIcon`, `CaretRightIcon` | regular 24 `textPrimary` |
| Your pick | `CheckCircleIcon` | fill 16 `winText` |
| Live | `LiveDot` | 8pt |
| Locked | `LockSimpleIcon` | regular 20 `textSecondary` |
| Double-week card | `DoubleBoltIcon` (custom) | regular / fill 24 `double` |
| Missed empty state | `ProhibitIcon` | duotone 32, second tone `loss` |
| Not scheduled | `ClockCountdownIcon` | duotone 32 |
| Out | `HeartBreakIcon` | duotone 48, second tone `lives` |
| Crest missing | `SoccerBallIcon` | regular 24 `textTertiary` (TeamLabel rule) |

No other icons. No ribbons, no count badges on crests.

## 6. Behaviour

- **Small screens (SE):** header 64 + tabs 56 + heading 56 + stepper 68 leaves about 420pt: the Saturday group (5 rows) shows fully without the double-week card, 3 rows with it. With the bar showing, the list's bottom padding grows by 76 so the last row is never hidden.
- **Large screens:** same structure, wider cells; fewer names truncate. Content max width 600.
- **Large text (above 1.3):** match rows switch to a stacked layout: kick-off on its own line, then the home cell and away cell each full width (crest left, name, line 2 under it). Truncation happens later because each cell has the full width.
- **Dark mode:** cells on `surface` `#1B1520`; selected `brandSubtle` `#2A2033` with `brandText` `#D3B3E2` border; disabled crest opacity 0.4 still applies.
- **Scroll position:** after a save, stay where you are. When switching gameweeks, scroll to top.
- **Time passing:** if a selected team's match kicks off while the bar is up, the save returns the kicked-off error (toast as above) and the cell moves to the Kicked off group on refresh.

## 7. Sample data for the prototype

Joku's times used this season (limit 2), counting the current Gameweek 15 pick:

| Team | Used | Line 2 shown |
|---|---|---|
| Newcastle | 2 (one is the current pick) | Your pick |
| Arsenal, Coventry | 2 | None left (disabled) |
| Bournemouth, Liverpool, Everton, Tottenham, Brighton, Crystal Palace, Leeds, Aston Villa, Sunderland, Manchester United, Ipswich, Hull City | 1 | 1 left |
| Fulham, Chelsea, Manchester City, Nottingham Forest, Brentford | 0 | none |

Double weeks: Joku has used 2 of 2, so the card shows "Double weeks used (2 of 2)". For the card's other states, draw them as separate annotated frames using nosa (2 of 2 left).

Default frame list:

**Saturday 12 December**
| Home | Centre | Away |
|---|---|---|
| Fulham | 15:00 | Brentford |
| Ipswich (1 left) | 15:00 | Newcastle (Your pick) |
| Liverpool (1 left) | 15:00 | Leeds (1 left) |
| Brighton (1 left) | 15:00 | Everton (1 left) |
| Arsenal (None left, disabled) | 17:30 | Bournemouth (1 left) |

**Sunday 13 December**
| Home | Centre | Away |
|---|---|---|
| Coventry (None left, disabled) | 14:00 | Aston Villa (1 left) |
| Crystal Palace (1 left) | 14:00 | Manchester United (1 left) |
| Hull City (1 left) | 16:30 | Tottenham (1 left) |

**Monday 14 December**
| Home | Centre | Away |
|---|---|---|
| Sunderland (1 left) | 20:00 | Nottingham Forest |

**Kicked off**
| Home | Centre | Away |
|---|---|---|
| Manchester City (disabled) | Live 1–0 | Chelsea (disabled) |

Frames to draw:
1. Default (above).
2. Bournemouth selected: cell `brandSubtle` with "Selected", bar "Change pick to Bournemouth".
3. Saving (button spinner).
4. Saved: toast "Pick changed" / "Bournemouth for Gameweek 15."; Bournemouth shows "Your pick", Newcastle "1 left".
5. Error: toast "Couldn't save your pick" / "That match has already kicked off. Pick another team."
6. Locked: clock Saturday 15:05, Joku still on Newcastle; notice E; Saturday 15:00 matches move to Kicked off showing Live.
7. No pick (Hanz): no "Your pick", tab dot orange (under 24h of the 12:30 kick-off on Friday evening, or grey on Thursday).
8. Survivor out (Hanz in LAST MAN STANDING).
9. Loading skeleton.
10. Double-week card states (annotated, nosa): Available "2 of 2 left"; On with one pick (Nottingham Forest); On with both (Nottingham Forest and Brighton) showing the Change chips.

## 8. Prototype interactions

- Tap an available team: select it, show the bar. Tap it again: clear.
- Tap the confirm button: spinner for 0.8 s, then frame 4 with the toast.
- Tap a disabled team: nothing (no toast, no shake).
- Stepper right: Gameweek 16 frame with "Starts Fri 19 Dec" and the same list structure (fixtures can repeat the Gameweek 15 layout with different pairings).
- Double-week "Play" / "Turn off": switch card state directly, annotation visible.
