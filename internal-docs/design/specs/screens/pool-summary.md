# Screen spec: Pool summary (with pool header and PoolTabBar)

Prototype 1 of 5. Written 2026-12-13 for Michael's prototype review; nothing is built until he signs off.

- **Sources:** `design-system.md` (tokens, 7.6 ScreenHeader, 7.8 PoolTabBar, 7.11 ResultBadge, 7.12 TeamLabel, 7.13 StatBlock, 7.14 Avatar, 7.15 Pill, 7.16 EmptyState, 7.17 Skeletons, 7.18 LiveDot), `voice.md`, `product/decisions.md`.
- **Fixes:** P4 (no main message), L2 (tabs overflow), K2 (blue "you"), K3 (points badge in lives colours), T4 (four identical tiles), X2 (colour-only results), X3 (small chevrons), E1/E3/E4.
- **Today:** `PoolDetailScreen.js` Summary tab; screenshots `10-pool-summary.png`, `11-pool-summary-scrolled.png`.
- **Kept as today (decided):** team 3-letter codes in the picks list, players listed in table order, everyone's picks visible.

## 1. Prototype frames

Draw every frame at **375 x 667** (iPhone SE, safe-area top 20, no home indicator), light and dark. Draw the default frame again at **393 x 852** (iPhone 15, safe-area top 59, bottom 34) to check large screens.

Scenario clock for all pool prototypes (Summary, Make Pick, Table): **Saturday 12 December 2026, 13:10.** Gameweek 15 of the Premier League. Manchester City v Chelsea kicked off at 12:30 and is live; every other match is still to come. Sample data is in section 7.

## 2. Layout, top to bottom (375pt)

Screen background `bg`. Gutter `layout.gutter` 16.

### 2.1 Pool header (`ScreenHeader`, standard variant)

| Element | Spec |
|---|---|
| Status bar | `statusBar` per theme (dark text in light, light text in dark) |
| Bar | 44pt, background `bg`, no border at rest; hairline `border` at the bottom once content scrolls under the tab bar |
| Back | `IconButton`, `back` (`CaretLeftIcon`) regular 24, `textPrimary`, at x 16 (hit area 44 x 44, glyph optically at the gutter). Label "Back" |
| Title | Pool name exactly as typed: "PL POOL". `headline` `textPrimary`, centred, 1 line, tail truncation. Max width: screen minus 2 x 60 |
| Subtitle | "Premier League · Points" (survivor: "Premier League · Survivor"). `caption` `textSecondary`, centred, under the title |
| Trailing | Nothing. The old pink points badge goes (K3); points live in the hero |

### 2.2 `PoolTabBar`

Directly under the header, full width, fixed (does not scroll with content).

- Height 56, fill `surface`, hairline `border` at the bottom.
- 4 equal tabs, 93.75pt each at 375. Icon `md` 24 above the label, `space.xxs` gap, both centred.
- Tabs, left to right: Summary (`HouseIcon`), Pick (custom `CrestTickIcon`), Table (`RankingIcon`), Info (`InfoIcon`).
- Active (Summary here): icon `fill` `brandText`, label `captionStrong` `brandText`, 2pt `brandText` indicator across the full tab width on the bottom edge.
- Inactive: icon `regular` `textSecondary`, label `caption` `textSecondary`.
- Pick attention dot: 8pt circle at the top right of the Pick icon (centre offset +10, −10 from the icon centre), only when you still need to pick this gameweek. `waiting` grey normally, `warning` within 24 hours of the gameweek's first kick-off. Not shown in the default frame (Joku has picked).
- Pressed: `pressed` overlay on the tab.
- The tabs sit side by side in a horizontal pager (Michael, 2026-12-20): swiping drags the next tab in under the finger, like Snapchat, and snaps to whichever tab is mostly showing. The underline slides with the swipe. Tapping a tab slides there (instant with reduce motion). No wrap round or bounce at the ends. Each tab keeps its own vertical scroll position and pull to refresh. A tab is first rendered when it is opened or sits next to the current one. iOS only: iOS 26's swipe-anywhere-to-go-back is off on this screen (`fullScreenGestureEnabled: false`); back is the left-edge swipe or the back button. Android's back gesture is the system's, so nothing changes there.

### 2.3 Scroll content

`ScrollView` with native pull-to-refresh (tint `brandText`). Content padding: `space.lg` top, gutter left and right, `space.xxxl` bottom.

