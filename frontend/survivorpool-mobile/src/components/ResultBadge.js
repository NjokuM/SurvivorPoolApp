// ResultBadge (design-system.md 7.11). Not tappable.
//
// Props:
//   result  'win' | 'draw' | 'loss' | 'missed' | 'noPick' | 'waiting' | 'live'
//           noPick: a week with no pick that was never scored (e.g. before
//           the player joined): grey, with a dash
//   size    'sm' 20 | 'md' 24 (default) | 'lg' 32
//   label   override the accessibility label (e.g. "Not played yet")
//   accessible  default true; pass false when the row composes the label
//   tone    'default' | 'onBrand' (live dot uses the hero's dark accent)
import { Text, View } from 'react-native';
import Icon from './Icon';
import LiveDot from './LiveDot';
import { useTheme, makeStyles, fontScale, weight } from '../theme';

// result -> [fill, letter colour, letter, default label]
const RESULTS = {
  win: ['win', 'onWin', 'W', 'Won'],
  draw: ['draw', 'onDraw', 'D', 'Drew'],
  loss: ['loss', 'onLoss', 'L', 'Lost'],
  missed: ['loss', 'onLoss', 'L', 'Missed pick, counts as a loss'],
  noPick: ['disabledFill', 'textSecondary', '–', 'No pick made'],
  waiting: ['waitingSubtle', 'waiting', null, 'Waiting'],
  live: ['waitingSubtle', 'waiting', null, 'Live'],
};

export default function ResultBadge({ result, size = 'md', label, accessible = true, tone, style, testID }) {
  const { colors, layout } = useTheme();
  const styles = useStyles();
  const entry = RESULTS[result];
  if (!entry) {
    if (__DEV__) console.error(`ResultBadge: unknown result "${result}"`);
    return null;
  }
  const [fill, ink, letter, defaultLabel] = entry;
  const px = layout.badge[size] ?? layout.badge.md;

  let content;
  if (result === 'live') content = <LiveDot tone={tone} />;
  else if (result === 'waiting') content = <Icon name="pending" size="xs" weight="bold" color={ink} />;
  else
    content = (
      <Text
        maxFontSizeMultiplier={fontScale.compact}
        style={[size === 'lg' ? styles.letterLarge : styles.letter, { color: colors[ink] }]}
      >
        {letter}
      </Text>
    );

  return (
    <View
      accessible={accessible}
      accessibilityRole={accessible ? 'text' : undefined}
      accessibilityLabel={accessible ? label ?? defaultLabel : undefined}
      importantForAccessibility={accessible ? 'yes' : 'no-hide-descendants'}
      testID={testID}
      style={[
        styles.badge,
        { width: px, height: px, backgroundColor: colors[fill] },
        // Not played yet / live: a dashed outline, no fill (Michael, 2026-12-16)
        (result === 'waiting' || result === 'live') && { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.waitingBorder },
        style,
      ]}
    >
      {content}
    </View>
  );
}

const useStyles = makeStyles(({ radius, type }) => ({
  badge: { borderRadius: radius.sm, alignItems: 'center', justifyContent: 'center' },
  letter: { ...type.captionStrong, textAlign: 'center', includeFontPadding: false },
  letterLarge: { ...type.headline, fontWeight: weight.bold, textAlign: 'center', includeFontPadding: false },
}));
