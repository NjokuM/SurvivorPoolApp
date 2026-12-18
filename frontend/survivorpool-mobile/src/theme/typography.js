// Type styles (design-system.md section 2).
// Platform font (SF Pro / Roboto), so fontFamily is left unset.
import { Platform } from 'react-native';

export const weight = {
  regular: '400',
  // Roboto has no 600 and RN snaps it to bold, so Android uses Medium.
  semibold: Platform.select({ android: '500', default: '600' }),
  bold: '700',
  heavy: '800', // table points (table.md 11)
};

// Spread into any style for numbers that sit in columns or change in place.
export const tabular = { fontVariant: ['tabular-nums'] };

// maxFontSizeMultiplier per style group (Dynamic Type rules in section 2).
// Pass as a Text prop: <Text maxFontSizeMultiplier={fontScale.body}>.
export const fontScale = {
  body: 1.6,
  compact: 1.3, // caption / captionStrong in tab bars, pills and badges
  display: 1.2, // display and code
};

const style = (fontSize, lineHeight, fontWeight, extra = {}) => ({
  fontSize,
  lineHeight,
  fontWeight,
  letterSpacing: 0,
  ...extra,
});

export const type = {
  display: style(34, 41, weight.bold, tabular),
  title1: style(28, 34, weight.bold),
  title2: style(22, 28, weight.bold),
  title3: style(20, 25, weight.semibold),
  headline: style(17, 22, weight.semibold),
  body: style(16, 22, weight.regular),
  bodyStrong: style(16, 22, weight.semibold),
  subhead: style(15, 20, weight.regular),
  subheadStrong: style(15, 20, weight.semibold),
  footnote: style(13, 18, weight.regular),
  footnoteStrong: style(13, 18, weight.semibold),
  caption: style(12, 16, weight.regular),
  captionStrong: style(12, 16, weight.semibold),
  code: style(28, 34, weight.semibold, { ...tabular, letterSpacing: 2 }),
  // Table grid (table.md 11), one step up from the original table so it
  // matches the Summary picks list (Michael, 2026-12-16, accessibility).
  tableHeader: style(13, 18, weight.bold, tabular),
  tableRank: style(15, 20, weight.bold, tabular),
  tableCell: style(15, 20, weight.semibold, tabular),
  tablePoints: style(16, 22, weight.heavy, tabular),
  tableName: style(16, 22, weight.regular),
  tableNameStrong: style(16, 22, weight.semibold),
};