#### A. Hero block ("This gameweek")

The one place on the screen with a brand fill. Answers "where do I stand this week?".

- Container: fill `brand` (both themes), `radius.lg`, padding `space.lg`, no border, no shadow. Full content width (343pt at 375).
- **On the hero, use the dark-theme values** of `accent`, `warning`, `lives`, `double` and the toast-style text colours, because the surface is dark in both themes. Text is `onBrand` (primary) and `onBrandSecondary` (secondary).

Rows inside the hero, top to bottom:

1. **Top line** (height 20): left, "Gameweek 15" in `footnote` semibold `onBrandSecondary`. Right: a status (see states in 3.1), `footnote` with an `xs` 16 icon, gap `space.xs`. In a double week, the right side is a `Pill` tone `double` "Double week" with `DoubleBoltIcon` fill (dark values `doubleSubtle` `#14213D` fill, `doubleText` `#9DBEFF` label).
2. `space.md`.
3. **Pick line** (min height 56), the main content. Pressable as a whole; opens the Pick tab. Pressed: `rgba(255,255,255,0.08)` overlay, `radius.md`, inset −8 so it bleeds into the padding.
   - Leading: `TeamLabel` variant `hero`: crest 40, then text column with `space.md` gap.
   - Text column: team name in `title3` `onBrand` (full `team.name`, one line, tail truncation as today); below it the match line in `subhead` `onBrandSecondary`.
   - Trailing (right-aligned, vertically centred): depends on state (3.1). For "picked, not started": a `CaretRightIcon` regular 16 `onBrandSecondary`.
4. `space.md`, then a hairline divider `rgba(255,255,255,0.16)` across the hero's inner width, then `space.md`.
5. **Stats row:** `StatBlock` size `onBrand`, 2 blocks (points pool) or 3 blocks (survivor), equal widths, separated by hairline vertical dividers `rgba(255,255,255,0.16)`, 40pt tall. Values `title2` tabular `onBrand`, labels `footnote` `onBrandSecondary`, left-aligned within each block, first block flush with the hero padding.
   - Points pool: "37" / "Points"; "1st" / "Rank".
   - Survivor: hearts / "2 lives left"; "2nd" / "Rank"; "5 of 8" / "Still in".
   - Lives value: a row of `HeartIcon` `sm` 20, gap `space.xxs`: `fill` in `lives` dark value `#FF4D7D` for each life left, `regular` `onBrandSecondary` for each life lost. Total = the pool's starting lives.

Hero height at default text: about 190pt.

#### B. Gap `space.xxl` (24)

#### C. "Picks" section (`ListGroup`)

- **Section header row** (height 44, inset 16 from the group edge, so it lines up with row content): left, "Picks" in `footnote` semibold `textSecondary`. Right, the gameweek stepper:
  - `IconButton` `back` (`CaretLeftIcon` regular 20, `textSecondary`), label "Previous gameweek". Disabled (`textDisabled`) at the pool's first gameweek.
  - "Gameweek 15" in `subhead` semibold tabular `textPrimary`, min width 104, centred.
  - `IconButton` `forward` (`CaretRightIcon` regular 20), label "Next gameweek". Disabled at the current gameweek.
  - Hit areas 44 x 44 each (fixes X3).
- **Container:** `surface`, `radius.lg`, `elevation.flat` (hairline `border`).
- **Rows:** one `ListRow` per player, in table order (same order as the Table tab). Height 52. Not pressable (as today).
  - Leading: `Avatar` 32, initial from the username, `brandSubtle` fill, `brandText` letter.
  - Title: username exactly as typed, `body` `textPrimary`, 1 line, tail truncation.
  - Your row: fill `brandSubtle`, title `bodyStrong`, then `Pill` tone `brand` "You" with `space.sm` gap. Shows "Joku", never "You" instead of the name (C13). The `brandSubtle` fill runs edge to edge inside the group, clipped by the group's radius on the first/last row.
  - Trailing: the pick, right-aligned, built as `[crest 16] [code] [ResultBadge sm 20]` with `space.xs` between crest and code and `space.sm` before the badge:
    - Code: `TeamLabel` variant `compact`, `form="code"`, text in `subhead` semibold tabular `textPrimary` ("NEW"). No coloured chip behind it; colour now lives only in the badge (X2).
    - Badge per `ResultBadge`: W/D/L tiles; waiting tile (`ClockIcon` bold) before kick-off; live tile (`LiveDot`) while the match is on.
    - Before kick-off the kick-off time sits left of the crest in `footnote` tabular `textSecondary` ("Sat 15:00"), with `space.sm` gap. During a match, "Live" in `footnote` `accentText` instead. After the result, nothing (the badge says it).
    - Double week (two picks): a `DoubleBoltIcon` fill `xs` in `double` leads, then the two picks, each `[crest][code][badge]`, separated by `space.md`. Kick-off times are dropped in this case to keep the row on one line.
  - **No pick yet, deadline not passed:** trailing "No pick yet" in `subhead` `textTertiary`. No pill for other players (pills are for your own state).
  - **Missed pick (every match in the gameweek has kicked off and the player had no pick):** trailing "Missed" `subhead` `lossText` + `ResultBadge sm` loss "L".
  - **Survivor, player out:** trailing `Pill` tone `loss` "Out" with `HeartBreakIcon` fill. Row title in `textSecondary`.
