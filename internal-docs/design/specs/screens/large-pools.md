# Screen spec: Large pools (See all players, search)

Written 2026-12-21 for the build after 1.2.0. Nothing is built until Michael signs off the decisions in section 12.

- **Sources:** `design-system.md` (3.4 layout, 7.4 TextField, 7.5 ListGroup/ListRow, 7.6 ScreenHeader, 7.14 Avatar, 7.15 Pill, 7.16 EmptyState, 7.17 Skeletons), `voice.md` (2, 4, 7), `table.md`, `pool-summary.md`, `create-pool.md` (the competition search this reuses).
- **Michael (2026-12-21):** pools are 8 people today, so listing everyone works. At 50 it is ridiculous. Show the first 10, then a way into a full view of every player, like the pools "See all" on Home. A search bar on the full players view and on All pools. Search only appears past the limit: 10 players; for pools, whenever All pools applies (more than 3, `HOME_LIMIT`).
- **App only.** No backend change (section 10).

## 1. Where a pool lists its members

| Place | File | What it's for | Today | Changes |
|---|---|---|---|---|
| Summary, Picks list | `src/screens/pool/SummaryTab.js` `PicksList` | Who picked what this (or a past) gameweek | Every player, table order, gameweek stepper in the header | Yes (4) |
| Table, Players | `src/screens/pool/TableTab.js` `PlayersTable` | Standings: where am I, who's around me | Every player; survivor pools split into still in / Out | Yes (5) |
| Table, Teams | same, `TeamsTable` | Team standings | 20 teams (10 in League of Ireland) | No. Fixed size, never grows with the pool |
| Info, players | `src/screens/pool/InfoTab.js` | Roster; admin opens a player's picks to edit them | Every player, table order, Admin pill, edit button for the admin | Yes (6) |
| All pools | `src/screens/AllPoolsScreen.js` | Every active pool | Opened from Home's "See all" when there are more than 3 | Search added (7) |
| Home | `src/screens/MyPoolsScreen.js`, `utils/poolPreview.js` `HOME_LIMIT = 3` | First 3 pools | Unchanged | No |
| Team picks | `src/screens/TeamPicksScreen.js` | Who picked one team | Full screen, only the players who picked it | No for now. Revisit if a popular team regularly lists 30+ |
| History tab | `src/screens/pool/HistoryTab.js` | Retired (`FEATURES.historyTab: false`) | | No |
| Hero "Still in" | `SummaryTab.js` | Count only ("38 of 50") | | No |

## 2. Options considered

**A. First 10 + "See all" into a full-screen list with search (recommended).** Each tab shows a short list chosen for its job, with your row always visible, and a last row that opens a pushed screen listing everyone with a search field. Matches Home's pools pattern, the Premier League app's mini table and FotMob's "All" links. Tabs stay short and swipeable; search lives on a screen where the keyboard has room.

**B. Expand in place.** First 10, then "Show all 50 players" expands the list inside the tab, with a search field above the list once expanded. Cheapest to build. But the tab becomes a 50-row page inside the horizontal pager, the keyboard opens over a list that also scrolls the hero away, and there is no clear way back to the short view.

**C. Search and sections always, no truncation.** Above 10 players every list gets a search field on the tab and collapsible sections (Table: still in / Out; Summary: picked / no pick yet / out). Good for power users, but it puts a search field in three tabs that are mostly read at a glance, and the tabs stay long.

**Recommendation: A**, with a treatment per list because each list has a different job:
- Summary: top 10 in table order, plus your row if you're further down.
- Table: top 10, plus your row with the player above and below (the "where am I" question).
- Info: roster order (admin first, then alphabetical), first 10.

## 3. Shared rules

### 3.1 Threshold

- `LIST_LIMIT = 10`, in a new `src/utils/largePools.js` next to the pure helpers below.
- 10 players or fewer: every list renders exactly as today. No See all row, no search, no change in order (except Info, 6.1).
- 11 or more: the truncated view (3.2) and a See all row (3.3). Search appears only on the full screens, never on the tabs.
- The count is the whole pool (`leaderboard.length`), not the rows that happen to be visible.

### 3.2 Truncation with your row kept

`truncate(entries, { userId, limit = 10, neighbours })` returns `{ top, context, hidden }`:

