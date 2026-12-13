# Survivor Pool design system

Version 1, 2026-12-12. Approved basis: brand direction B (deep purple and green), Phosphor icons, product name "Survivor Pool" (two words). Result colours per Michael, 2026-12-12: win green, draw amber, loss red, waiting grey.

Updated 2026-12-13: new app icon and login mark (4.6), per Michael. The crest-tick app icon is retired; `CrestTickIcon` stays as an in-app icon.

This file is the source of truth for colour, type, spacing, icons and components. Copy rules live in `voice.md`. Finding IDs (C1, K4, P11...) refer to `audit-2026-12-12.md`.

Rules that apply everywhere:
- Screens use tokens and shared components only. No hex values, no font sizes, no `colors.x + '20'` alpha strings in screen code.
- No emoji or Unicode symbols as UI (no ⚡ ✓ ✗ •). Icons come from the `Icon` component.
- No `Alert.alert` or `alert()` for outcomes or errors. Toasts, inline errors and `ConfirmSheet` only (spec: `specs/toast-and-confirm-sheet.md`).
- Weights 400, 600 and 700 only. Minimum text size 12.
- Every component works in light and dark mode, at iPhone SE width (375pt) and at the largest accessibility text size.

---

## 1. Colour

### 1.1 Principles

- **Purple is the brand.** Hero blocks, the active tab, selected states, the wordmark. The app icon is separate artwork (4.6); its navy `#010c22` is an asset colour for the splash and Android icon background, not a UI token. Same hue in both themes, so light mode no longer looks like a different app (K1).
- **Green means "do this" and "you won".** The primary button, the live dot and win results. Nothing decorative is green.
- **Neutrals lean slightly purple**, so greys sit with the brand instead of looking like stock iOS grey.
- **Meaning colours are fixed per concept** and used for nothing else: win green, draw amber, loss red, waiting grey, lives crimson, double week blue, warning orange, danger red.
- **Every semantic colour has a `Subtle` variant** for pill and row backgrounds, and a `Text` variant where the base fails 4.5:1 as text. Tints are tokens, never string alpha hacks (K4).
- **"You" is not a colour.** Your row gets `brandSubtle` plus a "You" pill. Blue is no longer the "you" colour (K2).

### 1.2 Raw palette

Defined in `src/theme/palette.js`. Screens never import this file; it only feeds the semantic tokens.

| Scale | Values |
|---|---|
| Purple | 950 `#110C15` (dark bg), 900 `#2C0734`, 850 `#3A0F45`, 800 `#3D0A49` (brand), 700 `#4E1A5B`, 600 `#66297A`, 300 `#D3B3E2`, 200 `#D9C8E0`, 100 `#F1EAF5` |
| Green | 400 `#3DF59A`, 450 `#4ADE8B`, 500 `#00F07D`, 550 `#00D66F`, 600 `#00BD61`, 650 `#00D16C`, 700 `#0E8345`, 750 `#0A713A`, 800 `#007A3D`, 850 `#006E37`, 100 `#DDF7E9`, 120 `#E0F4E8`, 950 `#0E3322`, 960 `#10301F` |
| Neutral (light) | 0 `#FFFFFF`, 25 `#F6F4F8`, 50 `#EFECF3`, 75 `#ECEAF0`, 100 `#E9E6EE`, 150 `#E4E0EA`, 200 `#C9C2D3`, 400 `#ADA6B8`, 500 `#6B6378`, 600 `#5C5468`, 900 `#1B1422` |
| Neutral (dark) | 0 `#0B080E`, 50 `#110C15`, 100 `#1B1520`, 150 `#241D2A`, 175 `#2A2431`, 200 `#2E2735`, 250 `#342C3B`, 300 `#423A4B`, 500 `#5B5465`, 600 `#928A9E`, 700 `#B8AFC3`, 750 `#C9C1D3`, 900 `#F5F2F8` |
| Red | 300 `#FF7A8B`, 600 `#C8243A`, 700 `#B01F33`, 100 `#FBE5E8`, 950 `#3A1620` |
| Crimson (lives) | 300 `#FF6E93`, 400 `#FF4D7D`, 600 `#D7144E`, 700 `#B30E40`, 100 `#FCE4EC`, 950 `#3D1424` |
| Amber (draw) | 400 `#FFC233`, 500 `#F2B01E`, 700 `#8A5A00`, 100 `#FDF1D6`, 950 `#3A2C0C`, ink `#2B1A00` |
| Orange (warning) | 400 `#F7A54A`, 600 `#C25E0A`, 700 `#9A4405`, 100 `#FEF3E2`, 950 `#3A2510` |
| Blue (double week) | 300 `#9DBEFF`, 400 `#7AA7FF`, 600 `#2563EB`, 700 `#1D4FC4`, 100 `#E3ECFD`, 950 `#14213D` |

The brand purple is `#3D0A49`, one step lighter and slightly bluer than the old `#37003C`, so it doesn't go muddy on dark wallpapers or in the dark theme. The primary green is `#00D66F` in light mode and `#00F07D` in dark (the old `#00FF85`, slightly calmer).

### 1.3 Semantic tokens

`src/theme/tokens.js` exports `light` and `dark` objects with identical keys.

**Surfaces and text**

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#F6F4F8` | `#110C15` | Screen background |
| `surface` | `#FFFFFF` | `#1B1520` | Grouped lists, cards, tab bars |
| `surfaceRaised` | `#FFFFFF` | `#241D2A` | Sheets, menus (with `elevation.raised`) |
| `surfaceSunken` | `#EFECF3` | `#0B080E` | Text fields, segmented track |
| `border` | `#E4E0EA` | `#2E2735` | Hairline dividers, card outlines |
| `borderStrong` | `#C9C2D3` | `#423A4B` | Unselected option cards, stepper outlines |
| `pressed` | `rgba(27,20,34,0.06)` | `rgba(245,242,248,0.08)` | Pressed overlay for rows, icon buttons, secondary buttons |
| `overlay` | `rgba(17,12,21,0.48)` | `rgba(0,0,0,0.6)` | Sheet scrim |
| `skeleton` | `#ECE8F0` | `#251E2B` | Skeleton shapes |
| `textPrimary` | `#1B1422` | `#F5F2F8` | Body text, titles |
| `textSecondary` | `#5C5468` | `#B8AFC3` | Subtitles, labels, inactive tabs, neutral icons |
| `textTertiary` | `#6B6378` | `#928A9E` | Placeholders, footnotes, chevrons, lost-life hearts |
| `textDisabled` | `#ADA6B8` | `#5B5465` | Disabled labels (exempt from contrast rules) |
| `disabledFill` | `#E9E6EE` | `#2A2431` | Disabled button fill |

**Brand and action**

| Token | Light | Dark | Use |
|---|---|---|---|
| `brand` | `#3D0A49` | `#3A0F45` | Brand fills: hero block, settings squircles |
| `onBrand` | `#FFFFFF` | `#FFFFFF` | Text and icons on `brand` |
| `onBrandSecondary` | `#D9C8E0` | `#D9C8E0` | Secondary text on `brand` |
| `brandText` | `#3D0A49` | `#D3B3E2` | Brand as text or icon on surfaces: active tab, selected radio, text buttons, wordmark |
| `brandSubtle` | `#F1EAF5` | `#2A2033` | "You" row, selected option card fill, Admin pill, avatar fill |
| `accent` | `#00D66F` | `#00F07D` | Primary button fill, live dot (dark) |
| `accentPressed` | `#00BD61` | `#00D16C` | Primary button pressed |
| `onAccent` | `#22062A` | `#22062A` | Label on `accent` (deep purple, not white) |
| `accentText` | `#007A3D` | `#3DF59A` | Green as text or icon on surfaces, live dot (light) |
| `accentSubtle` | `#DDF7E9` | `#0E3322` | Rarely; success banner fill |

**Results and game states**