- **Footer** (only when viewing the current gameweek and some players haven't picked): "Picks show here as soon as players make them." `footnote` `textSecondary`, `space.sm` above. Not shown in the default frame.

## 3. States

### 3.1 Hero states

Each state below gives the top-line right side, the pick line and the trailing element. Stats row is unchanged unless noted. Copy is exact.

| # | State | Top line right | Pick line | Trailing |
|---|---|---|---|---|
| H1 | **Picked, match not started** (default frame) | none | Newcastle / "vs Ipswich (A) · Sat 15:00" | `CaretRightIcon` 16 `onBrandSecondary` |
| H2 | **Pick needed, more than 24h to first kick-off** | `ClockCountdownIcon` regular 16 + "Starts Sat 12:30", `onBrandSecondary` | Replaced by: "You haven't picked yet" in `title3` `onBrand`, then `space.md`, then `Button` `primary` `medium`, full width, "Make your pick" | none |
| H3 | **Pick needed, under 24h** | Same icon and "Starts today at 12:30" (or "Starts tomorrow at 12:30"), both in `warning` dark value `#F7A54A` | As H2 | none |
| H4 | **Pick needed, gameweek already started** | `LiveDot` + "Live" `onBrand` if a match is live, else nothing | "You haven't picked yet" + body `subhead` `onBrandSecondary` "Gameweek 15 has started. Teams that haven't kicked off can still be picked." + "Make your pick" button | none |
| H5 | **Your match is live** | `LiveDot` + "Live" | Newcastle / "vs Ipswich (A)" | Score in `headline` tabular `onBrand`, picked team first: "1–0" |
| H6 | **Result in, won** | none | Newcastle / "Won 2–1 vs Ipswich (A)" | "+3" in `headline` tabular `onBrand`, `space.sm`, `ResultBadge` `lg` W |
| H7 | **Result in, drew** | none | "Drew 1–1 vs Ipswich (A)" | "+1", badge D (amber, dark letter) |
| H8 | **Result in, lost** | none | "Lost 0–1 vs Ipswich (A)" | "0", badge L. Survivor: instead of "0", `HeartBreakIcon` fill 20 in `lives` dark value; match line becomes "Lost 0–1 vs Ipswich (A). You lose a life." |
| H9 | **Missed the gameweek** (all matches kicked off, no pick) | none | "You missed Gameweek 15" `title3` + "No points this week." (survivor: "You lose a life. 1 left.") `subhead` `onBrandSecondary` | `ResultBadge` `lg` L |
| H10 | **Double week on** | `Pill` double "Double week" | Two pick lines stacked, hairline `rgba(255,255,255,0.16)` between them, each with its own trailing per H1/H5/H6-H8 | per pick |
| H11 | **Survivor, you're out** | none | `HeartBreakIcon` fill 40 in `lives` dark value in place of the crest; "You're out" `title3` `onBrand`; "Out in Gameweek 9. You can still follow the table." `subhead` `onBrandSecondary`. Not pressable | none. Stats: hearts all regular, label "No lives left" |

Edge: if your pick's match is postponed, H1 with match line "vs Ipswich (A) · Postponed" and no caret (rare; follows today's data).

### 3.2 Screen states

