// Pill (design-system.md 7.15). States a fact; never a button.
//
// Props:
//   label       text (sentence case)
//   tone        'neutral' | 'waiting' | 'brand' | 'win' | 'draw' | 'loss' |
//               'lives' | 'double' | 'warning'
//   icon        optional semantic Icon name, 16pt, decorative
//   iconWeight  'fill' (default) or 'bold' for stroke-only glyphs
//   count       number: renders the count variant (20 tall, min width 20,
//               tabular). `label` is ignored.
//   accessibilityLabel  optional; defaults to the visible text
//   style       aligns to flex-start by default (so it never stretches in a
//               column); pass alignSelf: 'center' inside rows
//   solid       light mode only: win / draw / loss tones use the deeper
//               result-chip tints (Michael, 2026-12-20)
//   onBrand     on the brand hero, which is dark in both themes: uses the
//               dark-theme values of the tone (pool-summary.md 2.3.A)
import { Text, View } from 'react-native';
import Icon from './Icon';
import { useTheme, makeStyles, fontScale, tabular } from '../theme';
import { dark } from '../theme/tokens';

// tone -> [fill, label colour, icon colour]
const TONES = {
  neutral: ['fillMuted', 'textSecondary', 'textSecondary'],
  waiting: ['waitingSubtle', 'waitingText', 'waitingText'],
  brand: ['brandSubtle', 'brandText', 'brandText'],
  win: ['winSubtle', 'winText', 'winText'],
  draw: ['drawSubtle', 'drawText', 'drawText'],
  loss: ['lossSubtle', 'lossText', 'lossText'],
  lives: ['livesSubtle', 'livesText', 'lives'],
  double: ['doubleSubtle', 'doubleText', 'double'],
  warning: ['warningSubtle', 'warningText', 'warningText'],
};

export const PILL_TONES = Object.keys(TONES);

// tone -> [fill, label, icon] for `solid` in light mode.
const SOLID_TONES = {
  win: ['winTint', 'winText', 'winText'],
  draw: ['drawTint', 'drawText', 'drawText'],
  loss: ['lossTint', 'lossText', 'lossText'],
};

export default function Pill({
  label,
  tone = 'neutral',
  icon,
  iconWeight = 'fill',
  count,
  accessibilityLabel,
  onBrand = false,
  solid = false,
  style,
  testID,
}) {
  const { colors: themeColors, isDark } = useTheme();
  const colors = onBrand ? dark : themeColors;
  const styles = useStyles();
  const [fill, text, iconColor] = (solid && !isDark && !onBrand && SOLID_TONES[tone]) || TONES[tone] || TONES.neutral;
  const isCount = count !== undefined && count !== null;
  const content = isCount ? String(count) : label;

  return (
    <View
      accessible
      accessibilityRole="text"
      accessibilityLabel={accessibilityLabel ?? content}
      testID={testID}
      style={[
        isCount ? styles.count : styles.pill,
        icon && !isCount && styles.withIcon,
        { backgroundColor: colors[fill] },
        tone === 'waiting' && { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.waitingBorder },
        style,
      ]}
    >
      {icon && !isCount && <Icon name={icon} size="xs" weight={iconWeight} color={colors[iconColor]} />}
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={fontScale.compact}
        style={[styles.label, isCount && tabular, { color: colors[text] }]}
      >
        {content}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(({ space, radius, layout, type }) => ({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: space.xs,
    minHeight: layout.pillHeight,
    paddingHorizontal: space.sm,
    borderRadius: radius.full,
    flexShrink: 0,
  },
  // 6 on the icon side, 8 on the label side (7.15).
  withIcon: { paddingLeft: space.sm - space.xxs },
  count: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    minWidth: layout.pillCount,
    height: layout.pillCount,
    paddingHorizontal: space.xs,
    borderRadius: radius.full,
  },
  label: type.captionStrong,
}));
