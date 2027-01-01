// TeamResultChip (pool-summary.md "Change 2", Michael 2026-12-13).
// The trailing pick in Summary's picks rows: the team's 3-letter code on a
// result-coloured background. No crest, no separate badge.
//
// Props:
//   team     { name, short_name } as the API returns it. The code shown is
//            `short_name` (today's display); the label is always `name`.
//   result   'win' | 'draw' | 'loss' | 'missed' | 'waiting' | 'live'
//   accessible  default true; pass false when the row composes its label
//   standing  while the match is being played (result 'live'): how the pick
//            stands, 'win' | 'draw' | 'loss'. The chip pulses in that
//            colour, green / grey / red (Michael, 2026-12-16), every 2.4s;
//            under Reduce Motion a slow 4s fade (2026-12-26).
//
// TeamResultChip.Double: the double-week form, a blue DoubleBolt 16 then two
// chips, gap 6. Props: picks [{ team, result }, { team, result }].
import { useEffect, useRef } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import useReduceMotion from '../hooks/useReduceMotion';
import Icon from './Icon';
import { useTheme, makeStyles, fontScale, tabular } from '../theme';

// result -> [fill, text, spoken result]
const RESULTS = {
  win: ['winSubtle', 'winText', 'won'],
  draw: ['drawSubtle', 'drawText', 'drew'],
  loss: ['lossSubtle', 'lossText', 'lost'],
  missed: ['lossSubtle', 'lossText', 'missed pick'],
  waiting: ['waitingSubtle', 'waitingText', 'not played yet'],
  live: ['liveSubtle', 'liveText', 'playing now'],
};

// result -> [fill, text] for light mode: deeper tints than the Subtle
// fills, which barely showed on white.
const SOLID = {
  win: ['winTint', 'winText'],
  draw: ['drawTint', 'drawText'],
  loss: ['lossTint', 'lossText'],
  missed: ['lossTint', 'lossText'],
};

// Not played yet / playing now: a dashed outline like an unpressed button,
// no fill (Michael, 2026-12-16).
const PENDING = new Set(['waiting']);

export const teamResultLabel = (team, result) => {
  const spoken = (RESULTS[result] ?? RESULTS.waiting)[2];
  return team?.name ? `${team.name}, ${spoken}` : spoken;
};

const STANDING = {
  win: ['win', 'winText', 'winning'],
  draw: ['draw', 'drawText', 'drawing'],
  loss: ['loss', 'lossText', 'losing'],
};

// The live chip (Michael, 2026-12-16): no fill, a dashed outline like a
// pending pick but in how the pick stands (green / grey / red), with a bold
// solid outline that pulses in and out over it. Reduce Motion: a slower,
// softer fade (never fully gone) instead of the pulse.
function LiveChip({ team, standing, accessible, style, testID }) {
  const { colors, motion } = useTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const pulse = useRef(new Animated.Value(0)).current;
  const [line, text, spoken] = STANDING[standing] ?? STANDING.draw;

  useEffect(() => {
    // Reduce Motion: a slow, gentle fade that never fully disappears, so the
    // chip still reads as live without a pulse (Michael, 2026-12-26).
    const [from, to, cycle] = reduceMotion ? [0.35, 1, motion.liveChipFade] : [0, 1, motion.liveChipPulse];
    pulse.setValue(from);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: to, duration: cycle / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: from, duration: cycle / 2, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [reduceMotion, pulse, motion.liveChipPulse, motion.liveChipFade]);

  const code = team?.short_name ?? team?.name ?? '';
  return (
    <View
      accessible={accessible}
      accessibilityRole={accessible ? 'text' : undefined}
      accessibilityLabel={accessible ? `${team?.name ?? code}, playing now, ${spoken}` : undefined}
      importantForAccessibility={accessible ? 'yes' : 'no-hide-descendants'}
      testID={testID}
      style={[styles.chip, { borderWidth: 1, borderStyle: 'dashed', borderColor: colors[line] }, style]}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.liveOutline, { borderColor: colors[line], opacity: pulse }]}
      />
      <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.compact} style={[styles.code, { color: colors[text] }]}>
        {code}
      </Text>
    </View>
  );
}

export default function TeamResultChip({ team, result = 'waiting', standing, accessible = true, style, testID }) {
  const { colors, isDark } = useTheme();
  const styles = useStyles();
  if (result === 'live') {
    return <LiveChip team={team} standing={standing} accessible={accessible} style={style} testID={testID} />;
  }
  // Light mode: played results use deeper tints so they stand out on white
  // (Michael, 2026-12-20). Dark mode keeps the bright text on a deep tint.
  const [fill, text] = (!isDark && SOLID[result]) || RESULTS[result] || RESULTS.waiting;

  return (
    <View
      accessible={accessible}
      accessibilityRole={accessible ? 'text' : undefined}
      accessibilityLabel={accessible ? teamResultLabel(team, result) : undefined}
      importantForAccessibility={accessible ? 'yes' : 'no-hide-descendants'}
      testID={testID}
      style={[
        styles.chip,
        { backgroundColor: colors[fill] },
        PENDING.has(result) && { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.waitingBorder },
        style,
      ]}
    >
      <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.compact} style={[styles.code, { color: colors[text] }]}>
        {team?.short_name ?? team?.name ?? ''}
      </Text>
    </View>
  );
}

function Double({ picks = [], accessible = true, style }) {
  const styles = useStyles();
  const label = ['Double week', ...picks.map((p) => teamResultLabel(p.team, p.result))].join('. ');
  return (
    <View
      accessible={accessible}
      accessibilityRole={accessible ? 'text' : undefined}
      accessibilityLabel={accessible ? label : undefined}
      style={[styles.double, style]}
    >
      <Icon name="doubleWeek" size="xs" weight="fill" color="double" />
      {picks.map((p, i) => (
        <TeamResultChip key={p.team?.id ?? i} team={p.team} result={p.result} standing={p.standing} accessible={false} />
      ))}
    </View>
  );
}

TeamResultChip.Double = Double;

const useStyles = makeStyles(({ layout, radius, type }) => ({
  chip: {
    minWidth: layout.chip.minWidth,
    height: layout.chip.height,
    paddingHorizontal: layout.chip.paddingHorizontal,
    borderRadius: radius.inner,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  code: { ...type.subheadStrong, ...tabular, textAlign: 'center', includeFontPadding: false },
  double: { flexDirection: 'row', alignItems: 'center', gap: layout.chip.gap },
  // Sits exactly over the chip's 1pt dashed border.
  liveOutline: { position: 'absolute', top: -1, left: -1, right: -1, bottom: -1, borderWidth: 2, borderRadius: radius.inner },
}));