| Token | Light | Dark | Use |
|---|---|---|---|
| `win` | `#0E8345` | `#0E8345` | W badge fill (white letter) |
| `winText` | `#0A713A` | `#4ADE8B` | Win text and icons, rank up |
| `winSubtle` | `#E0F4E8` | `#10301F` | Win pill and row tint, "Picked" pill |
| `draw` | `#F2B01E` | `#F2B01E` | D badge fill (dark letter) |
| `onDraw` | `#2B1A00` | `#2B1A00` | Letter on `draw` |
| `drawText` | `#8A5A00` | `#FFC233` | Draw text and icons |
| `drawSubtle` | `#FDF1D6` | `#3A2C0C` | Draw pill and row tint |
| `loss` | `#C8243A` | `#C8243A` | L badge fill (white letter), missed pick |
| `lossText` | `#B01F33` | `#FF7A8B` | Loss text and icons, rank down |
| `lossSubtle` | `#FBE5E8` | `#3A1620` | Loss pill, "Out" pill |
| `waiting` | `#6B6378` | `#928A9E` | Waiting icon: no pick yet, result pending, match not played |
| `waitingText` | `#5C5468` | `#B8AFC3` | Waiting text |
| `waitingSubtle` | `#ECEAF0` | `#2A2431` | Waiting badge fill, "Pick needed" pill |
| `lives` | `#D7144E` | `#FF4D7D` | Hearts you still have, shield heart |
| `livesText` | `#B30E40` | `#FF6E93` | Lives as text |
| `livesSubtle` | `#FCE4EC` | `#3D1424` | Lives pill |
| `double` | `#2563EB` | `#7AA7FF` | Double-week bolt |
| `doubleText` | `#1D4FC4` | `#9DBEFF` | Double-week text |
| `doubleSubtle` | `#E3ECFD` | `#14213D` | Double-week pill and card tint |
| `warning` | `#C25E0A` | `#F7A54A` | Deadline under 24 hours (clock icon) |
| `warningText` | `#9A4405` | `#F7A54A` | Warning text |
| `warningSubtle` | `#FEF3E2` | `#3A2510` | Warning banner fill |
| `danger` | `#C8243A` | `#C8243A` | Destructive button fill (white label), delete squircle |
| `dangerText` | `#B01F33` | `#FF7A8B` | Destructive text buttons and rows, inline errors |
| `dangerSubtle` | `#FBE5E8` | `#3A1620` | Error banner fill |

**Toast** (the toast is a dark chip in both themes, see 7.9)

| Token | Light | Dark |
|---|---|---|
| `toastBg` | `#2A2230` | `#342C3B` |
| `toastBorder` | none | `#423A4B` |
| `toastText` | `#F5F2F8` | `#F5F2F8` |
| `toastTextSecondary` | `#C9C1D3` | `#C9C1D3` |
| `toastSuccess` | `#4ADE8B` | `#4ADE8B` |
| `toastError` | `#FF7A8B` | `#FF7A8B` |
| `toastInfo` | `#C9C1D3` | `#C9C1D3` |
| `toastAction` | `#3DF59A` | `#3DF59A` |

**Status bar:** `statusBar: 'dark-content'` light, `'light-content'` dark. On the brand hero and login, always `'light-content'`.

### 1.4 Hue separation (draw, double week, warning)

Michael's decision makes draw amber, which was also the planned double-week colour. They now never share a hue:
- **Draw = amber** (`#F2B01E` fill with a dark letter). It only ever appears as a D badge or a "Drew" text.
- **Double week = blue** (`#2563EB` light, `#7AA7FF` dark). Blue is otherwise unused now that it no longer marks "you". A blue bolt reads as "power-up", and it sits on the purple brand without clashing.
- **Warning = orange** (`#C25E0A`), used only for the deadline clock under 24 hours and warning banners. It never appears inside a result badge.

In Player picks a double-week row shows a blue bolt beside two badges that may be amber. The bolt and the badge differ in hue, in shape (glyph vs letter tile) and in role (the bolt is leading, the badge trailing), so they can't be read as one thing.

### 1.5 Contrast (WCAG 2.2, computed)

Body text needs 4.5:1, large text (24pt, or 18.7pt bold) and icons 3:1.

| Pair | Light | Dark |
|---|---|---|
| `textPrimary` on `bg` / `surface` | 16.4 / 17.9 | 17.4 / 16.1 |
| `textSecondary` on `surface` / `bg` | 7.2 / 6.6 | 8.5 / 9.2 |
| `textTertiary` on `surface` / `bg` / `surfaceSunken` (placeholders) | 5.7 / 5.2 / 4.9 | 5.4 / 5.8 / 6.0 |
| `onBrand` on `brand` | 15.7 | 15.7 |
| `brandText` on `surface` (active tab, text buttons) | 15.7 | 9.6 |
| `onAccent` on `accent` (primary button) / on `accentPressed` | 9.6 / 7.5 | 12.2 / 9.2 |
| `accentText` on `surface` | 5.5 | 12.5 |
| White on `win` / `loss` / `danger` (badges, destructive button) | 4.8 / 5.6 / 5.6 | same fills, same ratios |
| `onDraw` on `draw` (D badge) | 8.8 | 8.8 |
| `winText` on `winSubtle` | 5.3 | 8.3 |
| `drawText` on `drawSubtle` | 5.3 | 8.4 |
| `lossText` / `dangerText` on `surface` | 6.4 | 7.2 |
| `dangerText` on `dangerSubtle` | 5.7 | 6.4 |
| `waitingText` on `waitingSubtle` | 6.0 | 7.1 |
| `livesText` on `livesSubtle` | 5.7 | 6.0 |
| `doubleText` on `doubleSubtle` | 6.0 | 8.6 |
| `warningText` on `warningSubtle` / `surface` | 6.0 / 6.6 | 6.8 / 8.9 |
| Icons on `surface`: `lives`, `double`, `warning`, `waiting`, `danger` | 5.1, 5.2, 4.3, 5.7, 5.6 | 5.6, 7.5, 8.9, 5.4, 4.4 |
| `toastText` / `toastTextSecondary` / `toastAction` on `toastBg` | 13.8 / 8.8 / 10.8 | 12.1 / 7.7 / 9.4 |

Known low pairs, accepted:
- The primary button fill against a white screen is 1.9:1. The button is identified by its label (9.6:1) and position, which is the same trade-off the Premier League app makes.
- The amber D badge against a white surface is 1.9:1. The letter carries the meaning at 8.8:1.
- Text fields are identified by their label and fill, not a border, so `borderStrong` (1.7:1) is not relied on.
- Disabled text is exempt.

---

## 2. Type

Platform font: SF Pro on iOS, Roboto on Android (`fontFamily` left unset). No custom fonts. That keeps the app "not over the top" and gets Dynamic Type for free.

Weights: `regular` 400, `semibold` 600, `bold` 700. On Android `semibold` maps to `'500'` (Roboto Medium), because Roboto has no 600 and RN snaps it to bold. `src/theme/typography.js` handles this with `Platform.select`.

| Style | Size / line height | Weight | Use |
|---|---|---|---|
| `display` | 34 / 41 | bold, tabular | Hero numbers: total points on Summary, invite code on the success screen |
| `title1` | 28 / 34 | bold | Large screen titles (tab roots), wordmark |
| `title2` | 22 / 28 | bold | Hero headings, stat values, empty-state titles at full screen |
| `title3` | 20 / 25 | semibold | Sheet titles, card titles, pool name in the hero |
| `headline` | 17 / 22 | semibold | Large button labels, standard header title, row titles that lead |
| `body` | 16 / 22 | regular | Default text, list row titles |
| `bodyStrong` | 16 / 22 | semibold | Emphasis in body, your own row in tables |
| `subhead` | 15 / 20 | regular | Row subtitles, toast title, medium button labels (semibold) |
| `footnote` | 13 / 18 | regular | Helper text, inline errors, field labels (semibold), section headers (semibold) |
| `caption` | 12 / 16 | regular | Tab labels, table column headers, timestamps |
| `captionStrong` | 12 / 16 | semibold | Pill and badge labels, active tab label |
| `code` | 28 / 34 | semibold, tabular, letterSpacing 2 | Invite code entry and display |

