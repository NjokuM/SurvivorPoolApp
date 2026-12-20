# Screen spec: Table (players and teams) and Player picks

Prototype 3 of 5. Written 2026-12-13 for Michael's prototype review; nothing is built until he signs off.

- **Sources:** `design-system.md` (tokens, 2 type and tabular numbers, 7.5 ListGroup/ListRow, 7.6 ScreenHeader, 7.7 SegmentedControl, 7.11 ResultBadge, 7.12 TeamLabel, 7.13 StatBlock, 7.15 Pill, 7.16 EmptyState, 7.17 Skeletons), `voice.md` (2, 4, 7, C22), `product/decisions.md` W5 (ties).
- **Fixes:** P9 (ties look like a ranking), K2 (gold/silver/bronze and blue "you"), P6 (segmented control), C22 (subtitle with three instructions), T5 (numbers not aligned), S2/X2 (✓/✗ glyphs), E5 (dashes for pending), L6 (ragged gameweek pills), T4, E3, E4.
- **Today:** `PoolDetailScreen.js` Standings tab; `PlayerPicksScreen.js`; screenshots `30` to `36`.
- **Rules from Michael:**
  - Players table order: points, then goal difference, then goals scored. Players level on all three share the position, shown "=1", "=2". Survivor pools rank by lives left first, as today. The backend already returns `rank` with shared ranks and `goals_scored` (`backend/app/services/leaderboard.py`); the app must show `rank`, not the list position.
  - Teams table order unchanged: points, goal difference, times picked (see open question in the handback).
  - Team names and codes as today.

## 1. Prototype frames

375 x 667 light and dark, plus 393 x 852 for the default frames. Scenario clock: Saturday 12 December 2026, 13:10, Gameweek 15 (no Gameweek 15 results yet, so the table is the table after Gameweek 14). You are **Joku** in **PL POOL**.

## 2. Table tab layout, top to bottom (375pt)

### 2.1 Pool header and `PoolTabBar`

As `pool-summary.md` 2.1 and 2.2. Active tab: Table (`RankingIcon` fill `brandText`).

### 2.2 Content

Background `bg`, gutter 16, `space.lg` top padding, `space.xxxl` bottom. Pull-to-refresh.

1. **`SegmentedControl`**, full content width (343), height 36: "Players" | "Teams". Default Players. No icons in the segments (labels only, per 7.7).
2. `space.lg`.
3. **Count line:** "8 players" (Teams: "20 teams") in `footnote` `textSecondary`, left at the gutter + 16 (aligned with row content).
4. `space.sm`.
5. **Table container:** `surface`, `radius.lg`, `elevation.flat`, clips its rows.
6. `space.sm`, then the **footnote** under the table, `footnote` `textSecondary`, inset 16.

### 2.3 Players table, points pool

Row content width at 375: 343 − 2 x 12 padding = 319.

**Columns** (left to right; fixed widths except Player):

| Column | Header | Width | Cell style | Align |
|---|---|---|---|---|
| Rank | # | 32 | `subhead` tabular `textSecondary` | left |
| Player | Player | flex (about 107 at 375) | `body` `textPrimary`, 1 line, tail truncation | left |
| Played | P | 24 | `subhead` tabular `textSecondary` | right |
| Won | W | 24 | same | right |
| Drawn | D | 24 | same | right |
| Lost | L | 24 | same | right |
| Goal difference | GD | 32 | `subhead` tabular `textSecondary` | right |
| Points | Pts | 32 | `bodyStrong` tabular `textPrimary` | right |
| Chevron | (none) | 20 | `CaretRightIcon` regular 16 `textTertiary` | right |

- Header row: height 36, `caption` `textSecondary`, same widths, hairline `border` below. Not tappable. "#", "P", "W", "D", "L", "GD" and "Pts" are allowed abbreviations in column headers only.
- Body rows: `ListRow`-style, height 52, padding 12 horizontal, hairline dividers inset 12. The whole row is pressable and opens Player picks. Pressed: `pressed` overlay.
- **Rank cell:** the backend `rank`. A shared rank is prefixed with "=" on every row that shares it: "=1", "=1", then "3". Plain number otherwise. No coloured circles, no medals.
- **GD:** "+21", "0", "−3" (U+2212 minus).
- **Your row:** fill `brandSubtle`, name `bodyStrong`, `Pill` tone `brand` "You" after the name (`space.sm` gap). If the name plus pill doesn't fit, the name truncates first.
- No avatars in the table (they cost 40pt of name width at 375).

