// TeamResultChip (pool-summary.md "Change 2", Michael 2026-12-13).
// The trailing pick in Summary's picks rows: the team's 3-letter code on a
// result-coloured background. No crest, no separate badge.
//
// Props:
//   team     { name, short_name } as the API returns it. The code shown is
//            `short_name` (today's display); the label is always `name`.
//   result   'win' | 'draw' | 'loss' | 'missed' | 'waiting' | 'live'
//   accessible  default true; pass false when the row composes its label
//            'live' (match being played) is a green tint, no score
//            (Michael, 2026-12-16)
//
// TeamResultChip.Double: the double-week form, a blue DoubleBolt 16 then two
// chips, gap 6. Props: picks [{ team, result }, { team, result }].
import { Text, View } from 'react-native';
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

// Not played yet / playing now: a dashed outline like an unpressed button,
// no fill (Michael, 2026-12-16).
const PENDING = new Set(['waiting']);

export const teamResultLabel = (team, result) => {
  const spoken = (RESULTS[result] ?? RESULTS.waiting)[2];
  return team?.name ? `${team.name}, ${spoken}` : spoken;
};

export default function TeamResultChip({ team, result = 'waiting', accessible = true, style, testID }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [fill, text] = RESULTS[result] ?? RESULTS.waiting;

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
        <TeamResultChip key={p.team?.id ?? i} team={p.team} result={p.result} accessible={false} />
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
}));
