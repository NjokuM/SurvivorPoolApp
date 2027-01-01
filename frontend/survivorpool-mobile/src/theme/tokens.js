// Semantic design tokens (design-system.md sections 1.3 and 3).
// `light` and `dark` have identical keys. Screens get them via useTheme().
import { Platform, StyleSheet } from 'react-native';
import {
  pitch,
  green,
  neutralLight as nl,
  neutralDark as nd,
  red,
  crimson,
  orange,
  blue,
  extra,
} from './palette';

export const light = {
  // Surfaces and text
  bg: nl[25],
  surface: nl[0],
  surfaceRaised: nl[0],
  // ContextMenu panel (design review 2027-01-01): a step brighter than
  // surfaceRaised in dark so it doesn't read as part of the lifted card.
  surfaceMenu: nl[0],
  surfaceSunken: nl[50],
  // Insets that sit on a card - pills, stat strips, chips. Raised (not
  // sunken) in dark mode so they don't read as holes (design review 2026-12-18).
  fillMuted: nl[50],
  border: nl[150],
  borderStrong: nl[200],
  // Visible press feedback (Michael, 2026-12-18: 6% couldn't be seen)
  pressed: 'rgba(17,26,21,0.12)',
  // QR codes are dark on white in both themes - cameras need the contrast
  qrInk: '#000000',
  qrPaper: '#FFFFFF',
  overlay: 'rgba(7,12,9,0.48)',
  // Full-screen photo viewer backdrop (2026-12-18)
  overlayStrong: 'rgba(0,0,0,0.88)',
  skeleton: extra.skeletonLight,
  textPrimary: nl[900],
  textSecondary: nl[600],
  textTertiary: nl[500],
  textDisabled: nl[400],
  disabledFill: nl[100],

  // Brand and action
  brand: pitch[800],
  onBrand: extra.white,
  onBrandSecondary: pitch[200],
  brandText: pitch[700],
  brandSubtle: pitch[100],
  accent: green[550],
  accentPressed: green[600],
  onAccent: extra.onAccent,
  accentText: green[800],
  accentSubtle: green[100],

  // Results and game states
  win: green[700],
  winText: green[750],
  winSubtle: green[120],
  // Result chips and the Picked pill on white: deeper tints so they show
  // (Michael, 2026-12-20).
  winTint: green[200],
  // Draws are grey; amber is gone (Michael, 2026-12-16).
  draw: nl[500],
  onDraw: extra.white,
  drawText: nl[600],
  drawSubtle: nl[100],
  drawTint: nl[175],
  loss: red[600],
  lossText: red[700],
  lossSubtle: red[100],
  lossTint: red[200],
  waiting: nl[500],
  waitingText: nl[600],
  waitingSubtle: 'transparent', // pending picks: a dashed outline, no fill
  waitingBorder: nl[200],
  // A pick whose match is being played: a green tint, like the Premier
  // League app (Michael, 2026-12-16). Fixed green, never a league colour.
  liveSubtle: green[120],
  liveText: green[800],
  live: green[600], // the live dot
  lives: crimson[600],
  livesText: crimson[700],
  livesSubtle: crimson[100],
  double: blue[600],
  doubleText: blue[700],
  doubleSubtle: blue[100],
  warning: orange[600],
  warningText: orange[700],
  warningSubtle: orange[100],
  danger: red[600],
  onDanger: extra.white,
  dangerPressedOverlay: 'rgba(0,0,0,0.12)',
  dangerText: red[700],
  dangerSubtle: red[100],
  onWin: extra.white,
  onLoss: extra.white,

  // On the brand hero (dark surface in both themes)
  onBrandDivider: 'rgba(255,255,255,0.16)',
  onBrandPressed: 'rgba(255,255,255,0.08)',
  skeletonOnBrand: 'rgba(255,255,255,0.12)',

  // Toast: a dark chip in both themes (section 7.9)
  toastBg: extra.toastBgLight,
  toastBorder: 'transparent',
  toastText: nd[900],
  toastTextSecondary: nd[750],
  toastSuccess: green[450],
  toastError: red[300],
  toastInfo: nd[750],
  toastAction: green[400],
  toastPressed: 'rgba(255,255,255,0.08)',

  statusBar: 'dark-content',
};