Rules:
- `letterSpacing: 0` is set explicitly on every style except `code`. That stops the iOS attribute carry-over seen in T8 and CP10.
- No upper-case labels. Field labels, section headers and stat labels are sentence case. The `overline` style is dropped (T3).
- **Tabular numbers** (`fontVariant: ['tabular-nums']`) on every number that sits in a column or changes in place: table columns, stat values, points, lives counts, countdowns, scores, gameweek numbers in lists. `typography.js` exports `tabular` to spread into any style.
- Negative numbers use the real minus sign U+2212 ("−3"). Positive deltas keep "+" (T5).
- Scores use an en dash with no spaces: "2–1".
- **Dynamic Type:** `allowFontScaling` stays on. `maxFontSizeMultiplier`: 1.6 for body styles, 1.3 for `caption`/`captionStrong` in tab bars, pills and badges, 1.2 for `display` and `code`. Tables switch to a stacked row layout above multiplier 1.3 (X4).
- Truncation: one line with tail ellipsis for pool, player and team names in rows. Team names keep today's display (see TeamLabel).

---

## 3. Spacing, radius, elevation, layout, motion

### 3.1 Spacing (4pt scale)

| Token | Value | Typical use |
|---|---|---|
| `space.xxs` | 2 | Icon-to-label gap in tabs |
| `space.xs` | 4 | Pill icon-to-label, label-to-field |
| `space.sm` | 8 | Gap inside rows, between stacked buttons |
| `space.md` | 12 | Row vertical padding, card inner gaps |
| `space.lg` | 16 | Screen gutter, row horizontal padding, card padding |
| `space.xl` | 20 | Sheet padding (horizontal) |
| `space.xxl` | 24 | Gap between sections |
| `space.xxxl` | 32 | Above full-screen empty states, below hero |
| `space.huge` | 48 | Large breaks (login mark to form) |

No negative margins. No values outside the scale. `StyleSheet.hairlineWidth` for dividers.

### 3.2 Radius (four values)

| Token | Value | Use |
|---|---|---|
| `radius.sm` | 6 | Result badges, settings squircles (28pt), crest placeholders |
| `radius.md` | 10 | Buttons, text fields, segmented control, steppers |
| `radius.lg` | 14 | Grouped lists, cards, toasts, sheet top corners, option cards |
| `radius.full` | 999 | Pills, avatars, round icon buttons |

One exception: the login mark (4.6) is an image clipped to the iOS app-icon ratio, 22.37% of its size (20 at 88pt). It is not a token and is used nowhere else.

### 3.3 Elevation (two levels)

| Token | Light | Dark | Use |
|---|---|---|---|
| `elevation.flat` | No shadow. Hairline `border` | No shadow. `surface` against `bg`, plus hairline `border` | Everything in the page: grouped lists, cards, tab bars |
| `elevation.raised` | iOS shadowColor `#120A18`, offset 0/8, opacity 0.12, radius 24. Android `elevation: 8` | Same, opacity 0.40. Plus 1pt `border` on top edge | Things that float: toasts, sheets, sticky bottom bars |

No glow shadows, no coloured shadows (the green `glow` preset in `colors.js` goes).

### 3.4 Layout

| Token | Value |
|---|---|
| `layout.gutter` | 16 |
| `layout.maxContentWidth` | 600 (centre content on Android tablets and wide phones in landscape) |
| `layout.rowMinHeight` | 52 single line, 64 with subtitle |
| `layout.hitTarget` | 44 minimum; use `hitSlop` to reach it |
| `layout.headerHeight` | 44 standard, 52 + title block for large |
| `layout.tabBarHeight` | 56 (pool tabs), 49 + safe area (bottom tabs) |
| `layout.bottomBarHeight` | 52 button + 12 top + safe-area bottom (sticky confirm bars) |

Small screens: design at 375 x 667 (iPhone SE). Each Create Pool step, each sheet and the Sign in form must fit without scrolling at default text size. Large screens (430pt+): same layout, more white space; do not scale type.

### 3.5 Motion

| Token | Value | Use |
|---|---|---|
| `motion.fast` | 150 ms | Pressed states, toggles |
| `motion.base` | 250 ms | Sheet and toast in |
| `motion.slow` | 350 ms | Skeleton pulse half-cycle is 800 ms; nothing else slower |
| Easing | `Easing.out(Easing.cubic)` in, `Easing.in(Easing.cubic)` out | |

When `AccessibilityInfo.isReduceMotionEnabled()` is true: sheets and toasts fade instead of slide, skeletons don't pulse, the live dot doesn't pulse.

---

## 4. Icons

### 4.1 Package