| State | What shows |
|---|---|
| **Loading (first load)** | Header title replaced by a 120 x 16 `Skeleton.Bar`, subtitle by 80 x 12. PoolTabBar drawn normally (no data needed). Content: `SummarySkeleton`: hero block in `brand` with bars in `rgba(255,255,255,0.12)` (40 circle + 140 x 20 + 100 x 14; divider; two 48 x 22 + 40 x 12 pairs), then a `ListGroup` with 8 `Skeleton.Row`s (32 circle, 96 x 16 bar, trailing 64 x 16 bar). Pulse 1600 ms, static with reduce motion. No spinner, no "Loading" text. |
| **Refreshing** | Native refresh control; content stays. If refresh fails: toast error "Couldn't refresh" / "Check your connection and try again." |
| **Empty: nobody has picked this gameweek** | Hero as normal (H2-H4 for you). Picks group shows `EmptyState` `inline` inside the container, padding `space.lg`: `CrestTickIcon` duotone 32 (second tone `brand`), title "Nobody has picked yet", body "Picks for Gameweek 15 appear here once players make them." No action (the hero already has "Make your pick"). |
| **Empty: past gameweek with no picks** | Same inline empty state, body "Nobody picked in Gameweek 3." |
| **Error: load failed** | Header keeps the pool name if known (from navigation params), else "Pool". PoolTabBar hidden. `EmptyState` `error`, screen variant: `WarningCircleIcon` duotone 48 (second tone `warning`), title "Couldn't load PL POOL", body "Something went wrong on our side. Try again in a minute.", `Button` primary medium "Try again" (shows its loading state while retrying). |
| **Offline** | `EmptyState` `offline`: `WifiSlashIcon` duotone 48, "You're offline", "Check your connection and try again.", "Try again". |
| **Pool gone (404)** | `EmptyState` screen: `WarningCircleIcon` duotone 48, "This pool no longer exists", "The admin may have deleted it.", primary "Back to pools" (pops to My pools). |
| **Before Gameweek 1 kicks off (new pool)** | Hero H2 with "Gameweek 1". Stats: "0" Points; Rank block shows "=1st" (everyone level). Picks group as normal. |

### 3.3 Points vs survivor

| | Points pool | Survivor pool |
|---|---|---|
| Header subtitle | Premier League · Points | Premier League · Survivor |
| Hero stats | Points, Rank | Lives (hearts), Rank, Still in |
| Lost result trailing | "0" + L | Heart break + L, "You lose a life." |
| Picks rows | as specified | plus "Out" pill rows for eliminated players |
| Double week | possible (H10, bolt in rows) | never |

## 4. Copy (exact)

| Where | Text |
|---|---|
| Header subtitle | Premier League · Points |
| Tab labels | Summary, Pick, Table, Info |
| Hero top line | Gameweek 15 |
| Hero status | Starts Sat 12:30 / Starts today at 12:30 / Starts tomorrow at 12:30 / Live |
| Hero, no pick | You haven't picked yet |
| Hero, started, no pick | Gameweek 15 has started. Teams that haven't kicked off can still be picked. |
| Hero button | Make your pick |
| Match line, upcoming | vs Ipswich (A) · Sat 15:00 |
| Match line, live | vs Ipswich (A) |
| Match line, result | Won 2–1 vs Ipswich (A) / Drew 1–1 vs Ipswich (A) / Lost 0–1 vs Ipswich (A) |
| Survivor loss addition | You lose a life. |
| Missed | You missed Gameweek 15 / No points this week. / You lose a life. 1 left. |
| Out | You're out / Out in Gameweek 9. You can still follow the table. |
| Stat labels | Points, Rank, 2 lives left (1 life left, No lives left), Still in |
| Stat values | 37 / 1st / =1st / 5 of 8 |
| Section header | Picks |
| Stepper | Gameweek 15 |
| You pill | You |
| Row trailing text | Sat 15:00 / Live / No pick yet / Missed |
| Out pill | Out |
| Double week pill | Double week |
| Footer | Picks show here as soon as players make them. |
| Empty | Nobody has picked yet / Picks for Gameweek 15 appear here once players make them. / Nobody picked in Gameweek 3. |
| Errors | Couldn't load PL POOL / Something went wrong on our side. Try again in a minute. / You're offline / Check your connection and try again. / This pool no longer exists / The admin may have deleted it. / Try again / Back to pools |
| Refresh toast | Couldn't refresh / Check your connection and try again. |

Accessibility labels:
- Hero pick line: "Your pick for Gameweek 15, Newcastle, away at Ipswich, Saturday 15:00. Opens the Pick tab."
- Stats: "Points, 37", "Rank, 1st".
- Picks row: "nosa, Nottingham Forest, Monday 20:00, not played yet" (full team name from `team.name`, never the code).
- Pick tab with dot: "Pick, pick needed".