**Footnote (points pool):** "Level on points: goal difference, then goals scored. A missed week counts as a loss."

### 2.4 Players table, survivor pool

Same container and row rules. Columns change because lives come first and GD is only a tiebreak:

| Column | Header | Width |
|---|---|---|
| Rank | # | 32 |
| Player | Player | flex |
| P, W, D, L | P, W, D, L | 24 each |
| Points | Pts | 32 |
| Lives | `HeartIcon` fill 16 `lives` as the header (label "Lives") | 40 |
| Chevron | | 20 |

- Lives cell: `HeartIcon` fill 16 `lives` + count `subhead` semibold tabular `livesText`, gap `space.xxs`, right-aligned. Sorted by lives first, so this column reads as the primary one.
- **Out players** are in a second group below the first, separated by `space.lg`, with its own section header "Out" (`footnote` semibold `textSecondary`, inset 16) and its own container. Ranks continue ("6", "7", "8"). Name `textSecondary`. Lives cell: `HeartBreakIcon` fill 16 `lossText`, no number. Accessibility adds "out in Gameweek 12".
- **Footnote (survivor):** "Ranked by lives left, then points, goal difference and goals scored. A missed week costs a life."

### 2.5 Teams table

Same container and column grid as 2.3, with:
- Team column: `TeamLabel` `inline` with `form="name"`: crest 24 + `body` name, gap `space.sm`, one line, tail truncation exactly as today ("Manchest…"). Header "Team".
- Rank: a plain position, 1 to 20, in table order. Teams never show "=" even when level (Michael, 2026-12-13); ties keep the backend order (points, goal difference, times picked).
- Row opens Team picks (out of scope for this prototype; link to a placeholder).
- **Never picked** (0 picks): rank shown, then "Not picked yet" in `footnote` `textTertiary` spanning P to Pts, right-aligned. No chevron, not pressable.
- No "You" row.
- **Footnote:** "Points players have earned picking each team. Level on points: goal difference, then times picked."

## 3. Player picks layout (pushed screen)

Opened from a players-table row.

### 3.1 Header

`ScreenHeader` standard: back ("Back"), title = username as typed ("nosa"), subtitle = pool name as typed ("PL POOL"). No trailing actions. No PoolTabBar on this screen.

### 3.2 Content

Background `bg`, gutter 16, `space.lg` top, `space.xxxl` bottom.

1. **Stats container:** `surface`, `radius.lg`, `elevation.flat`, padding `space.lg`. Three `StatBlock`s (default size), equal width, hairline vertical dividers, 48 tall:
   - Points pool: "37" / "Points"; "2nd" / "Rank"; "+21" / "Goal difference".
   - Survivor: hearts row (`HeartIcon` 20, fill `lives` per life left, regular `textTertiary` per life lost) / "3 lives left"; "1st" / "Rank"; "+19" / "Goal difference".
   - Below the blocks, `space.md`, hairline `border`, `space.md`, then a summary line in `subhead` `textSecondary`: "11 won, 4 drew, 0 lost · 35 goals scored". (Middle dot: compact metadata, allowed.) Goals scored is here because it is now a tiebreak.
