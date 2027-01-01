# Survivor Pool design system

Version 1, 2026-12-12. Approved basis: brand direction B (deep purple and green, since replaced by pitch green, see below), Phosphor icons, product name "Survivor Pool" (two words). Result colours per Michael, 2026-12-12: win green, draw amber (grey since 2026-12-16), loss red, waiting grey.

Updated 2026-12-13: new app icon and login mark (4.6), per Michael. The crest-tick app icon is retired; `CrestTickIcon` stays as an in-app icon.

Updated 2026-12-18 to match the app on `feat/design-review-fixes` (Michael's decisions 2026-12-16 to 2026-12-18): pitch-green app brand with league themes inside pools, grey draws, plain-grey dark neutrals, new tokens (`fillMuted`, `overlayStrong`, `qrInk`/`qrPaper`, stronger `pressed`), Phosphor-only icons with no tiles behind them, new format icons, ListRow press fade, neutral "Picked" pill, collapsing large titles on Profile and New pool, Home stat cards. Anything left below that still says purple, amber draws, settings squircles or `ShieldHeartIcon`/`CrestTickIcon` in the app is out of date and should be reported.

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

- **Pitch green is the app brand** (Michael, 2026-12-16; replaces purple). Hero blocks, the active tab, selected states, the wordmark, row icons (`TintIcon`). The app icon is separate artwork (4.6); its navy `#010c22` is an asset colour for the splash and Android icon background, not a UI token. Same hue in both themes (K1).
- **League themes inside pools** (Michael, 2026-12-16). Inside a pool of one of the top five leagues, the brand and accent tokens (`brand`, `onBrandSecondary`, `brandText`, `brandSubtle`, `accent`, `accentPressed`, `onAccent`, `accentText`, `accentSubtle`) come from that league's theme in `src/theme/leagues.js` (Premier League purple and neon green, LaLiga near-black and coral, and so on). Surfaces, text, results, lives, double weeks, live and danger never change with the league. Everywhere outside a pool, and in any other league, the app uses pitch green. League names and logos are never used as app branding.
- **League logos:** the provider's image by default. Where it doesn't work in the logo slot, a cropped copy is bundled in `src/theme/leagueLogos.js` (today only Ligue 1, `assets/leagues/ligue1.png`: the provider's is a wide 267 x 150 picture with a small mark). Single-colour dark marks (Premier League lion, Ligue 1) are tinted white in dark mode.
- **Green means "do this" and "you won".** The primary button, the live state and win results.
- **Neutrals:** light greys carry a faint green cast to sit with the brand. Dark-mode neutrals are plain greys close to iOS's own dark mode (Michael, 2026-12-18: the green-tinted scale read as a green background on the phone).
- **Meaning colours are fixed per concept** and used for nothing else: win green, draw grey, loss red, waiting grey (dashed outline), live green tint, lives crimson, double week blue, warning orange (amber in pills), danger red. Draws are grey, amber is gone from results (Michael, 2026-12-16).
- **Every semantic colour has a `Subtle` variant** for pill and row backgrounds, and a `Text` variant where the base fails 4.5:1 as text. Tints are tokens, never string alpha hacks (K4).
- **"You" is not a colour.** Your row gets `brandSubtle` plus a "You" pill. Blue is no longer the "you" colour (K2).

### 1.2 Raw palette

Defined in `src/theme/palette.js`. Screens never import this file; it only feeds the semantic tokens.

| Scale | Values |
|---|---|
| Pitch (brand) | 950 `#071F14`, 900 `#0A2C1C` (dark brand), 800 `#0B3D27` (brand), 700 `#0F5236`, 300 `#7FD9A8`, 200 `#BFE6CF`, 100 `#E2F3E9` |
| Green | 400 `#3DF59A`, 450 `#4ADE8B`, 500 `#00F07D`, 550 `#00D66F`, 600 `#00BD61`, 650 `#00D16C`, 700 `#0E8345`, 750 `#0A713A`, 800 `#007A3D`, 850 `#006E37`, 100 `#DDF7E9`, 120 `#E0F4E8`, 950 `#0E3322`, 960 `#10301F` |
| Neutral (light, faint green) | 0 `#FFFFFF`, 25 `#F6F8F7`, 50 `#EEF2F0`, 75 `#EBEFED`, 100 `#E6EBE8`, 150 `#E1E6E3`, 200 `#C6CEC9`, 400 `#A5AEA8`, 500 `#64706A`, 600 `#53605A`, 900 `#111A15` |
| Neutral (dark, plain grey) | 0 `#08080A`, 50 `#0E0E10`, 100 `#161618`, 150 `#1D1D20`, 175 `#232326`, 200 `#29292C`, 250 `#2F2F33`, 300 `#3E3E43`, 500 `#5A5A60`, 600 `#8E8E93`, 700 `#B5B5BA`, 750 `#C8C8CD`, 900 `#F2F2F4` |
| Red | 300 `#FF7A8B`, 600 `#C8243A`, 700 `#B01F33`, 100 `#FBE5E8`, 950 `#3A1620` |
| Crimson (lives) | 300 `#FF6E93`, 400 `#FF4D7D`, 500 `#F0304F` (dark-mode hearts: red, not pink), 600 `#D7144E`, 700 `#B30E40`, 100 `#FCE4EC`, 950 `#3D1424` |
| Orange (warning) | 400 `#F7A54A`, 600 `#C25E0A`, 700 `#9A4405`, 100 `#FEF3E2`, 950 `#3A2510` |
| Blue (double week) | 300 `#9DBEFF`, 400 `#7AA7FF`, 600 `#2563EB`, 700 `#1D4FC4`, 100 `#E3ECFD`, 950 `#14213D` |

The app brand is pitch green `#0B3D27` (`#0A2C1C` in dark). The primary green is `#00D66F` in light mode and `#00F07D` in dark. League theme colours are literals in `src/theme/leagues.js`, not palette scales. One-off values (`extra` in `palette.js`): `brandSubtleDark` `#12301F`, `skeletonLight` `#E8EDEA`, `skeletonDark` `#1F2823`, `onAccent` `#04210F`, `toastBgLight` `#1C2620`, `shadow` `#08120C`.

### 1.3 Semantic tokens

`src/theme/tokens.js` exports `light` and `dark` objects with identical keys.

**Surfaces and text**

| Token | Light | Dark | Use |
|---|---|---|---|
| `bg` | `#F6F8F7` | `#0E0E10` | Screen background |
| `surface` | `#FFFFFF` | `#161618` | Grouped lists, cards, tab bars |
| `surfaceRaised` | `#FFFFFF` | `#1D1D20` | Sheets, toasts (with `elevation.raised`) |
| `surfaceMenu` | `#FFFFFF` (nl 0) | `#29292C` (nd 200) | ContextMenu panel (7.23). One step above `surfaceRaised` in dark, because a floating menu sits over a dimmed card whose stat strip is already `#1D1D20`; at `surfaceRaised` it read as another strip (review 2027-01-01) |
| `surfaceSunken` | `#EEF2F0` | `#08080A` | Segmented track, things set into the screen background |
| `fillMuted` | `#EEF2F0` (nl 50) | `#1D1D20` (nd 150) | Insets that sit on a card: pills, stat strips, pick chips, text fields. Raised, not sunken, in dark mode so they don't read as holes (2026-12-18) |
| `border` | `#E1E6E3` | `#29292C` | Hairline dividers, card outlines |
| `borderStrong` | `#C6CEC9` | `#3E3E43` | Unselected option cards, stepper outlines |
| `pressed` | `rgba(17,26,21,0.12)` | `rgba(242,245,243,0.16)` | Pressed overlay for buttons, icon buttons, tabs, cells. 12% / 16% so it can be seen (Michael, 2026-12-18). Not used by ListRow (7.5) |
| `overlay` | `rgba(7,12,9,0.48)` | `rgba(0,0,0,0.6)` | Sheet scrim |
| `overlayStrong` | `rgba(0,0,0,0.88)` | `rgba(0,0,0,0.88)` | Full-screen photo viewer backdrop only |
| `qrInk` / `qrPaper` | `#000000` / `#FFFFFF` | `#000000` / `#FFFFFF` | QR codes: always dark on white, in both themes, so cameras can read them |
| `skeleton` | `#E8EDEA` | `#1F2823` | Skeleton shapes |
| `textPrimary` | `#111A15` | `#F2F2F4` | Body text, titles |
| `textSecondary` | `#53605A` | `#B5B5BA` | Subtitles, labels, inactive tabs, neutral icons |
| `textTertiary` | `#64706A` | `#8E8E93` | Placeholders, footnotes, chevrons, lost-life hearts |
| `textDisabled` | `#A5AEA8` | `#5A5A60` | Disabled labels (exempt from contrast rules) |
| `disabledFill` | `#E6EBE8` | `#232326` | Disabled button fill |

**Brand and action**

League-themed inside pools (1.1); values below are the app's pitch green.

| Token | Light | Dark | Use |
|---|---|---|---|
| `brand` | `#0B3D27` | `#0A2C1C` | Brand fills: hero block, selected-state fill |
| `onBrand` | `#FFFFFF` | `#FFFFFF` | Text and icons on `brand` |
| `onBrandSecondary` | `#BFE6CF` | `#BFE6CF` | Secondary text on `brand` |
| `brandText` | `#0F5236` | `#7FD9A8` | Brand as text or icon on surfaces: active tab, row icons (`TintIcon`), selected radio, text buttons, wordmark, Home stat values |
| `brandSubtle` | `#E2F3E9` | `#12301F` | "You" row, selected option card and team cell fill, Admin pill, avatar fill |
| `accent` | `#00D66F` | `#00F07D` | Primary button fill, switch track (on) |
| `accentPressed` | `#00BD61` | `#00D16C` | Primary button pressed |
| `onAccent` | `#04210F` | `#04210F` | Label on `accent` (deep green, not white) |
| `accentText` | `#007A3D` | `#3DF59A` | Green as text or icon on surfaces, live dot (light) |
| `accentSubtle` | `#DDF7E9` | `#0E3322` | Rarely; success banner fill |

**Results and game states**

| Token | Light | Dark | Use |
|---|---|---|---|
| `win` | `#0E8345` | `#0E8345` | W badge fill (white letter) |
| `winText` | `#0A713A` | `#4ADE8B` | Win text and icons, rank up |
| `winSubtle` | `#E0F4E8` | `#10301F` | Win pill and row tint, "Picked" pill |
| `draw` | `#64706A` | `#5A5A60` | D badge fill (white letter). Grey, not amber (Michael, 2026-12-16) |
| `onDraw` | `#FFFFFF` | `#FFFFFF` | Letter on `draw` |
| `drawText` | `#53605A` | `#C8C8CD` | Draw text and icons |
| `drawSubtle` | `#E6EBE8` | `#2F2F33` | Draw pill and row tint |
| `loss` | `#C8243A` | `#C8243A` | L badge fill (white letter), missed pick |
| `lossText` | `#B01F33` | `#FF7A8B` | Loss text and icons, rank down |
| `lossSubtle` | `#FBE5E8` | `#3A1620` | Loss pill, "Out" pill |
| `waiting` | `#64706A` | `#8E8E93` | Waiting icon: no pick yet, result pending, match not played |
| `waitingText` | `#53605A` | `#B5B5BA` | Waiting text |
| `waitingSubtle` | transparent | transparent | No fill: pending picks show only the dashed `waitingBorder` outline |
| `waitingBorder` | `#C6CEC9` | `#3E3E43` | Dashed outline of the waiting badge and waiting pill |
| `live` / `liveText` / `liveSubtle` | `#00BD61` / `#007A3D` / `#E0F4E8` | `#00F07D` / `#3DF59A` / `#0E3322` | A pick whose match is being played: green tint like the Premier League app (Michael, 2026-12-16). Fixed green, never a league colour |
| `lives` | `#D7144E` | `#F0304F` (crimson 500) | Hearts you still have, Survivor format icon. White on team-coloured cards |
| `livesText` | `#B30E40` | `#F0304F` (crimson 500) | Lives as text |
| `livesSubtle` | `#FCE4EC` | `#3D1424` | Lives pill |
| `double` | `#2563EB` | `#7AA7FF` | Double-week bolt |
| `doubleText` | `#1D4FC4` | `#9DBEFF` | Double-week text |
| `doubleSubtle` | `#E3ECFD` | `#14213D` | Double-week pill and card tint |
| `warning` | `#C25E0A` | `#F7A54A` | Deadline under 24 hours (clock icon) |
| `warningText` | `#9A4405` | `#F7A54A` | Warning text |
| `warningSubtle` | `#FEF3E2` | `#3A2510` | Warning banner fill |
| `danger` | `#C8243A` | `#C8243A` | Destructive button fill (`onDanger` white label) |
| `dangerText` | `#B01F33` | `#FF7A8B` | Destructive text buttons and rows, inline errors |
| `dangerSubtle` | `#FBE5E8` | `#3A1620` | Error banner fill |

**Toast** (the toast is a dark chip in both themes, see 7.9)

| Token | Light | Dark |
|---|---|---|
| `toastBg` | `#1C2620` | `#2F2F33` |
| `toastBorder` | none | `#3E3E43` |
| `toastText` | `#F2F2F4` | `#F2F2F4` |
| `toastTextSecondary` | `#C8C8CD` | `#C8C8CD` |
| `toastSuccess` | `#4ADE8B` | `#4ADE8B` |
| `toastError` | `#FF7A8B` | `#FF7A8B` |
| `toastInfo` | `#C8C8CD` | `#C8C8CD` |
| `toastAction` | `#3DF59A` | `#3DF59A` |

**Status bar:** set once on the root stack navigator (`statusBarStyle` in `App.js`) from the app's Dark mode switch: `'dark'` in light mode, `'light'` in dark. iOS ignores per-screen `<StatusBar>` calls under the native stack, so screens don't set it (Michael, 2026-12-18).

### 1.4 Hue separation (draw, double week, warning)

- **Draw = grey** (Michael, 2026-12-16; was amber). It only ever appears as a D badge or a "Drew" text.
- **Double week = blue** (`#2563EB` light, `#7AA7FF` dark). Blue is otherwise unused. A blue bolt reads as "power-up".
- **Warning = orange/amber** (`warning*` tokens), used only for urgency: the deadline under 24 hours, "Pick needed" when urgent, Home's Picks needed value when above 0, and warning banners. It never appears inside a result badge.

### 1.5 Contrast (WCAG 2.2, computed)

Body text needs 4.5:1, large text (24pt, or 18.7pt bold) and icons 3:1. Recomputed 2026-12-18 for the pitch-green brand and grey dark neutrals (app brand only; league themes are not yet checked).

| Pair | Light | Dark |
|---|---|---|
| `textPrimary` on `bg` / `surface` | 16.7 / 17.8 | 17.2 / 16.2 |
| `textSecondary` on `surface` / `bg` / `fillMuted` | 6.6 / 6.2 / 5.8 | 8.8 / 9.4 / 8.2 |
| `textTertiary` on `surface` / `bg` / `surfaceSunken` | 5.2 / 4.8 / 4.6 | 5.5 / 5.9 / 6.1 |
| `onBrand` on `brand` | 12.3 | 15.1 |
| `brandText` on `surface` (active tab, row icons, text buttons) | 9.2 | 10.7 |
| `onAccent` on `accent` (primary button) / on `accentPressed` | 8.8 / 6.9 | 11.2 / 8.4 |
| `accentText` on `surface` | 5.5 | 12.7 |
| White on `win` / `loss` / `danger` / `draw` | 4.8 / 5.6 / 5.6 / 5.2 | 4.8 / 5.6 / 5.6 / 6.8 |
| `winText` on `winSubtle` / `surface` (Picked outline) | 5.3 / 6.1 | 8.3 / 10.4 |
| `drawText` on `drawSubtle` | 5.5 | 8.0 |
| `lossText` / `dangerText` on `surface` | 6.8 | 7.2 |
| `dangerText` on `dangerSubtle` | 5.7 | 6.4 |
| `livesText` on `livesSubtle` / `surface` | 5.7 / 6.9 | **4.0** / 4.5 |
| `doubleText` on `doubleSubtle` | 6.0 | 8.6 |
| `warningText` on `warningSubtle` / `surface` | 6.0 / 6.6 | 7.2 / 9.0 |
| Icons on `surface`: `lives`, `double`, `warning`, `waiting` | 5.1, 5.2, 4.3, 5.2 | 4.5, 7.6, 9.0, 5.5 |
| `toastText` / `toastTextSecondary` / `toastAction` on `toastBg` | 13.9 / 9.4 / 10.9 | 11.9 / 8.0 / 9.3 |

Open: dark `livesText` (`#F0304F`) on `livesSubtle` is 4.0:1, under 4.5 for `captionStrong` pill text. Either keep lives pills to the heart plus a count in `textPrimary`, or lighten dark `livesSubtle` / use a lighter `livesText` for text only.

Known low pairs, accepted:
- The primary button fill against a white screen is 1.9:1. The button is identified by its label and position, which is the same trade-off the Premier League app makes.
- Text fields are identified by their label and fill, not a border, so `borderStrong` is not relied on.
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
| `radius.sm` | 6 | Result badges, crest placeholders |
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

- **One family.** Phosphor plus custom icons drawn to the same grid (`DoubleBoltIcon`, `PointsIcon`, `BallPuddleIcon`). Ionicons is gone, including from `TintIcon` (design review 2026-12-18). The Google "G" is drawn from the official mark, not an icon font.
- **No tiles behind icons** (Michael, 2026-12-18: tinted tiles felt AI-made). In list rows `TintIcon` draws the glyph alone, 80% of its 32pt box (so 26pt), in `brandText` or the concept's colour; the box keeps rows aligned. Pool cards draw the format icon at full size (36, 40 on the large card) with no container. No settings squircles, no pastel circles.
- **Weight encodes state:**
  - `regular`: default. Rows, inactive tabs, buttons, inline.
  - `fill`: active, selected or a state. Active tab, lives you have, double week on, "Picked", pill icons, toast icons.
  - `bold`: only at 16 and below, inside pills and badges, where regular strokes go thin.
  - `duotone`: only at 32 and above. Empty states, format option cards, success screen. Second tone is the concept colour at the default 0.2 opacity.
- **Sizes:** `xs` 16 (pills, beside caption text), `sm` 20 (rows, body text, button icons), `md` 24 (tabs, header actions, back), `lg` 32 (option cards, chooser rows), `xl` 48 (empty states, success).
- **Touch targets** stay at least 44pt whatever the glyph size.
- **Colour rule:** concept icons always use their concept's colour (4.3). Leading icons in list rows (`TintIcon`) are `brandText` green (Michael, 2026-12-17: "the green icons"), `dangerText` for destructive rows. Inline neutral icons are `textSecondary`, header icons `textPrimary`. The active tab is `brandText`.
- **Containers:** bare by default. A shape only when the shape carries information: avatar, result badge, status pill, team crest. Feature icons are never put in a tile or circle (S8).
- **Accessibility:** icons are decorative (`accessible={false}`) unless they are the only label, in which case the parent gets `accessibilityLabel`. An icon-only button without a label is a review failure.

### 4.3 Colour by concept

| Concept | Token | Notes |
|---|---|---|
| Lives you still have | `lives` | `Heart` fill |
| Lives lost | `textTertiary` | `Heart` regular |
| Double week | `double` (blue) | Custom double bolt; fill when on, regular when available |
| Win | `win` / `winText` | Badge fill / text and icon |
| Draw | `draw` / `drawText` (grey) | Badge fill / text and icon |
| Loss, missed pick | `loss` / `lossText` | A missed pick after the deadline is a loss |
| Waiting: result pending, match not played | `waiting` / `waitingText` (grey) | Dashed outline, no fill. "Pick needed" is a neutral pill, `warning` inside 24 hours |
| Live | `accentText` (light), `accent` (dark) | 8pt pulsing dot, a component not a glyph |
| Deadline under 24 hours | `warning` | Only the deadline clock and its text. The pick pill stays grey |
| Rank up / down / same | `winText` / `lossText` / `textTertiary` | |
| Admin | `brandText` | `Crown` in the Admin pill |
| Destructive | `dangerText` | Delete pool, Leave pool, delete account rows |
| Survivor format | `lives` | Phosphor `HeartbeatIcon` (a heart still beating, Michael 2026-12-16). White on team-coloured cards |
| Points format | `brandText` | Custom `PointsIcon`, podium with a ball on the top step |
| Competition (no crest) | `textSecondary` | Plain `SoccerBallIcon` |
| List row leading icons | `brandText` (default) | Via `TintIcon`; concept tones `lives`, `double`, `danger` |
| Everything else | `textSecondary` (inline), `textPrimary` (headers), `brandText` (active, selected) | |

### 4.4 Inventory

Semantic name is what screens pass to `<Icon name=... />`. Component is the `phosphor-react-native` 3.x export.

| Semantic name | Component | Weight / colour |
|---|---|---|
| `lives` | `HeartIcon` | fill `lives` (have) / regular `textTertiary` (lost) |
| `lifeLost` | `HeartBreakIcon` | fill `lives` |
| `eliminated` | `HeartBreakIcon` + "Out" pill | fill `lossText` |
| `doubleWeek` | custom `DoubleBoltIcon` (fallback `LightningIcon`) | fill when on / regular when available, `double` |
| `win` / `draw` / `loss` (tight spaces only) | `CheckCircleIcon` / `MinusCircleIcon` / `XCircleIcon` | fill, result colour. Prefer `ResultBadge` |
| `picked` | `CheckCircleIcon` | fill; `textSecondary` in the neutral "Picked" pill, `winText` on the Pick tab's pick line |
| `pickNeeded` | `CircleDashedIcon` | regular `waiting`, in "Pick needed" pill |
| `pending` | `ClockIcon` | bold 16 `waiting`, inside the waiting badge |
| `missed` | `ProhibitIcon` | regular `lossText` |
| `deadline` | `ClockCountdownIcon` | regular, neutral; `warning` under 24h |
| `locked` | `LockSimpleIcon` | regular, neutral |
| `points` | custom `PointsIcon` | Points format; `brandText` on pool cards |
| `table` | `RankingIcon` | regular / fill active |
| `rankUp` / `rankDown` / `rankSame` | `CaretUpIcon` / `CaretDownIcon` / `MinusIcon` | fill |
| `admin` | `CrownIcon` | fill `brandText` |
| `inviteCode` | `TicketIcon` | regular |
| `qrCode` | `QrCodeIcon` | regular; Info "Show QR code" row |
| `share` | `ExportIcon` (iOS) / `ShareNetworkIcon` (Android) | regular |
| `copy` | `CopyIcon` | regular |
| `pin` | `PushPinIcon` | regular `textSecondary` as the All pools toggle, fill `brandText` when pinned; fill `textTertiary` at `xs` as the pinned marker on a Home card |
| `unpin` | `PushPinSlashIcon` | regular `textPrimary`; "Unpin from Home" in the Home card ContextMenu (7.23) |
| `camera` | `CameraIcon` | regular `textPrimary`; "Take photo" in the photo chooser ContextMenu |
| `photo` | `ImageIcon` | regular `textPrimary`; "Choose photo" in the photo chooser ContextMenu |
| `removePhoto` | `TrashIcon` | regular `danger`; "Remove picture" / "Remove photo" in the photo chooser ContextMenu |
| `report` | `FlagIcon` | regular; Info "Report pool picture" row (neutral `TintIcon`), "Report photo" in the avatar viewer (`onBrand`) |
| `survivor` | `HeartbeatIcon` | Survivor format; `lives` |
| `competition` (fallback when no crest) | `SoccerBallIcon` | regular |
| `players` | `UsersThreeIcon` | regular |
| `timesPerTeam` | `RepeatIcon` | regular |
| `tabSummary` | `HouseIcon` | regular / fill active |
| `tabPick` | custom `BallPuddleIcon` (line tracing of the app icon) | regular / fill active |
| `tabTable` | `RankingIcon` | regular / fill active |
| `tabInfo` | `InfoIcon` | regular / fill active |
| `tabPools` | `SoccerBallIcon` | regular / fill active |
| `tabNewPool` | `PlusCircleIcon` | regular / fill active |
| `tabProfile` | `UserCircleIcon` | regular / fill active |
| `editProfile` | `UserCircleIcon` | `TintIcon`, `brandText`, no tile |
| `changePassword` | `PasswordIcon` | same |
| `archive` | `ArchiveIcon` | same; duotone 48 for empty state |
| `notifications` | `BellIcon` | same |
| `reminders` | `AlarmIcon` | same |
| `results` | `SoccerBallIcon` | same |
| `darkModeOn` / `darkModeOff` | `MoonIcon` / `SunIcon` | Profile Dark mode row, follows the switch |
| `appearance` | `CircleHalfIcon` | not used while the row is a Dark mode switch |
| `support` | `EnvelopeIcon` | same |
| `help` | `QuestionIcon` | same |
| `terms` / `privacy` | `FileTextIcon` / `LockKeyIcon` | same |
| `signOut` | `SignOutIcon` | `TintIcon` brand on Profile; `danger` tone for Leave pool on Info |
| `deleteAccount` | `TrashIcon` | `TintIcon` `danger` tone: Delete account, Delete pool |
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

Current set (2026-12-18): `DoubleBoltIcon` (below), `PointsIcon` (Points format: podium with 2nd, 1st, 3rd blocks on a base line and a ball resting on the top step, centre 128/82 radius 40; the ball floated and read as a star before), `BallPuddleIcon` (Pick tab: Phosphor's SoccerBall scaled into a puddle with one drop, a line tracing of the app icon). `ShieldHeartIcon` and `CrestTickIcon` below are retired from the app (Survivor uses Phosphor's `HeartbeatIcon`, the Pick tab uses `BallPuddleIcon`); their specs stay for reference only.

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

#### ShieldHeartIcon (retired, was survivor format)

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

#### CrestTickIcon (retired, was pick, Pick tab, empty states)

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
- Below it, with `space.md`: the wordmark "Survivor Pool" in `title1` (28/34) but semibold, `brandText` (pitch green `#0F5236` in light, `#7FD9A8` in dark).
- Then the tagline in `subhead`, `textSecondary`: "Pick a team each week. Outlast your mates." (see voice.md).
- Mark to form: `space.huge`, as before.
- **Light mode** (`bg` `#F6F8F7`): the dark navy art stands out clearly on the pale background; its edges are defined. No border.
- **Dark mode** (`bg` `#0E0E10`): the bottom half (green pitch, crimson pool) stands out, but the top edge is near-black navy at about 1.1:1 against `bg`, so the top corners dissolve and the tile looks cut off. Add a 1pt hairline in `border` (`#29292C`) around the image, with the same 20pt radius, drawn on top of the image so it sits inside the 88pt. Dark mode only.
- **Small screens:** 88pt at all widths, including iPhone SE (375pt). If the form doesn't fit above the keyboard on SE, the screen scrolls; the mark doesn't shrink.

**Matchday artwork, not assigned yet:** `assets/brand/matchday-artwork.png` is a second render in the same style, kept for later use (store listing, onboarding or a splash hero). It isn't used anywhere yet. Assign it in a spec before anyone builds with it; inside the app the same no-text, no-glow rules apply.

---

## 5. Theme code structure

Replaces `src/theme/colors.js` with a small token module. Build this first; every component depends on it.

```
src/theme/
  palette.js       raw scales (section 1.2); imported only by tokens.js
  leagues.js       league brand/accent overrides inside pools (1.1)
  leagueLogos.js   bundled league logos where the provider's image doesn't fit (Ligue 1)
  tokens.js        light, dark (section 1.3), space, radius, elevation(isDark), layout, motion, iconSize
  typography.js    type styles (section 2), tabular, Android weight mapping
  ThemeProvider.js context: preference ('system' | 'light' | 'dark'), resolved scheme, setPreference
  index.js         export { ThemeProvider, useTheme, makeStyles, space, radius, layout, motion, iconSize, type }
  colors.js        compatibility shim during migration (below); delete when nothing imports it
src/components/
  Icon.js, TintIcon.js, icons/DoubleBoltIcon.js, icons/PointsIcon.js, icons/BallPuddleIcon.js
  AvatarViewer.js, InviteQrSheet.js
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
- Current: Profile has a "Dark mode" switch row under Appearance (Moon icon when on, Sun when off). The three-way System / Light / Dark row is not built.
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

Each component lists anatomy, tokens, sizes, states, behaviour and accessibility. States not listed don't apply. "Pressed" uses `Pressable` with the `pressed` overlay, with one exception: `ListRow` fades to 70% (`TouchableOpacity`, 7.5). Pool cards settle to 98% scale on press.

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
| `text` + `tone="danger"` | none / `dangerText` | same | Destructive text actions outside lists (Delete pool and Leave pool on Info are destructive `ListRow`s, 7.5) |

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
  - Field: height 48, `fillMuted`, `radius.md`, padding 12 horizontal, text `body` `textPrimary`, placeholder `textTertiary`, `letterSpacing: 0`.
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
- **Search use:** no label, `search` icon leading, `close` IconButton trailing ("Clear search") once there's text, placeholder names the thing ("Search players"). Shown only past a list's limit (competitions more than 8, players more than 10, All pools). See `specs/screens/large-pools.md`.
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
- **Long lists** (more than 10 players): the tab shows 10, your row, and a `SeeAllRow` (brandText title, chevron) into a full-screen list with search. See `specs/screens/large-pools.md`.
- **Rule:** use a ListGroup, not a card per item, for anything that is a list: settings, players, picks history, rules, members (P2).

**ListRow**
- **Anatomy:** leading slot, title, optional subtitle, trailing slot.
  - Leading: `TintIcon` (32 box, glyph 26, `brandText` or a concept tone, no tile), avatar 32, crest 24, or `ResultBadge`.
  - Trailing: value text, `Pill`, `Switch`, `CaretRightIcon` 16 `textTertiary`, or a checkmark.
- **Tokens:**
  - Height: min 52 (one line), 64 (with subtitle). Padding `space.lg` horizontal, `space.md` vertical. Gaps `space.md`.
  - Title `body` `textPrimary`. Subtitle `subhead` `textSecondary`. Value `subhead` `textSecondary`, tabular for numbers.
  - Divider: hairline `border`, inset from the title's left edge; none after the last row.
  - No settings squircles (retired 2026-12-18). Destructive rows (Delete account, Delete pool, Leave pool) use `TintIcon tone="danger"` and a `dangerText` title.
- **States:**
  - Pressed: the row fades to 70% opacity (`TouchableOpacity activeOpacity={0.7}`, Michael 2026-12-18). Switch rows don't dim.
  - Disabled: title and icon `textDisabled`, not pressable.
  - Selected (picker rows): trailing `CheckIcon` bold `brandText`, title `bodyStrong`.
  - Destructive: title `dangerText`.
  - "You" row (tables): `brandSubtle` fill, title `bodyStrong`, "You" pill after the name.
  - Loading: `Skeleton.Row`.
- **Behaviour:**
  - A chevron means it navigates. Rows that open a sheet or toggle have no chevron.
  - Switch rows: the platform `Switch` with `trackColor={{ true: colors.accent }}` at full strength (K6) and `thumbColor` default. Decision (Michael, 2026-12-18): the bright accent track stays; it is not a defect.
  - The title wraps to 2 lines max; the subtitle to 2; never truncate to a single ambiguous word.
- **Accessibility:**
  - One element per row: role `button` (navigates or acts), `switch` (with `accessibilityState.checked`), or none (static).
  - Label = title + subtitle + value ("Deadline reminders, Get reminded before a gameweek starts, on"). Leading icons are decorative.

### 7.6 ScreenHeader

Two variants (P3). The header sits on `bg`, not on a card.

- **Large** (tab roots: Profile, New pool; Home has its own greeting header):
  - `<ScreenHeader variant="large" title scrollY>` above the scroll view, and `<ScreenHeader.LargeTitle title>` as the first item inside it. The scroll view drives `scrollY` with `Animated.event` (native driver).
  - The large title is `title1` `textPrimary`, left-aligned at the gutter, and scrolls away with the content. Past it, the compact 44pt bar fades in with the title in `headline` centred and a hairline bottom border.
- **Standard** (pushed screens):
  - Safe-area top, 44pt bar: back `IconButton` (`CaretLeftIcon` 24) at left with the gutter, title `headline` centred (max 1 line, tail truncation), optional subtitle `caption` `textSecondary` under it, up to 2 trailing `IconButton`s.
  - Hairline bottom border appears only once content scrolls under it.
- **Pool screen:**
  - Standard header, title = pool name as the user typed it, subtitle "Premier League · Points".
  - Below it, the `PoolTabBar`.
  - The `brand` hero block (league-themed) lives in Summary content, not in the header.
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
| Pick | `BallPuddleIcon` | Pick |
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
- **Use:** only before destructive or irreversible actions: leave pool, delete pool, delete account, and an admin action that removes data. Not for normal actions, which are made reversible instead. The few agreed non-destructive confirmations (move a pick, both teams from one match, report a picture) use `variant: 'primary'`: `primary` button instead of `destructive` (voice.md section 8).
- **Anatomy:** scrim, bottom sheet on `surfaceRaised`, top corners `radius.lg`. Content: title `title3`, body `body` `textSecondary`, optional "what you lose" rows, optional type-to-confirm field, inline error, then stacked buttons: `destructive` large, `secondary` large "Cancel".
- **States:**
  - Default.
  - Loading: destructive button spinner, Cancel disabled, scrim tap ignored.
  - Error: inline error above the buttons, buttons re-enabled.
  - Disabled: the destructive button stays disabled until type-to-confirm matches.
- **Accessibility:** `accessibilityViewIsModal`, focus moves to the title, Android back = Cancel.

### 7.11 ResultBadge

Replaces ✓/✗ glyphs and mixed letter systems (S2, X2).

**Solid vs tint (Michael, 2026-12-21):** single-letter W/D/L squares (this badge) are solid. Chips that carry a team code (`TeamResultChip`) and the Home / All pools "Picked" pill use tints: in light mode the deeper `winTint` / `drawTint` / `lossTint` with `winText` / `drawText` / `lossText` (the pale `*Subtle` fills barely showed on white); in dark mode the deep `*Subtle` fills with bright text. A double week's chips on the pool card are stacked and outlined 1.5pt in `double`. The Picked pill is dashed `waiting` until this gameweek's pick has been played.

**Live chips (2026-12-26):** a dashed outline in how the pick stands (green / grey / red) with a bold solid outline pulsing over it every 2.4s (`motion.liveChipPulse`). With Reduce Motion, a slow 4s fade between 35% and full strength instead (`motion.liveChipFade`), so the chip still reads as live.

- **Anatomy:** a rounded square with one letter or a small icon.
- **Sizes:** `sm` 20 (dense lists, `captionStrong` letter), `md` 24 (default, `captionStrong`), `lg` 32 (`headline` bold). `radius.sm`.

| Result | Fill | Content | Accessibility label |
|---|---|---|---|
| Win | `win` | "W", white | "Won" |
| Draw | `draw` (grey) | "D", `onDraw` (white) | "Drew" |
| Loss | `loss` | "L", white | "Lost" |
| Missed pick (after the deadline) | `loss` | "L", white | "Missed pick, counts as a loss" |
| Waiting: no pick yet, or picked and not played | none, dashed 1pt `waitingBorder` | `ClockIcon` bold 16 (`xs`), `waiting` | "Waiting" or "Not played yet" |
| Live | `liveSubtle` | `LiveDot` 8pt centred, pulsing | "Live" |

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
- **Pick tab team cells:** the team cell is drawn with a 2pt outline that is transparent at rest (`layout.pool.cellBorder`). Selected (choosing now): `brandSubtle` fill and `brandText` outline. Your saved pick: a `winText` outline and no fill, in every gameweek past and present, so it reads lighter than Selected (2026-12-18).
- **Accessibility:** crest `accessible={false}`. The accessibility label is always the full name from `team.name`, even where the code or a truncated name is shown, so VoiceOver never reads "not" or "new". This is a label only; nothing visible changes.

### 7.13 StatBlock

Fixes the everywhere-identical big-number-over-tiny-caps tile (T4).

- **Anatomy:** value, label, optional delta.
- **Sizes:**
  - `default`: value `title2` tabular `textPrimary`, label `footnote` `textSecondary` below, `space.xxs` gap.
  - `hero`: value `display`.
  - `onBrand`: value `onBrand`, label `onBrandSecondary`.
- **Layout:** `StatBlock.Row`: 2 or 3 blocks in one row inside one container, separated by hairline vertical dividers (`border`, or `onBrandDivider` on brand). Used for Profile's Lifetime stats.
- **Exception, Home** (Michael, 2026-12-18, preferred over the row): Active pools and Picks needed are two separate stat cards side by side. Value `title1` tabular in `brandText`; Picks needed uses `warningText` when above 0, `brandText` at 0. Label `footnote` `textSecondary` below. The section header below them has one "See all" text link (`Button variant="text" size="small"`), no second link at the bottom.
- **Pool card stats:** each value (hearts, points, rank, team badge) sits in a fixed 24pt-high slot so the labels under them line up across the card.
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
- **Hold to view** (`HoldToViewAvatar` in `AvatarViewer.js`, Michael 2026-12-18): on Profile, holding your photo opens a full-screen viewer: the photo grows into a large circle (screen width − 64, max 320) over `overlayStrong`; a tap anywhere closes it (not release, which iOS can cancel). Without a photo it's a plain Avatar. Reduce motion: fade only. Profile's top row (photo, name) is not a link; Edit profile is its own row.
- **Report photo** (App Store guideline 1.2, Michael 2027-01-01): where the viewer opens on another player's photo (Info tab player list), a text button sits `space.xl` under the name: `report` icon `xs` + "Report photo" `subhead`, both `onBrand`, 44pt tall. It closes the viewer and opens the report sheet (voice.md section 8). Never on your own photo. With the button the backdrop isn't one "Close photo" element; VoiceOver closes it with the escape gesture.
- **Pools are never circles.** A pool's picture is a `PoolMark` rounded square (7.21), so a pool never reads as a person.
- **Accessibility:** decorative next to a visible name; otherwise `accessibilityRole="image"` with the username.

### 7.15 Pill

- **Anatomy:** optional leading icon `xs` 16 (`fill`, or `bold` for strokes), label `captionStrong`.
- **Size:** height 24, padding 8 horizontal (6 on the icon side), `radius.full`, gap `space.xs`.

| Tone | Fill / label + icon | Examples |
|---|---|---|
| `neutral` | `fillMuted` / `textSecondary` | "Picked" (`CheckCircleIcon`) on Home and All pools, "Pick needed" when not urgent, "Ended", "Locked" |
| `waiting` | no fill, dashed 1pt `waitingBorder` / `waitingText` | "Not played" |
| `brand` | `brandSubtle` / `brandText` | "Admin" (`CrownIcon`), "You" |
| `win` | `winSubtle` / `winText` | Win facts only. Not "Picked": that is neutral everywhere so amber "Pick needed" stands out (2026-12-18) |
| `draw` | `drawSubtle` / `drawText` | "Drew" (text-only result) |
| `loss` | `lossSubtle` / `lossText` | "Out" (`HeartBreakIcon`), "Missed" |
| `lives` | `livesSubtle` / `livesText`, icon `lives` | "2 lives" (`HeartIcon` fill) |
| `double` | `doubleSubtle` / `doubleText`, icon `double` | "Double week" (`DoubleBoltIcon` fill) |
| `warning` | `warningSubtle` / `warningText` | "Pick needed" inside 24 hours (`CircleDashedIcon`), "Starts in 3h" (`ClockCountdownIcon`) |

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

### 7.19 InviteQrSheet

Ships in the same build as the 2026-12-18 fixes.
- **Entry:** "Show QR code" `ListRow` on Info (`TintIcon` `qrCode`), next to the invite code. No chevron (opens a sheet).
- **Anatomy:** bottom sheet on `surfaceRaised`: pool name as title, the QR (220pt) drawn in `qrInk` on a `qrPaper` panel with a light quiet zone in both themes, the invite code, then a `primary` "Share invite" button (share icon) and a `text` "Done" button.
- **Behaviour:** scanning opens the app's Join screen for the pool, or the landing page with store buttons if the app isn't installed. Share uses the standard invite message (voice.md).

### 7.20 Info tab (pool)

- Player count appears once, in the players section heading ("8 players"), not again in the rules or a subtitle.
- Delete pool (admin) and Leave pool (others) are destructive `ListRow`s with `TintIcon tone="danger"` (`deleteAccount` / `signOut` glyphs) and `dangerText` titles, each opening a `ConfirmSheet`.
- **Pool picture (admin only, Michael 2027-01-01):** a `ListGroup` "Pool picture" after Double weeks and before Invite code, with one row: leading `PoolMark` at 32 (the picture, or the format glyph at 26 to match the other rows' `TintIcon`), title "Add picture" / "Change picture", chevron. While uploading or removing, the chevron is replaced by a small `ActivityIndicator` (`textTertiary`) and the row isn't pressable; the title keeps its colour. Footer: "Everyone in the pool sees it next to the pool’s name." Tapping opens the photo chooser as a `ContextMenu` (7.23) under the row, no preview: "Take photo" (`camera`), "Choose photo" (`photo`), "Remove picture" (`removePhoto`, destructive, only with a picture). Same on both platforms; replaces the system action sheet and `OptionsSheet` (Michael, 2027-01-01: the action sheet looks like an alert). The profile photo chooser follows the same rule. No confirmation before Remove: it is undone by choosing a picture again. Toasts in voice.md section 5.
- **Report pool picture (members, not the admin, only when the pool has a picture; Michael 2027-01-01, App Store guideline 1.2):** one `ListRow` in the last group, directly above Leave pool: `TintIcon` `report` (neutral), title "Report pool picture" in `textPrimary`, no chevron (it opens a sheet). Not its own "Pool picture" group: a section whose only job is reporting makes every pool picture look suspect. Opens the primary `ConfirmSheet` in voice.md section 8; on success the toast "Report sent".

### 7.21 PoolMark

- **What:** the one thing that stands for a pool in lists and headers. The admin's picture when set, else the format glyph (Survivor `survivor` in `lives`, Points `points` in `brandText`), bare, no tile.
- **Shape:** a rounded square, never a circle (people are circles, 7.14). Corner by size so it reads as the same shape at every size (about a quarter of the side): 24 or less `radius.sm`, 25 to 40 `radius.md`, above 40 `radius.lg`.
- **Edge:** a hairline (`StyleSheet.hairlineWidth`) in `border`, drawn on top of the picture with the same corner, in both modes. Without it a white logo disappears on a light card and a dark photo on a dark one (same reason as the login mark, 4.6).
- **Fill while loading:** `brandSubtle`, like Avatar.
- **Sizes in use:** Home pool card 36 (40 large), All pools rows 32, Finished pools rows 24, Info tab row 32, Join screen 56. The glyph fallback draws at the same size, except in a `ListRow` next to other icons, where it matches `TintIcon` (26 in a 32 box).
- **Accessibility:** decorative; the pool name is always next to it.
- **Not yet:** the pool screen header (`ScreenHeader`) shows the name only. See 9.

---

### 7.22 Pinned pools (Michael, 2027-01-01)

"So they always show on my screen without me having to dig deeper." Pins are stored on the server per user.
- **Order:** pinned pools first, oldest pin first; then pools needing a pick, soonest deadline first; then the rest in server order (`orderPools`). Home shows every pinned pool, even past three; "See all" shows while any pool is hidden.
- **All pools row:** trailing `IconButton` `pin` (`sm`, `inline`) between the status pill and the chevron. Unpinned: regular, `textSecondary`. Pinned: fill, `brandText` (the same on-state rule as tabs). Label "Pin {pool} to Home" / "Unpin {pool} from Home". The list does not re-sort while the screen is open: a tapped row stays under the finger, and the new order shows on the next load (pull to refresh or coming back). No toast here; the icon's fill is the feedback. Footer under the group: "Pinned pools show first on Home. You can also hold a pool on Home for its options."
- **Home card:** a pinned card shows `pin` fill `xs` `textTertiary` before the subtitle, `space.xxs` gap. Holding the card (400 ms) opens its `ContextMenu` (7.23) on both platforms: the card lifts over a dimmed screen and its options float under it (Michael, 2027-01-01: the system action sheet "looks like an alert"; he wants the floating list from pinning a chat in Instagram or Snapchat. A hold never acts on its own - it shows named options, so people learn what's there). No title and no Cancel row: the lifted card says which pool, and tapping outside closes. Today the only row is "Pin to Home" (`pin`) / "Unpin from Home" (`unpin`); new pool actions go in the same menu, most used first, destructive last. Choosing one shows a success toast (voice.md section 5), because the card moves or leaves Home. The VoiceOver action still pins directly, since it's already named.
- **Accessibility:** both offer a custom action "Pin to Home" / "Unpin from Home"; the label adds "pinned".
- **Errors:** the change shows straight away and is put back on failure, with the error toast "Couldn’t pin the pool" / "Couldn’t unpin the pool" and the mapped reason.
- **Small screens:** on iPhone SE the pill, pin and chevron leave the name about 90pt; names truncate with an ellipsis on one line, the pin never wraps or shrinks.

### 7.23 ContextMenu (Michael, 2027-01-01)

`components/ContextMenu.js`. What holding something opens, and the menu for a tapped control with a few named choices. Pattern: iOS context menu / pinning a chat in Instagram or Snapchat. Never `ActionSheetIOS` or `Alert` for a list of choices: they read as alerts.
- **Use:** 1 to 5 named actions about one thing on screen. Not for confirmations (ConfirmSheet, 7.10) or long lists (a screen or sheet).
- **Scrim:** `overlay`, fades with the menu. Tap anywhere outside closes; Android back closes.
- **Held item (hold only):** redrawn at its measured rect, non-interactive, no entrance animation (`animateIn={false}`), lifts to scale 1.02 (spring; none with Reduce Motion). No extra shadow or ring: the dim does the separating. Optional: a tapped control (photo chooser) passes no preview.
- **Panel:** `surfaceMenu`, `radius.lg` (14), `elevation.raised`, hairline (`StyleSheet.hairlineWidth`) `borderStrong` edge in both modes (dark shadows don't show on a black scrim, so the edge carries it; in light it is barely there), `overflow: hidden`. Width 240, or screen width minus 2 x `space.lg` if smaller.
- **Position:** `space.sm` (8) below the held item's visual bottom, left edge on the item's visual left edge. "Visual" means after the lift: `x - width * (scale - 1) / 2`, `y + height + height * (scale - 1) / 2`. Above the item if it doesn't fit above the home indicator, else pinned to the bottom gutter. Clamped to `space.lg` side gutters. For a trailing control (a picture at the right of a row) right-align to the control instead.
- **Rows:** 48pt, `space.lg` horizontal padding. Label `type.body` `textPrimary`, left, one line, ellipsis. Icon right, `sm` (20) regular, `textPrimary`; destructive rows `danger` label and icon. Every row has an icon from the set (4.4), state-specific where there is one (`pin` / `unpin`, not a filled pin for "Unpin"). Dividers between rows: hairline `borderStrong` (`border` disappears on `surfaceMenu` in dark). Pressed: `pressed` overlay on the row.
- **Order:** most used first, destructive last. No Cancel row, no title.
- **Motion:** spring in (scale 0.9 to 1, 8pt slide from the item, opacity), 120 ms ease-in out; the action runs after close. Reduce Motion: 150 ms fade, no scale or slide.
- **Accessibility:** rows are `menuitem` with the label; the panel is `accessibilityViewIsModal`; escape gesture closes. Holds that open it also offer the actions as VoiceOver custom actions on the item.
- **Haptic:** a light impact when the menu opens, once `expo-haptics` is in a build (native module, so it waits for the next build).

---

---

## 8. Patterns borrowed (not copied)

- **FotMob / Premier League:** W/D/L form badges as letter tiles; fixtures listed by match with kick-off times.
- **Sleeper:** one hero block that says where you stand this week (Summary hero on `brand`).
- **iOS Settings:** grouped lists with hairline dividers (the brand squircles were dropped 2026-12-18; icons sit bare).
- **ESPN:** compact tables with tabular numbers and a footnote for tie rules.

## 9. Open items

- **Ties in the table:** "=1" is the proposed display (P9). Confirm the tiebreak rule with Michael.
- **Password rule:** signup accepts 6 characters, reset and change need 8, and change also needs upper case, lower case and a number. One rule is needed before the TextField copy is final; recommendation in voice.md.
- **Pool picture in the pool header:** the pool screen header shows the name and format only. Adding a 24 `PoolMark` before the title is the obvious next place for the picture; it needs a check on iPhone SE with long names before it is specced.
- **Dark mode screenshots** have still not been captured (K7). Capture them once the tokens land, before sign-off.