export const dark = {
  bg: nd[50],
  surface: nd[100],
  surfaceRaised: nd[150],
  surfaceMenu: nd[200],
  surfaceSunken: nd[0],
  fillMuted: nd[150],
  border: nd[200],
  borderStrong: nd[300],
  pressed: 'rgba(242,245,243,0.16)',
  qrInk: '#000000',
  qrPaper: '#FFFFFF',
  overlay: 'rgba(0,0,0,0.6)',
  overlayStrong: 'rgba(0,0,0,0.88)',
  skeleton: extra.skeletonDark,
  textPrimary: nd[900],
  textSecondary: nd[700],
  textTertiary: nd[600],
  textDisabled: nd[500],
  disabledFill: nd[175],

  brand: pitch[900],
  onBrand: extra.white,
  onBrandSecondary: pitch[200],
  brandText: pitch[300],
  brandSubtle: extra.brandSubtleDark,
  accent: green[500],
  accentPressed: green[650],
  onAccent: extra.onAccent,
  accentText: green[400],
  accentSubtle: green[950],

  win: green[700],
  winText: green[450],
  winSubtle: green[960],
  winTint: green[960],
  draw: nd[500],
  onDraw: extra.white,
  drawText: nd[750],
  drawSubtle: nd[250],
  drawTint: nd[250],
  loss: red[600],
  lossText: red[300],
  lossSubtle: red[950],
  lossTint: red[950],
  waiting: nd[600],
  waitingText: nd[700],
  waitingSubtle: 'transparent',
  waitingBorder: nd[300],
  liveSubtle: green[950],
  liveText: green[400],
  live: green[500],
  lives: crimson[500],
  livesText: crimson[450], // 5.3:1 on livesSubtle; hearts stay crimson 500
  livesSubtle: crimson[950],
  double: blue[400],
  doubleText: blue[300],
  doubleSubtle: blue[950],
  warning: orange[400],
  warningText: orange[400],
  warningSubtle: orange[950],
  danger: red[600],
  onDanger: extra.white,
  dangerPressedOverlay: 'rgba(0,0,0,0.12)',
  dangerText: red[300],
  dangerSubtle: red[950],
  onWin: extra.white,
  onLoss: extra.white,

  onBrandDivider: 'rgba(255,255,255,0.16)',
  onBrandPressed: 'rgba(255,255,255,0.08)',
  skeletonOnBrand: 'rgba(255,255,255,0.12)',

  toastBg: nd[250],
  toastBorder: nd[300],
  toastText: nd[900],
  toastTextSecondary: nd[750],
  toastSuccess: green[450],
  toastError: red[300],
  toastInfo: nd[750],
  toastAction: green[400],
  toastPressed: 'rgba(255,255,255,0.08)',

  statusBar: 'light-content',
};

// 4pt spacing scale (3.1)
export const space = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 48,
};

// Four radii (3.2). `brandTile` is the one documented exception: the 72pt
// login tile, matching the iOS app icon mask ratio.
export const radius = {
  sm: 6,
  md: 10,
  lg: 14,
  full: 999,
  brandTile: 16,
  // The login mark (4.6): the app icon artwork clipped at the iOS app-icon
  // ratio, 22.37% of 88. Used nowhere else.
  loginMark: 20,
  // radius.md - 2: the segmented-control thumb (7.7) and the team result
  // chip on Summary (Michael, 2026-12-13).
  inner: 8,
};

// Two elevation levels (3.3). Android uses `elevation`, iOS the shadow props.
export const elevation = (isDark) => {
  const colors = isDark ? dark : light;
  return {
    flat: {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: colors.border,
    },
    raised: Platform.select({
      ios: {
        shadowColor: extra.shadow,
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: isDark ? 0.4 : 0.12,
        shadowRadius: 24,
      },
      default: {
        elevation: 8,
      },
    }),
  };
};