## 5. Icons

| Where | Icon | Weight, size, colour |
|---|---|---|
| Back | `CaretLeftIcon` | regular 24 `textPrimary` |
| Tabs | `HouseIcon`, `CrestTickIcon`, `RankingIcon`, `InfoIcon` | 24; fill `brandText` active, regular `textSecondary` inactive |
| Hero status | `ClockCountdownIcon` | regular 16, `onBrandSecondary` (warning value under 24h) |
| Hero pick line caret | `CaretRightIcon` | regular 16 `onBrandSecondary` |
| Hero lives | `HeartIcon` | fill / regular 20 |
| Hero loss in survivor, out | `HeartBreakIcon` | fill 20 / 40, `lives` dark value |
| Double week | `DoubleBoltIcon` (custom) | fill 16 `double` (rows) / in Pill on hero |
| Stepper | `CaretLeftIcon`, `CaretRightIcon` | regular 20 `textSecondary` |
| Result badges | `ResultBadge` (W/D/L letters, `ClockIcon` bold 16 for waiting, `LiveDot` for live) | per design-system 7.11 |
| Out pill | `HeartBreakIcon` | fill 16 `lossText` |
| Empty | `CrestTickIcon` | duotone 32, second tone `brand` |
| Error / offline | `WarningCircleIcon` / `WifiSlashIcon` | duotone 48 |

No emoji. No icon in a pastel circle. The only filled containers are the hero, avatars, badges and pills.

## 6. Behaviour