- `top`: the first 10 entries in the list's order.
- If you're in the first 10: `context` is empty.
- If you're further down, at 1-based position `p`:
  - `neighbours: 0` (Summary): `context` is your row only.
  - `neighbours: 1` (Table): `context` is positions `p - 1` to `p + 1`, clamped to the list.
  - If the gap between `top` and `context` would hide fewer than 2 rows, render one contiguous run instead (Table: rows 1 to `p + 1` when `p <= 13`; Summary: rows 1 to 11 when `p = 11`). One hidden row behind a break looks like a bug.
- `hidden`: how many players aren't shown (used only for accessibility, 3.8).
- `context` renders as its own `ListGroup` container, `space.md` below the top group, no header. The jump in rank numbers (10, then 22) and the separate container carry the break. No "…" row and no dots glyph.

### 3.3 See all row

A new `SeeAllRow` component (thin wrapper on `ListRow`), the last row of the **last** group on the tab (after your context group when there is one, so the list reads top 10, you, then the way into the rest).

- `ListRow`, single line, min height 52, title `body` in `brandText`, trailing chevron (`forward`, 16, `textTertiary`). No leading icon, no value.
- Pressed: the standard row fade (70%).
- Divider above it like any other row.
- Role `button`, label = the title, hint per section 9.

### 3.4 Full-screen list shell

One new screen, `PoolPlayersScreen`, with `mode: 'picks' | 'table' | 'roster'`, pushed on the pool stack.