`phosphor-react-native` 3.x (3.0.6 checked on npm, 2026-12-12) with its peer `react-native-svg`. Both need a new EAS build.
- In 3.x the components are exported with an `Icon` suffix: `HeartIcon`, `TrophyIcon`. The bare names (`Heart`) still work but are marked deprecated. Use the suffixed names.
- Weights: `regular`, `bold`, `fill`, `duotone` (we don't use `thin` or `light`).
- Duotone takes `duotoneColor` and `duotoneOpacity` (default 0.2).
- Import per icon (tree-shaken). Only `src/components/Icon.js` imports from the package.
- Pin the exact version in `package.json` and check the release on npm before installing.

Every name in the inventory below was checked against the 3.0.6 package contents.

### 4.2 Rules

- **One family.** Phosphor plus three custom icons drawn to the same grid. No Ionicons once migration is done (the Google "G" uses the official asset, not an icon font).
- **Weight encodes state:**
  - `regular`: default. Rows, inactive tabs, buttons, inline.
  - `fill`: active, selected or a state. Active tab, lives you have, double week on, "Picked", pill icons, toast icons.
  - `bold`: only at 16 and below, inside pills and badges, where regular strokes go thin.
  - `duotone`: only at 32 and above. Empty states, format option cards, success screen. Second tone is the concept colour at the default 0.2 opacity.
- **Sizes:** `xs` 16 (pills, beside caption text), `sm` 20 (rows, body text, button icons), `md` 24 (tabs, header actions, back), `lg` 32 (option cards, chooser rows), `xl` 48 (empty states, success).
- **Touch targets** stay at least 44pt whatever the glyph size.
- **Colour rule:** an icon is coloured only when the colour means something, always the same colour for that concept. Everything else is `textSecondary` in rows and `textPrimary` in headers. The active tab is `brandText`.
- **Containers:** bare by default. A shape only when the shape carries information: avatar, result badge, status pill, team crest, settings squircle. Feature icons are never put in a pastel circle (S8).
- **Accessibility:** icons are decorative (`accessible={false}`) unless they are the only label, in which case the parent gets `accessibilityLabel`. An icon-only button without a label is a review failure.

### 4.3 Colour by concept

| Concept | Token | Notes |
|---|---|---|
| Lives you still have | `lives` | `Heart` fill |
| Lives lost | `textTertiary` | `Heart` regular |
| Double week | `double` (blue) | Custom double bolt; fill when on, regular when available |
| Win | `win` / `winText` | Badge fill / text and icon |
| Draw | `draw` / `drawText` (amber) | Badge fill / text and icon |
| Loss, missed pick | `loss` / `lossText` | A missed pick after the deadline is a loss |
| Waiting: no pick yet, result pending, match not played | `waiting` / `waitingText` (grey) | Includes the "Pick needed" pill before the deadline |
| Live | `accentText` (light), `accent` (dark) | 8pt pulsing dot, a component not a glyph |
| Deadline under 24 hours | `warning` | Only the deadline clock and its text. The pick pill stays grey |
| Rank up / down / same | `winText` / `lossText` / `textTertiary` | |
| Admin | `brandText` | `Crown` in the Admin pill |
| Destructive | `danger` / `dangerText` | Delete pool, delete account only |
| Survivor format | `lives` | Custom shield heart |
| Everything else | `textSecondary` (rows), `textPrimary` (headers), `brandText` (active, selected) | |

### 4.4 Inventory

Semantic name is what screens pass to `<Icon name=... />`. Component is the `phosphor-react-native` 3.x export.

| Semantic name | Component | Weight / colour |
|---|---|---|
| `lives` | `HeartIcon` | fill `lives` (have) / regular `textTertiary` (lost) |
| `lifeLost` | `HeartBreakIcon` | fill `lives` |
| `eliminated` | `HeartBreakIcon` + "Out" pill | fill `lossText` |
| `doubleWeek` | custom `DoubleBoltIcon` (fallback `LightningIcon`) | fill when on / regular when available, `double` |
| `win` / `draw` / `loss` (tight spaces only) | `CheckCircleIcon` / `MinusCircleIcon` / `XCircleIcon` | fill, result colour. Prefer `ResultBadge` |
| `picked` | `CheckCircleIcon` | fill `winText`, in "Picked" pill |
| `pickNeeded` | `CircleDashedIcon` | regular `waiting`, in "Pick needed" pill |
| `pending` | `ClockIcon` | bold 16 `waiting`, inside the waiting badge |
| `missed` | `ProhibitIcon` | regular `lossText` |
| `deadline` | `ClockCountdownIcon` | regular, neutral; `warning` under 24h |
| `locked` | `LockSimpleIcon` | regular, neutral |
| `points` | `TrophyIcon` | regular neutral / fill in pills; duotone second tone `brand` |
| `table` | `RankingIcon` | regular / fill active |
| `rankUp` / `rankDown` / `rankSame` | `CaretUpIcon` / `CaretDownIcon` / `MinusIcon` | fill |
| `admin` | `CrownIcon` | fill `brandText` |
| `inviteCode` | `TicketIcon` | regular |
| `share` | `ExportIcon` (iOS) / `ShareNetworkIcon` (Android) | regular |
| `copy` | `CopyIcon` | regular |
| `survivor` | custom `ShieldHeartIcon` | duotone 32-48 / regular 20; `lives` |
| `competition` (fallback when no crest) | `SoccerBallIcon` | regular |
| `players` | `UsersThreeIcon` | regular |
| `timesPerTeam` | `RepeatIcon` | regular |
| `tabSummary` | `HouseIcon` | regular / fill active |
| `tabPick` | custom `CrestTickIcon` | regular / fill active |
| `tabTable` | `RankingIcon` | regular / fill active |
| `tabInfo` | `InfoIcon` | regular / fill active |
| `tabPools` | `SoccerBallIcon` | regular / fill active |
| `tabNewPool` | `PlusCircleIcon` | regular / fill active |
| `tabProfile` | `UserCircleIcon` | regular / fill active |
| `editProfile` | `UserCircleIcon` | fill, white on brand squircle |
| `changePassword` | `PasswordIcon` | same |
| `archive` | `ArchiveIcon` | same; duotone 48 for empty state |
| `notifications` | `BellIcon` | same |
| `reminders` | `AlarmIcon` | same |
| `results` | `SoccerBallIcon` | same |
| `appearance` | `CircleHalfIcon` | same |
| `support` | `EnvelopeIcon` | same |
| `help` | `QuestionIcon` | same |
| `terms` / `privacy` | `FileTextIcon` / `LockKeyIcon` | same |
| `signOut` | `SignOutIcon` | regular, plain row, neutral |
| `deleteAccount` | `TrashIcon` | fill, white on `danger` squircle |
| `success` (toast) | `CheckCircleIcon` | fill `toastSuccess` |
| `error` (toast, inline error) | `WarningCircleIcon` | fill `toastError` / `dangerText` |
| `info` (toast) | `InfoIcon` | fill `toastInfo` |
| `undo` | `ArrowCounterClockwiseIcon` | regular (not shown by default; the action is a text label) |
| `warning` | `WarningIcon` | fill `warning` |
| `offline` | `WifiSlashIcon` | duotone 48, neutral |
| `errorState` | `WarningCircleIcon` | duotone 48, `warning` second tone |
| `back` / `forward` / `close` | `CaretLeftIcon` / `CaretRightIcon` / `XIcon` | regular |
| `search` / `edit` / `add` / `remove` | `MagnifyingGlassIcon` / `PencilSimpleIcon` / `PlusIcon` / `MinusIcon` | regular |
| `showPassword` / `hidePassword` | `EyeIcon` / `EyeSlashIcon` | regular |
| `selected` | `CheckIcon` | bold `brandText` (list selection), `CheckCircleIcon` fill for option rows |
| `signInApple` / `signInGoogle` | `AppleLogoIcon` / official Google "G" asset | Apple uses the native button where possible |

### 4.5 Custom icons

Draw on Phosphor's grid so they sit in the family:
- `viewBox="0 0 256 256"`, live area 16 to 240.
- Draw as centreline strokes: `strokeLinecap="round"`, `strokeLinejoin="round"`, `fill="none"`. Stroke width 16 for `regular`, 24 for `bold`.
- `fill` weight: solid shapes. Inner details are knocked out with an SVG `Mask`, never painted in a background colour.
- `duotone` weight: the `regular` drawing plus the main shape filled at `duotoneOpacity` 0.2 in `duotoneColor`, painted underneath.
- Colour comes from the `color` prop (stroke and fill).
- Ship as components in `src/components/icons/` with the same props as Phosphor (`size`, `color`, `weight`, `duotoneColor`, `duotoneOpacity`), registered in the `Icon` map.
- Check each at 16, 20, 24 and 48 next to `HeartIcon`, `LightningIcon` and `HouseIcon` before shipping.

#### DoubleBoltIcon (double week)

Two bolts built from Phosphor's own `Lightning` centreline (`m96 240 16-80-64-24L160 16l-16 80 64 24Z`), so the angles match the stock icon.

- **Front bolt** (the stock bolt scaled 0.8, moved to the lower left):
  `M62 240 L75 176 L24 157 L114 61 L101 125 L152 144 Z`
- **Rear bolt** (the stock bolt scaled 0.6, moved to the upper right):
  `M165 150 L174 102 L136 88 L203 16 L194 64 L232 78 Z`
- **Gap:** the rear bolt is drawn through a mask that removes everything within 24 units of the front bolt's centreline. Mask: white `Rect` 0 0 256 256, then the front bolt path in black with `strokeWidth` 48 (`bold`: 56) and black fill. That leaves a clean 16-unit gap between the two bolts at every weight, on any background.
- **Weights:**
  - `regular`: both bolts stroked 16.
  - `bold`: both stroked 24, mask stroke 56.
  - `fill`: front bolt filled (fill plus a 16 stroke in the same colour, so the corners stay round); rear bolt stroked 16, not filled. Two shapes still read at 16pt.
  - `duotone`: `regular`, plus the front bolt filled at 0.2 underneath.
- **Colour:** `double` blue whenever it means "double week". Never amber.
- Why: one stock bolt says "fast" or "power"; two bolts, one behind the other, say "two" at a glance.

#### ShieldHeartIcon (survivor format)

- **Shield:** Phosphor's own `Shield` centreline, so it matches the family exactly:
  `M216 56v56c0 96-88 120-88 120s-88-24-88-120V56a8 8 0 0 1 8-8h160a8 8 0 0 1 8 8Z`
- **Heart:** Phosphor's `Heart` centreline, scaled into the shield:
  `M232 102c0 66-104 122-104 122S24 168 24 102a54 54 0 0 1 54-54c22.59 0 41.94 12.31 50 32 8.06-19.69 27.41-32 50-32a54 54 0 0 1 54 54Z`
  inside `<G transform="translate(68.93 69.85) scale(0.4615)">`. Result: a heart 96 units wide, x 80 to 176, y 92 to 173. Inside the group set `strokeWidth` 34.67 (regular) or 52 (bold) so it renders at 16 / 24 after scaling.
- **Weights:**
  - `regular`: shield and heart both stroked.
  - `bold`: both stroked at 24 equivalent.
  - `fill`: shield filled; heart knocked out through a mask (heart filled black and stroked black at 34.67 inside the transform), so the heart shows the background.
  - `duotone`: shield stroked, shield interior at 0.2, heart filled solid in `color`.
- **Colour:** `lives` when it stands for the format or a lives count. Lives counts in rows still use a row of stock `HeartIcon`.

#### CrestTickIcon (pick, Pick tab, empty states)

The silhouette must not look like Phosphor's `ShieldCheck` (which means "secure"). It is a football crest: flat top, straight sides, straight lines down to a point, no curves.

- **Crest:** `M48 40 H208 V136 L128 232 L48 136 Z` (160 wide, 192 tall; round joins soften the corners).
- **Tick:** `M86 130 L114 158 L170 102` (open polyline, round caps).
- **Weights:**
  - `regular`: crest and tick stroked 16.
  - `bold`: both stroked 24.
  - `fill`: crest filled (fill plus a 16 stroke in the same colour); tick knocked out through a mask (tick stroked black at 16).
  - `duotone`: `regular`, plus the crest interior at 0.2.
- **Colour:** `brandText` when active; neutral when inactive. In duotone empty states the second tone is `brand`.
- It is no longer the app icon or the login mark (retired 2026-12-13, see 4.6). Everywhere else it is used stays as specified.

### 4.6 App icon and login mark

Decided by Michael on 2026-12-13. Replaces the flat crest-tick icon and the 72pt purple login tile from version 1.

**App icon:**
- A stylised 3D render: a white football sitting in a glossy pool of crimson on a floodlit pitch at night, two floodlights behind, dark navy sky.
- Files (all under `frontend/survivorpool-mobile/`):
  - `assets/icon.png`: 1024 x 1024, full bleed, no transparency, no drawn corners. iOS applies its own mask.
  - `assets/brand/app-icon-source.png`: the original render. Regenerate every derived file from this, never from `icon.png`.
  - Brief and prompts: `internal-docs/design/app-icon-brief.md`.
- **Android adaptive icon** (`assets/adaptive-icon.png`): the same art inset to 700px on a 1024 canvas, so circle and squircle masks keep the whole scene. Background layer `#010c22` (`app.json` `android.adaptiveIcon.backgroundColor`).
- **Splash** (`assets/splash-icon.png`): the icon with rounded corners, centred on `#010c22` (`app.json` `splash.backgroundColor`). No text.
- `#010c22` matches the navy of the artwork. It is an asset colour, not a UI token; screens never use it.
- **Not yet produced:** an iOS 18 tinted variant and an Android monochrome (themed icon) layer. A single-subject render has no clean monochrome form; if one is wanted, use a white silhouette of the ball over the pool shape. The dark-mode iOS variant can be the same art, which is already dark.
- **Check:** at 29, 40 and 60pt on light and dark wallpapers, next to the FotMob and Premier League icons, and in a phone build.

**Trade-off on S4 (accepted):** the audit flagged the old icon as looking AI-generated. The new icon is also AI-generated, a conscious choice. What made the old one read as AI was text, lens flare, stars, a silhouette player and a drawn frame. The new one follows the brief's rules instead: no text, one clear subject, full bleed, reads at 29pt. Before release, check the image tool's commercial-use terms. If it ever needs replacing, the brief is the spec.

**Login mark** (Michael: "use the new icon artwork for the login"):
- The icon image itself, 88 x 88pt, centred, `borderRadius` 20 (22.37% of 88, the iOS app-icon ratio) with `overflow: 'hidden'`. A plain rounded rectangle; iOS's continuous corner is not needed at this size.
- Nothing around it: no extra tile, background, shadow, glow or ring (S5). This is the only place the artwork appears inside the app.
- Asset: a 264 x 264 copy of `assets/icon.png` (@3x of 88pt), not the 1024 original, to keep the login screen light. Regenerate from `assets/brand/app-icon-source.png` if the icon changes.
- Decorative: `accessible={false}`. The wordmark carries the name.
- Below it, with `space.md`: the wordmark "Survivor Pool" in `title1` (28/34) but semibold, `brandText` (purple in light, `#D3B3E2` in dark).
- Then the tagline in `subhead`, `textSecondary`: "Pick a team each week. Outlast your mates." (see voice.md).
- Mark to form: `space.huge`, as before.
- **Light mode** (`bg` `#F6F4F8`): the dark navy art stands out clearly on the pale background; its edges are defined. No border.
- **Dark mode** (`bg` `#110C15`): the bottom half (green pitch, crimson pool) stands out, but the top edge is near-black navy at about 1.1:1 against `bg`, so the top corners dissolve and the tile looks cut off. Add a 1pt hairline in `border` (`#2E2735`) around the image, with the same 20pt radius, drawn on top of the image so it sits inside the 88pt. Dark mode only.
- **Small screens:** 88pt at all widths, including iPhone SE (375pt). If the form doesn't fit above the keyboard on SE, the screen scrolls; the mark doesn't shrink.

**Matchday artwork, not assigned yet:** `assets/brand/matchday-artwork.png` is a second render in the same style, kept for later use (store listing, onboarding or a splash hero). It isn't used anywhere yet. Assign it in a spec before anyone builds with it; inside the app the same no-text, no-glow rules apply.

---

## 5. Theme code structure

Replaces `src/theme/colors.js` with a small token module. Build this first; every component depends on it.

```
src/theme/
  palette.js       raw scales (section 1.2); imported only by tokens.js
  tokens.js        light, dark (section 1.3), space, radius, elevation(isDark), layout, motion, iconSize
  typography.js    type styles (section 2), tabular, Android weight mapping
  ThemeProvider.js context: preference ('system' | 'light' | 'dark'), resolved scheme, setPreference
  index.js         export { ThemeProvider, useTheme, makeStyles, space, radius, layout, motion, iconSize, type }
  colors.js        compatibility shim during migration (below); delete when nothing imports it
src/components/
  Icon.js, icons/DoubleBoltIcon.js, icons/ShieldHeartIcon.js, icons/CrestTickIcon.js
  Button.js, IconButton.js, TextField.js, ListRow.js, ListGroup.js, ScreenHeader.js,
  SegmentedControl.js, PoolTabBar.js, Pill.js, ResultBadge.js, TeamLabel.js, StatBlock.js,
  Avatar.js, EmptyState.js, Skeleton.js, LiveDot.js
  feedback/toastConfig.js, feedback/toast.js, feedback/ConfirmSheet.js, feedback/ConfirmSheetProvider.js
src/api/errors.js  describeError (voice.md section 6)
```

`useTheme()` returns:

```js
{ colors, isDark, preference, setPreference, type, space, radius, elevation, layout, motion, iconSize }
```

`makeStyles` builds a memoised style hook per theme, so screens stop creating styles in render:

```js
// ExampleScreen.styles.js
import { makeStyles } from '../../theme';
export const useStyles = makeStyles(({ colors, space, radius, type }) => ({
  container: { flex: 1, backgroundColor: colors.bg, paddingHorizontal: space.lg },
  title: { ...type.title3, color: colors.textPrimary },
}));
```

Theme preference:
- The default is `'system'` (follow `useColorScheme()`).
- The AsyncStorage key stays `theme`. The existing values `'light'` and `'dark'` are still honoured, so nobody's choice is lost.
- Profile gets an Appearance row with three options: System, Light, Dark (replaces the Dark mode switch).
- Remove the theme toggle from the auth screens (P8).
- `app.json` `userInterfaceStyle` is currently `"light"`, which forces light mode at the OS level, so `useColorScheme()` never reports dark. Change it to `"automatic"` (needs a build).

Compatibility shim (`colors.js`) during migration. It re-exports `ThemeProvider` and `useTheme`, and adds legacy keys to `colors` so unmigrated screens keep working:

| Legacy key | New token |
|---|---|
| `primary`, `primaryDark` | `brand` |
| `primaryLight` | `brandText` |
| `accent`, `accentDark`, `accentLight` | `accent` |
| `secondary`, `heart` | `lives` |
| `heartEmpty` | `textTertiary` |
| `background` | `bg` |
| `backgroundLight`, `backgroundCard`, `surface` | `surface` |
| `textMuted` | `textTertiary` |
| `textOnAccent` | `onAccent` |
| `success` | `winText` |
| `warning` | `warningText` |
| `error` | `dangerText` |
| `info`, `highlight` | `brandText` |
| `border`, `borderLight` | `border` |
| `borderFocus` | `brandText` |
| `inputBackground`, `inputBackgroundFocus` | `surfaceSunken` |
| `placeholder` | `textTertiary` |
| `overlay`, `overlayLight` | `overlay` |

`medals`, `getShadows` and `shadows` stay in the shim until their screens are migrated, then go. Rank 1 to 3 no longer get gold, silver and bronze (K2): ranks are plain tabular numbers, and ties show "=1".

Guard rails (add with the first component PR):
- A `scripts/check-design.sh` (or an ESLint rule) that fails on: `Alert.alert(`, bare `alert(`, `#[0-9a-fA-F]{3,8}` in `src/screens` and `src/components` outside `src/theme`, `+ '[0-9a-fA-F]{2}'` alpha concatenation, emoji and the characters ⚡ ✓ ✗ • in string literals.
- Run it in CI alongside the backend tests.

---

## 6. Accessibility baseline

- Every interactive component takes `accessibilityLabel`, sets `accessibilityRole`, and reports `accessibilityState` (`disabled`, `selected`, `checked`, `busy`). Screens get this by using the components (X1).
- Icon-only buttons (`IconButton`) require a label; in development, log an error when one is missing.
- Minimum touch target 44 x 44 (`hitSlop` where the visual is smaller) (X3).
- Colour is never the only signal: results carry W/D/L letters, the waiting badge has a clock, errors have an icon and text (X2).
- Contrast per section 1.5 (X5).
- Groups that read as one fact are one element (`accessible` on the container with a composed label), e.g. a pool card reads "PL Pool. Premier League, points. 37 points, 1st of 8. Pick needed, gameweek 15 starts Saturday 12:30."

---

## 7. Components

Each component lists anatomy, tokens, sizes, states, behaviour and accessibility. States not listed don't apply. "Pressed" uses `Pressable`; nothing uses `TouchableOpacity` fading (E6).

### 7.1 Icon

- **API:** `<Icon name="lives" weight="fill" size="sm" color="lives" />`. `name` is a semantic name from 4.4. `size` is `xs | sm | md | lg | xl` or a number. `color` is a token name or omitted (defaults per 4.3). `weight` defaults to `regular`.
- **Behaviour:**
  - Maps semantic names to components in one table; the family can change in one file.
  - Applies the concept's duotone colour automatically for `duotone`.
  - Picks `ExportIcon` or `ShareNetworkIcon` for `share` by platform.
- **Accessibility:** `accessible={false}` by default. With a `label` prop it becomes `accessibilityRole="image"` with that label.
- **Interim:** if the Phosphor build hasn't shipped when the toast work lands, `Icon` maps the same semantic names to Ionicons (`checkmark-circle`, `alert-circle`, `information-circle`, `warning`). Screens don't change when Phosphor arrives.

### 7.2 Button

- **Anatomy:** container, optional leading icon (`sm` 20), label, optional spinner (replaces the label while loading).
- **Sizes:**
  - `large`: height 52, `headline`, horizontal padding 20, full width by default.
  - `medium`: height 44, `subhead` semibold, padding 16.
  - `small`: height 32, `footnote` semibold, padding 12, `hitSlop` to 44.
- **Radius:** `radius.md`. Icon-to-label gap `space.sm`.
- **Variants:**

| Variant | Fill / label | Pressed | Use |
|---|---|---|---|
| `primary` | `accent` / `onAccent` | `accentPressed` | One per screen: Sign in, Confirm pick, Create pool, Share invite |
| `secondary` | `brandSubtle` / `brandText` | `pressed` overlay on top | Copy code, Cancel in sheets, secondary actions |
| `destructive` | `danger` / `#FFFFFF` | `danger` darkened by the `pressed` overlay (`rgba(0,0,0,0.12)`) | Only inside `ConfirmSheet` |
| `text` | none / `brandText` | `pressed` overlay, `radius.md` | Tertiary actions: "Go to pool", "Adjust rules", toast action |
| `text` + `tone="danger"` | none / `dangerText` | same | "Delete pool" entry point on Info |

- **States:**
  - Default: as above.
  - Pressed: as above, 150 ms. No scale or opacity animation.
  - Disabled: fill `disabledFill`, label `textDisabled` (the `text` variant: label `textDisabled`, no fill). Not pressable. No faded brand colours (K6).
  - Loading: label replaced by `ActivityIndicator` in the label colour, same width (measure on first layout), not pressable, `accessibilityState={{ busy: true }}`.
  - Error: buttons have no error state. The error shows as an inline message or toast, and the button returns to default.
- **Behaviour:** label in sentence case, verb first ("Create pool", not "Pool creation"). One line; if it can't fit at SE width, shorten the copy, don't wrap. Sticky bottom buttons sit in a bar with `elevation.raised` and safe-area padding.
- **Accessibility:** `accessibilityRole="button"`; label = visible label (plus context when ambiguous, e.g. "Confirm pick, Arsenal"); `accessibilityState` disabled/busy.

### 7.3 IconButton

- **Anatomy:** 44 x 44 hit area; icon `md` 24 (headers) or `sm` 20 (inline).
- **Pressed:** a 36pt circle of `pressed` behind the icon.
- **Disabled:** icon `textDisabled`.
- **Colour:** `textPrimary` in headers, `textSecondary` inline.
- **Accessibility:** `accessibilityLabel` is required ("Back", "Copy invite code", "Previous gameweek"). Role `button`.

### 7.4 TextField

- **Anatomy:** label above, field, optional trailing `IconButton` (show/hide password, clear), helper or error line below.
- **Tokens:**
  - Label: `footnote` semibold, `textSecondary`, `space.xs` above the field.
  - Field: height 48, `surfaceSunken`, `radius.md`, padding 12 horizontal, text `body` `textPrimary`, placeholder `textTertiary`, `letterSpacing: 0`.
  - Border: 2pt, always present so nothing shifts: `transparent` at rest, `brandText` focused, `dangerText` in error.
  - Helper: `footnote` `textSecondary`, `space.xs` below.
- **States:**
  - Default / focused: as above.
  - Disabled: text `textDisabled`, not editable, label `textDisabled`.
  - Error: border `dangerText`; helper replaced by a row of `WarningCircleIcon` fill 16 `dangerText` + message in `footnote` `dangerText`.
  - Loading: n/a (the form's button shows loading).
- **Behaviour:**
  - Errors appear on blur or on submit, never while the user is still typing a first attempt. They clear as soon as the value changes.
  - `textContentType` and `autoComplete` are always set (`emailAddress`/`email`, `password`/`current-password`, `newPassword`/`new-password`, `username`, `oneTimeCode`).
  - Email: `keyboardType="email-address"`, `autoCapitalize="none"`.
  - `returnKeyType` "next" moves to the next field; the last one is "go" and submits.
  - The form's primary button is disabled until required fields are valid (A3, CP5). Server errors that belong to a field (e.g. "Username already taken") are shown on that field.
- **Variant `code`:** invite code entry. `code` style, centred, `autoCapitalize="characters"`, `autoCorrect={false}`, `maxLength` 6, letterSpacing 2 (the only place).
- **Accessibility:** the label is the input's `accessibilityLabel`; helper text is `accessibilityHint`. When an error appears, call `AccessibilityInfo.announceForAccessibility(message)` and append it to the label ("Email, Enter a valid email address").

### 7.5 ListRow and ListGroup

**ListGroup**
- **Anatomy:** optional section header, container, rows, optional footer.
- **Tokens:**
  - Header: `footnote` semibold `textSecondary`, sentence case, `space.sm` below, inset `space.lg`.
  - Container: `surface`, `radius.lg`, `elevation.flat` (hairline `border`).
  - Footer: `footnote` `textSecondary`, `space.sm` above.
  - Groups are separated by `space.xxl`.
- **Rule:** use a ListGroup, not a card per item, for anything that is a list: settings, players, picks history, rules, members (P2).

**ListRow**
- **Anatomy:** leading slot, title, optional subtitle, trailing slot.
  - Leading: icon `sm` neutral, settings squircle, avatar 32, crest 24, or `ResultBadge`.
  - Trailing: value text, `Pill`, `Switch`, `CaretRightIcon` 16 `textTertiary`, or a checkmark.
- **Tokens:**
  - Height: min 52 (one line), 64 (with subtitle). Padding `space.lg` horizontal, `space.md` vertical. Gaps `space.md`.
  - Title `body` `textPrimary`. Subtitle `subhead` `textSecondary`. Value `subhead` `textSecondary`, tabular for numbers.
  - Divider: hairline `border`, inset from the title's left edge; none after the last row.
  - Settings squircle: 28 x 28, `radius.sm`, fill `brand` with a white `fill` glyph `sm`; `danger` for Delete account.
- **States:**
  - Pressed: `pressed` overlay on the whole row.
  - Disabled: title and icon `textDisabled`, not pressable.
  - Selected (picker rows): trailing `CheckIcon` bold `brandText`, title `bodyStrong`.
  - Destructive: title `dangerText`.
  - "You" row (tables): `brandSubtle` fill, title `bodyStrong`, "You" pill after the name.
  - Loading: `Skeleton.Row`.
- **Behaviour:**
  - A chevron means it navigates. Rows that open a sheet or toggle have no chevron.
  - Switch rows: the platform `Switch` with `trackColor={{ true: colors.accent }}` at full strength (K6) and `thumbColor` default.
  - The title wraps to 2 lines max; the subtitle to 2; never truncate to a single ambiguous word.
- **Accessibility:**
  - One element per row: role `button` (navigates or acts), `switch` (with `accessibilityState.checked`), or none (static).
  - Label = title + subtitle + value ("Deadline reminders, Get reminded before a gameweek starts, on"). Leading icons are decorative.

### 7.6 ScreenHeader

Two variants (P3). The header sits on `bg`, not on a card.

- **Large** (tab roots: Pools, New pool, Profile):
  - Safe-area top, then a 44pt action row (trailing `IconButton`s), then the title in `title1` `textPrimary`, left-aligned at the gutter, `space.sm` below.
  - On scroll past the title, a compact 44pt bar fades in with the title in `headline` centred and a hairline bottom border.
- **Standard** (pushed screens):
  - Safe-area top, 44pt bar: back `IconButton` (`CaretLeftIcon` 24) at left with the gutter, title `headline` centred (max 1 line, tail truncation), optional subtitle `caption` `textSecondary` under it, up to 2 trailing `IconButton`s.
  - Hairline bottom border appears only once content scrolls under it.
- **Pool screen:**
  - Standard header, title = pool name as the user typed it, subtitle "Premier League · Points".
  - Below it, the `PoolTabBar`.
  - The brand-purple hero block lives in Summary content, not in the header.
- **States:** a title that is still loading shows a 120 x 16 skeleton bar.
- **Accessibility:** title has `accessibilityRole="header"`. Back is labelled "Back". The status bar style follows the theme.

### 7.7 SegmentedControl

- **Use:** two or three peer views of the same content: Players / Teams on Table, and anywhere else a toggle between views is needed (P6). Not for navigation between jobs (Join and Create are separate screens, CP7).
- **Anatomy:** track, equal segments, sliding thumb.
- **Tokens:**
  - Track: `surfaceSunken`, height 36, `radius.md`, 2pt inner padding.
  - Thumb: `surface` (light) / `surfaceRaised` (dark), `radius.md - 2` (8), hairline `border`. No shadow.
  - Labels: `subhead`; selected semibold `textPrimary`, unselected regular `textSecondary`.
- **States:**
  - Pressed: unselected label goes `textPrimary`.
  - Disabled: labels `textDisabled`.
  - The thumb slides `motion.fast`.
- **Accessibility:** each segment has `accessibilityRole="tab"`, `accessibilityState={{ selected }}` and its label. The container has `accessibilityRole="tablist"`.

### 7.8 PoolTabBar

Fixes L2: no horizontal scroll, all four tabs visible on SE.

- **Anatomy:** a fixed bar under the pool header with 4 equal-width tabs (screen width / 4, about 94pt on SE). Each tab: icon `md` 24, `space.xxs` gap, label `caption`.
- **Tabs:**

| Tab | Icon | Label |
|---|---|---|
| Summary | `HouseIcon` | Summary |
| Pick | `CrestTickIcon` | Pick |
| Table | `RankingIcon` | Table |
| Info | `InfoIcon` | Info |

- **Tokens:**
  - Bar height 56, `surface`, hairline `border` at the bottom.
  - Active: icon `fill` `brandText`, label `captionStrong` `brandText`, a 2pt indicator bar `brandText` across the full tab width at the bottom edge.
  - Inactive: icon `regular` `textSecondary`, label `caption` `textSecondary`.
- **States:**
  - Pressed: `pressed` overlay on the tab.
  - Disabled: n/a.
  - Attention: an 8pt dot at the top right of the Pick icon when the user still needs to pick this gameweek. Dot colour is `waiting` grey normally, `warning` under 24 hours to the first kick-off.
- **Behaviour:** switching tabs is instant (no slide). Labels never wrap; `maxFontSizeMultiplier` 1.3.
- **Bottom tabs** use the same rules (icon above label, fill + `brandText` when active): Pools (`SoccerBallIcon`), New pool (`PlusCircleIcon`), Profile (`UserCircleIcon`).
- **Accessibility:** `accessibilityRole="tab"`, `accessibilityState={{ selected }}`, label "Pick" plus ", pick needed" when the dot shows.

### 7.9 Toast

Full build spec in `specs/toast-and-confirm-sheet.md`. Summary:
- **Anatomy:** dark chip at the top: leading icon `sm` (fill), title, optional detail line, optional action.
- **Tokens:**
  - `toastBg`, `radius.lg`, `elevation.raised`, padding `space.md` vertical / `space.lg` horizontal, min height 52.
  - Width: screen − 32, max 480.
  - Title `subhead` semibold `toastText`. Detail `footnote` `toastTextSecondary`. Action `subhead` semibold `toastAction`.
- **Variants:** `success` (`CheckCircleIcon`, `toastSuccess`), `error` (`WarningCircleIcon`, `toastError`), `info` (`InfoIcon`, `toastInfo`), `undo` (success icon plus an "Undo" action). Variants differ only by icon and duration.
- **Behaviour:**
  - Top of the screen, below the safe area (never under the keyboard or a sticky bottom bar).
  - One at a time; a new toast replaces the current one.
  - Durations: success and info 3 s, error 5 s, undo 5 s. Tap dismisses; swipe up dismisses.
- **Accessibility:** announced with `AccessibilityInfo.announceForAccessibility`; the action is a separate button labelled with its text.

### 7.10 ConfirmSheet

Full build spec in `specs/toast-and-confirm-sheet.md`. Summary:
- **Use:** only before destructive or irreversible actions: leave pool, delete pool, delete account, and an admin action that removes data. Not for normal actions, which are made reversible instead.
- **Anatomy:** scrim, bottom sheet on `surfaceRaised`, top corners `radius.lg`. Content: title `title3`, body `body` `textSecondary`, optional "what you lose" rows, optional type-to-confirm field, inline error, then stacked buttons: `destructive` large, `secondary` large "Cancel".
- **States:**
  - Default.
  - Loading: destructive button spinner, Cancel disabled, scrim tap ignored.
  - Error: inline error above the buttons, buttons re-enabled.
  - Disabled: the destructive button stays disabled until type-to-confirm matches.
- **Accessibility:** `accessibilityViewIsModal`, focus moves to the title, Android back = Cancel.

### 7.11 ResultBadge

Replaces ✓/✗ glyphs and mixed letter systems (S2, X2).

- **Anatomy:** a rounded square with one letter or a small icon.
- **Sizes:** `sm` 20 (dense lists, `captionStrong` letter), `md` 24 (default, `captionStrong`), `lg` 32 (`headline` bold). `radius.sm`.

| Result | Fill | Content | Accessibility label |
|---|---|---|---|
| Win | `win` | "W", white | "Won" |
| Draw | `draw` (amber) | "D", `onDraw` | "Drew" |
| Loss | `loss` | "L", white | "Lost" |
| Missed pick (after the deadline) | `loss` | "L", white | "Missed pick, counts as a loss" |
| Waiting: no pick yet, or picked and not played | `waitingSubtle` | `ClockIcon` bold 16 (`xs`), `waiting` | "Waiting" or "Not played yet" |
| Live | `waitingSubtle` | `LiveDot` 8pt centred, pulsing | "Live" |

- **Behaviour:**
  - Badges are not tappable.
  - In a row, the badge is the trailing element. Points ("+3", "+1", "0") sit to its left in `subhead` tabular, `textSecondary`.
  - A pending row shows the kick-off time ("Sat 15:00") or "Live" as its text, never a dash (E5).
- **Accessibility:** `accessible`, `accessibilityRole="text"`, label from the table. Rows compose it: "Gameweek 12, Arsenal, won, 3 points".

### 7.12 TeamLabel

Decision (Michael, 2026-12-12): team names display exactly as they do today. T6 (truncated names) and T7 (3-letter codes) are both dropped. TeamLabel only standardises the crest, sizes and states around the existing text; it does not change which name is shown or how it truncates.

- **Anatomy:** crest image, team text.
- **Team text (current behaviour, unchanged):**
  - Where a screen shows the full name today (`team.name`), it keeps the full name, one line, tail truncation as now.
  - Where a screen shows the 3-letter code today (`team.short_name`), it keeps the code.
  - TeamLabel takes the text form as a prop (`form="name" | "code"`) so each screen passes what it shows today.
- **Variants (layout only):**
  - `inline`: crest 24 + text `body`, gap `space.sm`. Rows.
  - `compact`: crest 16 + text `subhead`. Chips, history rows, table columns.
  - `stacked`: crest 32 above the text `caption`, centred. Grid tiles.
  - `hero`: crest 40 + text `title3`. Pick hero on Summary.
- **States:**
  - Crest loading: a `skeleton` circle of the crest size.
  - Crest missing: `SoccerBallIcon` regular in `textTertiary` at the crest size, no container.
  - Disabled (e.g. started match on Pick): text `textDisabled`, crest at opacity 0.4. This is the one allowed opacity use, because crests are images.
- **Accessibility:** crest `accessible={false}`. The accessibility label is always the full name from `team.name`, even where the code or a truncated name is shown, so VoiceOver never reads "not" or "new". This is a label only; nothing visible changes.

### 7.13 StatBlock

Fixes the everywhere-identical big-number-over-tiny-caps tile (T4).

- **Anatomy:** value, label, optional delta.
- **Sizes:**
  - `default`: value `title2` tabular `textPrimary`, label `footnote` `textSecondary` below, `space.xxs` gap.
  - `hero`: value `display`.
  - `onBrand`: value `onBrand`, label `onBrandSecondary`.
- **Layout:** 2 or 3 blocks in one row inside one container, separated by hairline vertical dividers (`border`, or `rgba(255,255,255,0.16)` on brand). Not one card per stat (P2).
- **Delta:** `CaretUpIcon` / `CaretDownIcon` fill 16 + `caption` tabular, `winText` / `lossText` ("2 places").
- **States:** loading is a skeleton value bar (48 x 22) and label bar. An unknown value hides the block rather than showing a dash. Zero shows "0".
- **Label copy:** sentence case, specific ("Points", "Rank", "Lives left"), never upper case.
- **Accessibility:** one element; label "Points, 37" (label first), plus the delta ("up 2 places").

### 7.14 Avatar

- **Anatomy:** a circle with a photo or an initial.
- **Sizes:** 24 (dense rows), 32 (default rows), 40 (headers), 64 (profile). `radius.full`.
- **Content:**
  - Photo: fills the circle.
  - Initial: the first letter of the username (C13), upper case, `brandSubtle` fill, `brandText` semibold, font size 0.45 x the diameter.
  - One fill colour for everyone. No rainbow of per-user colours.
- **States:** loading is a `skeleton` circle.
- **Accessibility:** decorative next to a visible name; otherwise `accessibilityRole="image"` with the username.

### 7.15 Pill

- **Anatomy:** optional leading icon `xs` 16 (`fill`, or `bold` for strokes), label `captionStrong`.
- **Size:** height 24, padding 8 horizontal (6 on the icon side), `radius.full`, gap `space.xs`.

| Tone | Fill / label + icon | Examples |
|---|---|---|
| `neutral` | `surfaceSunken` / `textSecondary` | "Ended", "Locked" |
| `waiting` | `waitingSubtle` / `waitingText` | "Pick needed" (`CircleDashedIcon`), "Not played" |
| `brand` | `brandSubtle` / `brandText` | "Admin" (`CrownIcon`), "You" |
| `win` | `winSubtle` / `winText` | "Picked" (`CheckCircleIcon`) |
| `draw` | `drawSubtle` / `drawText` | "Drew" (text-only result) |
| `loss` | `lossSubtle` / `lossText` | "Out" (`HeartBreakIcon`), "Missed" |
| `lives` | `livesSubtle` / `livesText`, icon `lives` | "2 lives" (`HeartIcon` fill) |
| `double` | `doubleSubtle` / `doubleText`, icon `double` | "Double week" (`DoubleBoltIcon` fill) |
| `warning` | `warningSubtle` / `warningText` | "Starts in 3h" (`ClockCountdownIcon`) |

- **Count variant:** a number only, min width 20, height 20, `captionStrong` tabular, same tones.
- **Rule:** max one pill per row and two per card. Pills state facts; they are not buttons and have no pressed state.
- **Accessibility:** the label is the text; the icon is decorative.

### 7.16 EmptyState

Covers empty, error and offline (E1, E2, E4, C19).

- **Anatomy:** feature icon `xl` 48 `duotone` (stroke `textSecondary`, second tone the concept colour, default `brand`), title, body, primary action, optional secondary text action.
- **Tokens:**
  - Title: `title3` `textPrimary`.
  - Body: `subhead` `textSecondary`, max 3 lines, max width 300.
  - Spacing: icon → `space.lg` → title → `space.sm` → body → `space.xxl` → actions.
  - Action: `Button` `medium` `primary` (or `secondary` when the screen already has a primary).
- **Variants:**
  - `screen`: centred, positioned at 40% of the available height.
  - `inline`: inside a ListGroup or a tab section; left-aligned, icon `lg` 32, no action or a single text action.
  - `error`: `WarningCircleIcon` duotone with second tone `warning`, action "Try again".
  - `offline`: `WifiSlashIcon` duotone neutral, action "Try again".
- **States:** the action shows its loading state while retrying; the empty state stays visible until data arrives.
- **Rule:** never show the empty state for a failed request. Failures use `error`/`offline` (E2). Copy per voice.md section 7.
- **Accessibility:** title `accessibilityRole="header"`; icon decorative.

### 7.17 Skeletons

Replace full-screen spinners (E3).

- **Primitives:**
  - `Skeleton.Bar` (height 12 or 16, radius `sm`)
  - `Skeleton.Circle` (any size)
  - `Skeleton.Row` (24 circle + two bars, 64 tall)
- **Composites:**
  - `PoolCardSkeleton`
  - `TableSkeleton` (8 rows)
  - `PickListSkeleton` (6 fixture rows)
  - `SummarySkeleton` (hero block in `brand` with lighter bars + 3 rows)
  - `ProfileSkeleton`
- **Tokens:** fill `skeleton`. On `brand`, use `rgba(255,255,255,0.12)`.
- **Behaviour:**
  - Opacity pulse 1 → 0.55 → 1, 1600 ms loop, all bars in sync. No shimmer gradient.
  - Shapes match the real layout so nothing jumps when content arrives.
  - Static when reduce motion is on.
  - Show on first load only. Pull-to-refresh keeps the content and uses the native refresh control.
  - Buttons never show skeletons; they use their loading state.
- **Accessibility:** the container is `accessible` with label "Loading" and `accessibilityState={{ busy: true }}`; the shapes are hidden from accessibility.

### 7.18 LiveDot

- 8pt circle, `accentText` (light) / `accent` (dark). A ring pulses outward (scale 1 → 2.2, opacity 0.5 → 0) every 1500 ms; static with reduce motion.
- Always followed by the word "Live" except inside `ResultBadge`.
- Decorative; the text carries the meaning.

---

## 8. Patterns borrowed (not copied)

- **FotMob / Premier League:** W/D/L form badges as letter tiles; fixtures listed by match with kick-off times.
- **Sleeper:** one hero block that says where you stand this week (Summary hero on `brand`).
- **iOS Settings:** solid brand squircles in settings rows; grouped lists with hairline dividers.
- **ESPN:** compact tables with tabular numbers and a footnote for tie rules.

## 9. Open items

- **Ties in the table:** "=1" is the proposed display (P9). Confirm the tiebreak rule with Michael.
- **Password rule:** signup accepts 6 characters, reset and change need 8, and change also needs upper case, lower case and a number. One rule is needed before the TextField copy is final; recommendation in voice.md.
- **Dark mode screenshots** have still not been captured (K7). Capture them once the tokens land, before sign-off.