- **Small screens (SE, 375 x 667):** header 64 (20 + 44) + tab bar 56 leaves 547pt. Hero (~190) plus the section header and the first 5 rows fit above the fold. Usernames truncate with an ellipsis before the trailing pick; the trailing pick never truncates.
- **Large screens (430pt):** same layout, wider gaps; hero and list stretch to `layout.maxContentWidth` 600, centred beyond that. Type does not scale up.
- **Large text (multiplier above 1.3):** picks rows stack: username on line 1, `[time] [crest] [code] [badge]` on line 2, left-aligned under the name. The hero stats row wraps to a 2 x 2 grid. Tab labels capped at 1.3.
- **Dark mode:** hero `brand` dark `#3A0F45` on `bg` `#110C15`, no border needed (contrast is enough). Group `surface` `#1B1520` with hairline `#2E2735`. You row `brandSubtle` `#2A2033`.
- **Gameweek stepper:** changes only the Picks list; the hero always shows the current gameweek.
- **Live updates:** none beyond pull-to-refresh and refresh on focus (today's behaviour).

## 7. Sample data for the prototype

Pool **PL POOL**, Premier League, points, 8 players, current gameweek 15. You are **Joku**.

Gameweek 15 fixtures (home first, used across the three pool prototypes):

| Kick-off | Home | Away | At 13:10 Saturday |
|---|---|---|---|
| Sat 12:30 | Manchester City (MCI) | Chelsea (CHE) | Live, 1–0 |
| Sat 15:00 | Fulham (FUL) | Brentford (BRE) | not started |
| Sat 15:00 | Liverpool (LIV) | Leeds (LEE) | not started |
| Sat 15:00 | Ipswich (IPS) | Newcastle (NEW) | not started |
| Sat 15:00 | Brighton (BRI) | Everton (EVE) | not started |
| Sat 17:30 | Arsenal (ARS) | Bournemouth (BOU) | not started |
| Sun 14:00 | Coventry (COV) | Aston Villa (AST) | not started |
| Sun 14:00 | Crystal Palace (CRY) | Manchester United (MUN) | not started |
| Sun 16:30 | Hull City (HUL) | Tottenham (TOT) | not started |
| Mon 20:00 | Sunderland (SUN) | Nottingham Forest (NOT) | not started |

Default frame (H1), Picks list for Gameweek 15, in table order:

| Player | Avatar | Pick | Trailing |
|---|---|---|---|
| Joku (You) | J | Newcastle | Sat 15:00 · NEW · waiting badge |
| nosa | N | Nottingham Forest | Mon 20:00 · NOT · waiting |
| davidnjoku12 | D | Brentford | Sat 15:00 · BRE · waiting |
| Buta | B | Aston Villa | Sun 14:00 · AST · waiting |
| Killian | K | Brighton | Sat 15:00 · BRI · waiting |
| Eis | E | Sunderland | Mon 20:00 · SUN · waiting |
| umeh | U | Brighton | Sat 15:00 · BRI · waiting |
| Hanz | H | none | No pick yet |

Hero: Newcastle, "vs Ipswich (A) · Sat 15:00"; Points 37; Rank "1st" (Joku and nosa are level on 37 points and +21 goal difference; Joku has scored 38 goals to nosa's 35).

Other frames to draw:
- **H2 pick needed:** same pool, clock Friday 11 December 2026, 10:00, Joku has no pick. Top line "Starts Sat 12:30".
- **H5 live:** clock Saturday 15:40, Ipswich 0–1 Newcastle; Joku's row trailing "Live · NEW · live badge".
- **H6 results in:** clock Monday 14 December 22:15. Joku's Newcastle won 2–1 at Ipswich ("+3", Points 40). Rows: nosa NOT D (Sunderland 1–1 Nottingham Forest), davidnjoku12 BRE W, Buta AST L, Killian BRI W, Eis SUN D, umeh BRI W, Hanz "Missed" L.
- **Previous gameweek (stepper back to 14):** every row shows W/D/L badges; nosa MUN W (Manchester United 3–1 Coventry).
- **Double week row (H10 and rows):** Buta playing a double week: Aston Villa and Arsenal. Row trailing: bolt · AST · waiting · ARS · waiting.
- **Tie:** set Joku's goals scored to 35. Hero rank reads "=1st".
- **Survivor variant:** pool **LAST MAN STANDING**, Premier League, survivor, 3 lives. Joku has 2 lives left, rank 2nd, still in 5 of 8. Eis, umeh and Hanz show the "Out" pill. Out frame (H11): log in as Hanz, "Out in Gameweek 6".
- **Loading, empty, error, offline** frames per 3.2.

## 8. Prototype interactions

- Tap the hero pick line or "Make your pick": go to the Pick tab.
- Tap the stepper arrows: switch the Picks list between gameweeks 14 and 15.
- Tap a player in the Picks list: open their picks page, the same as tapping them in the Table (Michael, 2026-12-20). VoiceOver hint "Opens picks." No chevron, as the chips fill the trailing space.
- Tap tabs: switch to the Make Pick and Table prototypes.
- Tap Back: My pools (static placeholder).

## 9. Changes from Michael's prototype review (2026-12-13)

- **Rank shows the position only:** "1st", "=1st", "2nd". Never "1st of 8". ("Still in" in survivor pools keeps "5 of 8", because that number is a count, not a rank.)
- **Picks rows align across rows.** The trailing pick is a fixed 4-column grid, the same in every row: kick-off or status text 70pt right-aligned, crest 20, code 34 (tabular), badge 20, with 6pt gaps. A double week stacks two of these grids, with the bolt in the first row's text column. Crests are 20 here, not 16.
- **Leading icons sit in a fixed 28pt slot** in every list row, so titles start at the same x whatever the glyph's shape.
- **Every list row has 12pt top and bottom padding** on top of its minimum height, so two-line rows never touch the divider.

### Change 2 (Michael, 2026-12-13): picks rows go back to one chip

Michael: "I think it's better to have a background color over the name of the team and there's no need for the crest. Because once you add those three things, it just looks too long and colors are everywhere and it's unorganized. So let's keep the older format... more in tune to the design."

This **replaces** the trailing pick described in 2.3.C, and the "Picks rows align across rows" grid above:
- **Trailing:** one `TeamResultChip`. The 3-letter code in `subhead` semibold tabular, min width 52, height 28, padding 0 10, radius 8, right-aligned. No kick-off time, no crest, no separate ResultBadge.
- **Chip colours by result:**

  | Result | Background | Text |
  |---|---|---|
  | Win | `winSubtle` | `winText` |
  | Draw | `drawSubtle` | `drawText` |
  | Loss or missed | `lossSubtle` | `lossText` |
  | Waiting, not played or live | `waitingSubtle` | `waitingText` |

- **Double week:** `DoubleBoltIcon` fill 16 `double`, then two chips, gap 6.
- **Unchanged:** No pick yet, and the survivor Out pill.
- **Accessibility:** each chip's label is the full team name plus the result ("Newcastle, won" / "Newcastle, not played yet"), so screen readers don't rely on colour.
- **Hero:** keeps its crest and result badge, since it's one item rather than a list.