// Layout (3.4)
export const layout = {
  gutter: 16,
  maxContentWidth: 600,
  rowMinHeight: 52,
  rowMinHeightWithSubtitle: 64,
  hitTarget: 44,
  headerHeight: 44,
  tabBarHeight: 56,
  buttonHeight: { large: 52, medium: 44, small: 32 },
  fieldHeight: 48,
  toastMaxWidth: 480,
  toastMinHeight: 52,
  sheetMaxWidth: 560,
  // Component geometry (design-system.md section 7 and the screen specs'
  // "Changes from Michael's prototype review").
  leadingSlot: 28, // fixed leading-icon slot in every list row
  rowPaddingVertical: 12, // on top of rowMinHeight, so 2-line rows breathe
  squircle: 28, // settings squircle in rows
  sectionHeaderHeight: 44, // ListGroup header with trailing controls
  iconButtonPressed: 36, // pressed circle and outlined stepper button
  segmentedHeight: 36,
  loginMark: 88, // sign-in.md 2: the app icon artwork, same size at all widths
  socialButtonHeight: 48, // Continue with Apple / Google (sign-in.md 2)
  tallScreen: 700, // sign-in.md 2: screens at least this tall get space.huge above the form
  progressHeight: 4, // Create Pool step progress bar (create-pool.md 4)
  stepperValueMinWidth: 32, // value between the stepper buttons (create-pool.md 7)
  stepperRowMinHeight: 76, // create-pool.md 7
  segmentedPadding: 2,
  tabIndicator: 2,
  dot: 8, // live dot, attention dot
  dotOffset: 10, // attention dot centre from the tab icon centre (+x, -y)
  pillHeight: 24,
  pillCount: 20,
  chip: { minWidth: 52, height: 28, paddingHorizontal: 10, gap: 6 }, // TeamResultChip (Michael's numbers)
  badge: { sm: 20, md: 24, lg: 32 }, // ResultBadge
  crest: { compact: 16, inline: 24, stacked: 32, hero: 40 }, // TeamLabel
  avatar: { xs: 24, sm: 32, md: 40, lg: 64 },
  avatarInitialRatio: 0.45,
  emptyBodyMaxWidth: 300, // EmptyState body (7.16)
  // Table grid (table.md sections 10 and 11): fixed columns, name flexes.
  // Spacing follows the original pre-redesign table (Michael's phone
  // review, 2026-12-13). No column gap: the fixed widths do the spacing.
  table: {
    rank: 36,
    stat: 26, // P W D L
    gd: 36, // wide cells
    pts: 36,
    lives: 28,
    chevron: 16,
    movement: 24, // weekly movement slot (caret + places), only while a gameweek is being played
    logo: 22, // team crest in the Teams table
    namePadding: 6, // either side of the name cell; also crest-to-name gap
    gap: 0,
    rowPadding: 8, // horizontal, header and rows
    rowPaddingVertical: 14,
    headerPaddingVertical: 10,
    stackAbove: 1.3, // font scale above which rows stack (X4)
  },
  // Pool screens (pool-summary.md, make-pick.md, table.md)
  pool: {
    heroTopLine: 20, // "Gameweek 15" line on the Summary hero
    heroPickLine: 56, // min height of a hero pick line
    stepperLabel: 104, // min width of "Gameweek 15" between the arrows
    stepperRow: 52, // Make Pick gameweek stepper
    fixtureCentre: 64, // kick-off / score column in a match row
    fixtureCell: 56, // min height of a team cell in a match row
    fixtureRow: 64, // min height of a match row
    cellBorder: 2, // selected team cell outline (always drawn, transparent at rest)
    choiceChip: 36, // double-week "Change" chips
    gwColumn: 32, // Player picks gameweek column
  },
};

// Opacity values with a single documented use each.
export const opacity = {
  disabledImage: 0.4, // crests on disabled team cells (7.12); the used-up double-week switch
  skeletonLow: 0.55, // skeleton pulse low point (7.17)
  liveRing: 0.5, // live dot ring start (7.18)
};

// Motion (3.5)
export const motion = {
  fast: 150,
  base: 250,
  slow: 350,
  sheetOut: 200,
  skeletonHalf: 800, // skeleton pulse half-cycle (7.17)
  livePulse: 1500, // live dot ring (7.18)
  // Live pick chips: a slower pulse (Michael, 2026-12-26: 1.5s felt too
  // fast), and with Reduce Motion a slower, softer fade instead of none.
  liveChipPulse: 2400,
  liveChipFade: 4000,
};

// Icon sizes (4.2)
export const iconSize = {
  xs: 16,
  sm: 20,
  md: 24,
  lg: 32,
  xl: 48,
};