2. `space.xxl`.
3. **Picks left:** collapsible `ListGroup`, header "Picks left", collapsed summary "N teams available". In points pools with double weeks, the first row is a `ListRow`: `doubleWeek` icon (fill, `double`), "Double weeks", value "2 left" / "None left" (from the leaderboard's `double_weeks_left`; no row when it is null) (Michael, 2026-12-19). Then a 4-column grid of crest, short name and "1/2 left" / "None left" per team, alphabetical. A pick only counts once its gameweek arrives: a team picked for Gameweek 37 still shows "2/2 left" in Gameweek 20 (Michael, 2026-12-20).
4. `space.xxl`.
5. **Picks list:** `ListGroup`, header "Picks" (`footnote` semibold `textSecondary`). Inside the container, a column-header row (height 32, `caption` `textSecondary`): "GW" over the first column, "Pts" over the points column. Then one row per gameweek, newest first.

**Gameweek row** (min height 64, padding 12 vertical, 16 horizontal, hairline dividers inset 16):

```
| GW 32 | TeamLabel inline (crest 24 + text column) flex | Pts 32 | ResultBadge md 24 |
```

- **GW column** (fixed 32, fixes L6): the number "14" in `subhead` semibold tabular `textSecondary`, top-aligned with the team name. In a double week, a `DoubleBoltIcon` fill 16 `double` sits under the number.
- **Team column** (`space.md` after GW): crest 24, then:
  - Line 1: `team.name` in `body` `textPrimary` (full name, as today: "Manchester United").
  - Line 2: the match in `subhead` `textSecondary`, picked team's score first: "3–1 vs Coventry (H)".
- **Pts column:** "+3", "+1", "0" in `subhead` tabular `textSecondary`, right-aligned, `space.sm` before the badge.
- **Badge:** `ResultBadge` `md` W / D / L.
- **Pending pick** (match not played): line 2 "vs Sunderland (A) · Mon 20:00"; Pts cell empty; badge waiting (`ClockIcon` bold on `waitingSubtle`). Never a dash (E5).
- **Live:** line 2 "1–0 vs Ipswich (A) · Live" with "Live" in `accentText`; badge live (`LiveDot`); Pts empty.
- **Double week:** one row, two stacked pick blocks (each team line 1 + line 2, its own Pts and badge), `space.sm` between them. Bolt under the gameweek number only (one per gameweek).
- **Missed pick:** crest slot shows `ProhibitIcon` regular 24 `lossText`; line 1 "Missed pick" `body` `textPrimary`; line 2 "Counts as a loss" (survivor: "Lost a life") `subhead` `textSecondary`; Pts "0"; badge L.
- **Survivor loss:** Pts column shows `HeartBreakIcon` fill 16 `lives` instead of a number (label "lost a life"). Wins and draws show nothing in that column.
- Rows are not pressable.

**Viewing your own picks:** same screen, title "Joku"; the stats container shows "1st".

**Picks before kick-off:** shown as today (every pick for the current gameweek, as the screenshot shows nosa's Gameweek 15 pick).

## 4. States

| Screen | State | What shows |
|---|---|---|
| Table | Loading | Segmented control drawn; count line a 64 x 12 bar; `TableSkeleton`: header row drawn for real, 8 rows each with a 16 x 14 rank bar, 96 x 16 name bar and a 120 x 14 bar on the right. |
| Table | Tie (W5) | Shared ranks show "=1" on each tied row, next rank skips ("=1", "=1", "3"). Footnote explains the order. |
| Table | Before any results | No empty state (Michael, 2026-12-18): every player listed at 0, alphabetically, rank column "–", header row shown. Fills in as results come. |
| Table | Teams, no picks yet | Every team listed at 0, alphabetically, rank "–", rows marked not picked. |
| Table | Load error / offline | Whole pool screen, as `pool-summary.md` 3.2. |
| Table | Refresh failed | Toast "Couldn't refresh" / "Check your connection and try again." |
| Player picks | Loading | Header title from navigation params (no skeleton needed). Stats container with three 48 x 22 + 64 x 12 skeleton pairs; list of 6 `Skeleton.Row`s. |
| Player picks | No picks | `EmptyState` `inline` in the list: `CrestTickIcon` duotone 32, "No picks yet", "nosa's picks appear here after each gameweek starts." (own: "Your picks appear here after each gameweek starts."). |
| Player picks | Error | `EmptyState` `error`: "Couldn't load nosa's picks", "Something went wrong on our side. Try again in a minute.", "Try again". |
| Player picks | Survivor, player out | Stats hearts all regular, label "Out in Gameweek 12". Rows after elimination are not shown. |

## 5. Copy (exact)

| Where | Text |
|---|---|
| Segments | Players / Teams |
| Count | 8 players / 20 teams |
| Column headers | # / Player / Team / P / W / D / L / GD / Pts (survivor: heart icon, label "Lives") |
| You pill | You |
| Survivor section | Out |
| Footnote, points | Level on points: goal difference, then goals scored. A missed week counts as a loss. |
| Footnote, survivor | Ranked by lives left, then points, goal difference and goals scored. A missed week costs a life. |
| Footnote, teams | Points players have earned picking each team. Level on points: goal difference, then times picked. |
| Never picked | Not picked yet |
| Empty | None - both tables list everyone at 0, alphabetically, before any results. |
| Player picks subtitle | PL POOL |
| Stat labels | Points / Rank / Goal difference / 3 lives left / Out in Gameweek 12 |
| Summary line | 11 won, 4 drew, 0 lost · 35 goals scored |
| List | Picks / GW / Pts |
| Rows | vs Sunderland (A) · Mon 20:00 / 3–1 vs Coventry (H) / Missed pick / Counts as a loss / Lost a life / Live |
| Empty / error | No picks yet / nosa's picks appear here after each gameweek starts. / Couldn't load nosa's picks / Something went wrong on our side. Try again in a minute. / Try again |

Removed: "Pool Standings", "Team Leaderboard", the three-part subtitle, "missed weeks count as L", "PICKS", "W-D-L", ✓ and ✗, "-" and "–" placeholders.

Accessibility:
- Table row: "Joku, you, rank equal 1st, 37 points, goal difference plus 21, played 17, won 11, drew 4, lost 2. Opens picks." (with "equal" only when shared).
- Survivor row: lead with lives: "nosa, rank 1st, 3 lives left, 34 points…".
- Player picks row: "Gameweek 14, Manchester United, won 3–1 against Coventry at home, 3 points".

## 6. Icons

| Where | Icon | Weight, size, colour |
|---|---|---|
| Tab | `RankingIcon` | fill 24 `brandText` |
| Row chevron | `CaretRightIcon` | regular 16 `textTertiary` |
| Survivor lives header and cells | `HeartIcon` | fill 16 `lives` |
| Out | `HeartBreakIcon` | fill 16 `lossText` |
| Results | `ResultBadge` | md 24 (W `win`, D `draw` amber with `onDraw` letter, L `loss`, waiting `ClockIcon`, live `LiveDot`) |
| Double week | `DoubleBoltIcon` (custom) | fill 16 `double` |
| Missed | `ProhibitIcon` | regular 24 `lossText` |
| Survivor loss | `HeartBreakIcon` | fill 16 `lives` |
| Empty | `RankingIcon` / `CrestTickIcon` | duotone 32, second tone `brand` |
| Back | `CaretLeftIcon` | regular 24 |

## 7. Behaviour

- **Small screens:** name column about 107pt at 375. "davidnjoku12" (about 98pt in `body`) fits. Longer names truncate; numbers never do.
- **Large text (above 1.3):** rows stack. Line 1: rank, name, You pill, Pts (bold) at the right. Line 2 (`subhead` `textSecondary`): "P 17 · W 11 · D 4 · L 2 · GD +21". Column header row hidden. Player picks rows: GW and badge stay; team text wraps to 2 lines.
- **Large screens:** same columns, wider name column. Max width 600.
- **Dark mode:** container `surface` `#1B1520`; You row `brandSubtle` `#2A2033`; D badge stays amber with a dark letter in both themes.
- **Segment switch:** instant, keeps scroll at top. Remembers the last segment while the pool is open.

## 8. Sample data for the prototype

### 8.1 Players, points pool (PL POOL, after Gameweek 14)

| Rank | Player | P | W | D | L | GD | Goals | Pts |
|---|---|---|---|---|---|---|---|---|
| 1 | Joku (You) | 17 | 11 | 4 | 2 | +21 | 38 | 37 |
| 2 | nosa | 15 | 11 | 4 | 0 | +21 | 35 | 37 |
| 3 | davidnjoku12 | 13 | 11 | 0 | 2 | +14 | 30 | 33 |
| 4 | Buta | 14 | 10 | 2 | 2 | +17 | 31 | 32 |
| 5 | Killian | 16 | 8 | 4 | 4 | +8 | 27 | 28 |
| 6 | Eis | 15 | 7 | 5 | 3 | +5 | 24 | 26 |
| 7 | umeh | 14 | 7 | 3 | 4 | +3 | 22 | 24 |
| 8 | Hanz | 14 | 5 | 3 | 6 | −3 | 17 | 18 |

Goals is not a column; it is the hidden tiebreak and appears on Player picks. Joku and nosa are level on points and GD; Joku is 1st on goals scored.

**Tie frame:** set Joku's goals to 35. Ranks become "=1" Joku, "=1" nosa, "3" davidnjoku12.

### 8.2 Players, survivor pool (LAST MAN STANDING, 3 lives, after Gameweek 14)

| Rank | Player | P | W | D | L | Pts | Lives |
|---|---|---|---|---|---|---|---|
| 1 | nosa | 14 | 10 | 4 | 0 | 34 | 3 |
| 2 | Joku (You) | 14 | 11 | 2 | 1 | 35 | 2 |
| 3 | davidnjoku12 | 14 | 9 | 4 | 1 | 31 | 2 |
| 4 | Buta | 14 | 8 | 4 | 2 | 28 | 1 |
| 5 | Killian | 14 | 7 | 5 | 2 | 26 | 1 |
| **Out** | | | | | | | |
| 6 | umeh | 12 | 7 | 2 | 3 | 23 | out GW12 |
| 7 | Eis | 9 | 4 | 2 | 3 | 14 | out GW9 |
| 8 | Hanz | 6 | 2 | 1 | 3 | 7 | out GW6 |

Shows that nosa ranks above Joku on lives despite fewer points.

### 8.3 Teams (PL POOL)

| Rank | Team (as shown) | P | W | D | L | GD | Pts |
|---|---|---|---|---|---|---|---|
| 1 | Leeds | 11 | 10 | 1 | 0 | +22 | 31 |
| 2 | Manchester City (truncates "Manches…") | 9 | 8 | 1 | 0 | +8 | 25 |
| 3 | Arsenal | 8 | 8 | 0 | 0 | +16 | 24 |
| 4 | Liverpool | 7 | 6 | 1 | 0 | +9 | 19 |
| 5 | Tottenham | 7 | 6 | 0 | 1 | +11 | 18 |
| 6 | Coventry | 9 | 6 | 0 | 3 | +7 | 18 |
| 7 | Bournemouth (truncates) | 9 | 6 | 0 | 3 | +3 | 18 |
| 8 | Brighton | 8 | 5 | 0 | 3 | +10 | 15 |
| 9 | Brentford | 7 | 2 | 5 | 0 | +4 | 11 |
| 10 | Chelsea | 9 | 2 | 5 | 2 | −3 | 11 |
| 11 | Everton | 4 | 2 | 2 | 0 | +3 | 8 |
| 12 | Manchester United (truncates) | 5 | 2 | 1 | 2 | 0 | 7 |
| 13 | Newcastle | 5 | 2 | 1 | 2 | −2 | 7 |
| 14 | Ipswich | 2 | 2 | 0 | 0 | +2 | 6 |
| 15 | Aston Villa | 6 | 0 | 6 | 0 | 0 | 6 |
| 16 | Fulham | 1 | 1 | 0 | 0 | +1 | 3 |
| 17 | Sunderland | 2 | 1 | 0 | 1 | 0 | 3 |
| 18 | Nottingham Forest (truncates) | 7 | 1 | 0 | 6 | −5 | 3 |
| 19 | Hull City | 2 | 0 | 2 | 0 | 0 | 2 |
| 20 | Crystal Palace | Not picked yet | | | | | |

### 8.4 Player picks: nosa (PL POOL)

Stats: 37 Points, "2nd" Rank, "+21" Goal difference. Summary "11 won, 4 drew, 0 lost · 35 goals scored".

| GW | Pick | Line 2 | Pts | Badge |
|---|---|---|---|---|
| 15 | Nottingham Forest | vs Sunderland (A) · Mon 20:00 | | waiting |
| 14 | Manchester United | 3–1 vs Coventry (H) | +3 | W |
| 13 | Newcastle | 2–1 vs Manchester United (H) | +3 | W |
| 12 | Leeds | 3–0 vs Coventry (H) | +3 | W |
| 11 (bolt) | Coventry / Manchester City | 3–2 vs Crystal Palace (H) / 1–1 vs Fulham (H) | +3 / +1 | W / D |
| 10 | Bournemouth | 2–1 vs Ipswich (A) | +3 | W |
| 9 | Aston Villa | 1–1 vs Fulham (H) | +1 | D |
| 8 | Brentford | 1–1 vs Hull City (A) | +1 | D |
| 7 | Tottenham | 3–1 vs Coventry (H) | +3 | W |
| 6 | Ipswich | 2–1 vs Fulham (H) | +3 | W |
| 5 | Everton | 1–0 vs Ipswich (H) | +3 | W |
| 4 | Chelsea | 2–2 vs Hull City (H) | +1 | D |
| 3 | Liverpool | 2–0 vs Ipswich (A) | +3 | W |
| 2 | Manchester United | 5–2 vs Ipswich (H) | +3 | W |
| 1 | Brighton | 4–0 vs Aston Villa (H) | +3 | W |

Checks: 11 wins, 4 draws, 37 points, goals 35 for and 14 against (+21).

**Missed-pick row (for a second Player picks frame, Hanz):** Gameweek 13, "Missed pick", "Counts as a loss", 0, L.

## 9. Prototype interactions

- Segmented control: Players ↔ Teams.
- Tap a player row: Player picks for that player (build nosa fully; others can reuse nosa's list with the name changed).
- Back from Player picks: Table, Players segment.
- Toggle (prototype-only control outside the phone frame): "Tie" on/off, "Survivor pool" on/off.

## 10. Changes from Michael's prototype review (2026-12-13)

- **Rank shows the position only:** "1st", "=1st", "2nd" on Player picks. Never "of 8".
- **Header and rows share one column grid**, so every number sits under its heading, with consistent spacing between columns:
  - Points pool: rank 26, player flex, P/W/D/L 20 each, GD 34, Pts 30, chevron 16. Column gap 4, row padding 12.
  - Survivor: same, with Pts 30 and lives 34 in place of GD and Pts.
  - Numbers are right-aligned and tabular. GD is 34 wide, so "+21" and "−3" never touch the L column.
- **Teams table:** plain positions, never "=" (Michael: "no" to tied teams sharing a position).
- **Decided:** Make Pick keeps the list of matches; Create Pool starts with Points selected.

## 11. Changes from Michael's phone review (2026-12-13)

- **Numbers never shrink.** The auto-shrink on table numbers is gone: some rows (Killian in Players, Tottenham in Teams) rendered smaller because iOS judged them marginally tight. Columns are wide enough instead; above font scale 1.3 rows still stack (X4).
- **Spacing follows the original pre-redesign table** (Michael: "it was probably better formatted in our original version"). Replaces the grid in section 10:
  - Header row: padding 10 vertical, 8 horizontal; text 12 bold.
  - Body rows: padding 14 vertical, 8 horizontal; number cells 14 semibold; points 14 heavy (800).
  - Columns, no gap between them: rank 36 (plain number, 13 bold, no medal colours) | name flex, padding 6 each side, 15 | P/W/D/L 26 each | GD 36 | Pts 36 | chevron 16.
  - Survivor: Pts 36 and lives 28 in place of GD and Pts.
  - Teams: crest 20, 6 before the team name.
  - Player picks: the Pts column is 36, the same as the table's Pts.
- **Kept from the redesign:** theme colours, the "You" pill and row fill, "=1" for shared player ranks, plain positions for teams, footnotes, tabular numbers right-aligned under their headings.
- Tokens: `layout.table.*` (geometry) and `type.tableHeader`, `tableRank`, `tableCell`, `tablePoints`, `tableName`, `tableNameStrong`.