- `ScreenHeader` standard, title per mode (section 9), subtitle the pool name as typed.
- Below the header, fixed (does not scroll): the search field (3.5), `space.sm` top, gutter 16.
- Then a count line (`footnote` `textSecondary`, inset `space.lg`, as Table's count line): "50 players", or "3 of 50 players" while a query is active.
- Then a `FlatList` (not a ScrollView: 50 to 200 rows) of the same rows the tab uses, in the same `ListGroup` styling. Pull-to-refresh as on the pool screen.
- `keyboardDismissMode="on-drag"`, `keyboardShouldPersistTaps="handled"`. Tapping a row opens Player picks exactly as from the tab, keyboard dismissed.
- The search field is not auto-focused. Most people open the full list to scroll.
- The query is cleared when the screen is closed. Coming back from Player picks keeps it.

### 3.5 Search field

Reuse the competition search (`CreatePoolCompetitionScreen.js`), so the app has one search field:

- `TextField`, no label, placeholder per section 9, `leading={<Icon name="search" size="sm" color="textSecondary" />}`.
- Trailing, only when the field has text: `IconButton` `close`, size `sm`, placement `inline`, label "Clear search". Clears and keeps focus.
- `autoCapitalize="none"`, `autoCorrect={false}`, `returnKeyType="search"`, `maxLength={40}`, `accessibilityLabel` = the placeholder text.
- Filters on every keystroke (client-side, no debounce needed at these sizes). Return dismisses the keyboard.

### 3.6 Matching

`matchesQuery(text, query)` in `largePools.js`:
- Trim the query; empty matches everything.
- Case-insensitive and accent-insensitive (`normalize('NFD')`, strip combining marks, lower case), so "sean" finds "Seán".
- Drop `’ ' . - _` and spaces from both the text and the query before comparing, so "oconnor" finds "O’Connor" and "de bruyne" finds "DeBruyne".
- Substring match anywhere in the text, not just the start ("joku" finds "davidnjoku12").
- Players: **username only** (decision 12.2). Summary picks also match the full name and short name of the team(s) the player picked that gameweek (decision 12.3).
- Pools: the pool name only.
- Results keep the list's order and the real ranks. Never renumber. Shared ranks keep "=".
- Your row is not pinned while searching; it appears only if it matches.

### 3.7 No results

`EmptyState variant="inline"` in place of the list, icon `search`, title, body and text action per section 9. The count line reads "0 of 50 players". The search field stays as typed.

### 3.8 Accessibility

- When the count line changes during a search, announce it (`AccessibilityInfo.announceForAccessibility`, debounced 500 ms): "3 of 50 players", or the no-results title.
- The truncated tab list gets no extra announcement, but the See all row's hint says what it opens.
- The context group's rows already speak their rank, so the break needs no label of its own.
- Large text: rows follow the existing stacking rules (`layout.table.stackAbove`). The search field grows with text up to `fontScale.body`.
- Hit targets: See all row 52, clear button 44 via hitSlop.

## 4. Summary, Picks list

### 4.1 Tab

- Order: table order, as today (`shownLeaderboard`, so the live order while matches are on).
- At 11+ players: `truncate(..., { neighbours: 0 })`. Top group with the "Picks" header and gameweek stepper as today, then your row in its own group if you're below 10th.
- `SeeAllRow` "See all 50 players" at the end of the last group.
- "Nobody has picked yet" empty state: unchanged, and no See all row (there's nothing to see).

### 4.2 Full screen (`mode: 'picks'`)

- Title "Picks". Under the count line, the gameweek stepper from the tab (same component, same limits), starting on the gameweek the tab was showing. Changing it here does not change the tab.
- Rows: the Summary picks rows exactly (avatar, name, You pill, `TeamResultChip`, Out pill, Missed, No pick yet).
- Placeholder "Search players or teams" (or "Search players" if 12.3 is declined).

## 5. Table, Players

### 5.1 Tab

- Order and grouping as today: before any results, alphabetical; survivor pools split still in / Out.
- At 11+ players: `truncate(..., { neighbours: 1 })` over the combined order (still in, then out).
- Visible rows are split into containers wherever there's a gap **or** a change from still in to out. A container whose first row is out gets the "Out" header, as today. So at most: top group, Out group (if out players reach the top 10), your context group (with "Out" header if you're out).
- Column widths: `movementSlot` is worked out over the whole leaderboard, not the visible rows, so the columns don't shift between the tab and the full table.
- `SeeAllRow` "See full table" at the end of the last group, then "How the table works" as today.
- Live table toggle: truncation follows the live order, so your context moves with the live table.
- Teams segment: unchanged.

### 5.2 Full screen (`mode: 'table'`)

- Title "Table". The Live table switch (when available) sits under the count line, starting in the state the tab had. No Players / Teams control: this screen is players only.
- `TableHeader` is a sticky header of the list (it stays under the search field while scrolling).
- Still in and Out groups as on the tab. While searching, the Out header shows only if an out player matches.
- Placeholder "Search players".
- "How the table works" at the end of the list.

## 6. Info, players

### 6.1 Order

Admin first, then everyone else alphabetical by username (`localeCompare`, case-insensitive). This applies at every size, including pools of 8 (today it's table order, which means nothing on a roster). Your row is not pinned or highlighted here, as today.

### 6.2 Tab

- Header stays "50 players" (design-system 7.20: the count appears once).
- At 11+: the first 10 in roster order, then `SeeAllRow` "See all 50 players".

### 6.3 Full screen (`mode: 'roster'`)

- Title "Players". Rows exactly as the Info tab: avatar, name, Admin pill, and the edit button for the admin (opens Admin edit picks).
- Placeholder "Search players". This is where an admin of a big pool finds someone to fix a pick.

## 7. All pools

- Search shows whenever there are more pools than `HOME_LIMIT` (3), which today is always true on this screen (decision 12.4). If leaving pools drops the count to 3 or fewer while on the screen, the field goes and any query clears.
- Field: fixed under the header, as 3.4 and 3.5. Placeholder "Search pools".
- Matches the pool name (3.6). Results keep `orderPools` order (pick needed first).
- Count line only while searching: "2 of 7 pools".
- No results: section 9.
- Loading: the field is drawn but not editable (`editable={false}`) above the existing skeleton, so nothing jumps.
- Error and no-pools states: unchanged, no search field.
- Home: unchanged.

## 8. States

| Screen | State | Spec |
|---|---|---|
| Tabs | 10 or fewer players | Exactly as today (Info order per 6.1) |
| Tabs | 11+ | Top 10, context group if needed, See all row |
| Tabs | Loading | Existing skeletons, unchanged (they already show 8 rows) |
| Full screen | Opened | Data is already loaded (10.1); no skeleton on open |
| Full screen | Refreshing | Native pull-to-refresh, content stays |
| Full screen | Refresh failed | Toast "Couldn’t refresh" with detail, as the pool screen |
| Full screen | Searching, matches | Filtered rows, count "3 of 50 players" |
| Full screen | Searching, none | Inline EmptyState (section 9), count "0 of 50 players" |
| Full screen | Pool drops to 10 or fewer (someone leaves) | Stay on the screen; the field remains for this visit |
| All pools | Loading | Disabled field + existing skeleton |
| All pools | 3 or fewer pools | No field |

Pressed: rows fade per 7.5; See all row the same. Disabled: n/a.

## 9. Copy (exact)

| Where | Copy |
|---|---|
| Summary See all row | See all 50 players |
| Table See all row | See full table |
| Info See all row | See all 50 players |
| See all hints (VoiceOver) | Opens every player’s pick, with search. / Opens the full table, with search. / Opens every player, with search. |
| Full screen titles | Picks / Table / Players |
| Full screen subtitle | The pool name as typed |
| Placeholders | Search players or teams (Summary) / Search players / Search pools |
| Clear button label | Clear search |
| Count line | 50 players / 3 of 50 players / 1 of 50 players / 2 of 7 pools |
| No results, players | No players match “{query}” |
| No results, Summary with teams | No players or teams match “{query}” |
| No results, pools | No pools match “{query}” |
| No results body | Check the spelling, or clear the search. |
| No results action (text button) | Clear search |

`{query}` is the trimmed query in typographic quotes. Numbers always numerals, "1 player" singular via `plural`.

## 10. Data and backend

### 10.1 Client-side is enough

- `getHomeScreenData` already loads the **whole** leaderboard (`GET /pools/{id}/leaderboard`, no paging) and every pick in the pool (`getPoolPicks`). Truncation and search are filtering what the app already has.
- All pools already loads every active pool (`getUserPoolsWithDetails`). Pool search is a filter.
- No new endpoints or fields, so nothing changes for older app versions.

### 10.2 Getting the data to the full screen

The full screen must show the same data as the tab and keep updating with the live refresh. Passing a snapshot in route params (as Player picks does) would freeze it. Recommended: a small per-pool store (`poolId` → latest load result, with subscribe) written by `PoolDetailScreen.loadData` and read by `PoolPlayersScreen`; pull-to-refresh on the full screen calls the same load. Frontend-engineer's call on the mechanism; the behaviour is the requirement.

### 10.3 Later, not now

- At a few hundred players, `getPoolPicks` (every pick, every week) gets heavy. Paging or a per-gameweek picks endpoint can come then. Not needed for 50.
- The user table has `firstName`/`lastName`, but the leaderboard doesn't send them. See 12.2.

## 11. Small and large screens, light and dark

- **iPhone SE (375 x 667):** header 44 + field 48 + count line leaves about 8 rows; with the keyboard up, about 3. That's fine because results are few while typing, and dragging dismisses the keyboard.
- **Large (430+):** same layout, more rows visible. Max content width 600 on tablets, as everywhere.
- **Dark mode:** TextField already has its dark outline (`borderStrong`). See all row `brandText` is the dark-mode brand text token. Nothing new.
- No new colours, sizes or radii. Everything is existing tokens and components: `ListGroup`, `ListRow`, `TableRow`/`TableHeader`, `TextField`, `IconButton`, `Icon` (`search`, `close`, `forward`), `ScreenHeader`, `EmptyState`, `Skeleton`. New: `SeeAllRow` (wrapper), `PoolPlayersScreen`, `utils/largePools.js`.

## 12. Decisions for Michael

1. **Threshold exactly 10, or 10 with slack?** As written, 11 players shows 10 and hides 1. Alternative: only truncate past 12, so nobody taps through to see 1 or 2 more people. Recommendation: the slack (truncate at 13+, show 10).
2. **Search by username only.** Matching real names would mean sending first and last names of everyone in a pool to everyone else, including strangers in public pools. Recommendation: usernames only.
3. **Summary search also matches teams** ("Arsenal" shows everyone who picked Arsenal that week). Recommendation: yes, it's the question people ask of that list.
4. **All pools search from 4 pools.** That's Michael's rule; competition search uses more than 8. Recommendation: keep 4 as asked, since the screen only exists past 3 and the field costs little; revisit if it looks empty.
5. **Info order becomes admin first, then alphabetical**, for all pool sizes.

## 13. Cases to cover when `largePools.js` is written

No app test runner yet; these are the cases to check by hand (or test once a runner exists):
- 8 players: no truncation. 11 and 13 players: contiguous run per 3.2. 50 players, you 1st, 10th, 11th, 14th, 50th (clamped context).
- Survivor: you out at 40th (context group headed "Out"); top 10 crossing the still in / Out line.
- Ties: 10th and 11th both "=9": both keep "=9", 11th hidden is fine.
- Before any results: alphabetical order, you pinned the same way.
- Search: "SEAN" finds "Seán"; "oconnor" finds "O’Connor"; "joku" finds "davidnjoku12"; whitespace-only query shows everything.
