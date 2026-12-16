// TeamResultChip (pool-summary.md "Change 2", Michael 2026-12-13).
// The trailing pick in Summary's picks rows: the team's 3-letter code on a
// result-coloured background. No crest, no separate badge.
//
// Props:
//   team     { name, short_name } as the API returns it. The code shown is
//            `short_name` (today's display); the label is always `name`.
//   result   'win' | 'draw' | 'loss' | 'missed' | 'waiting' | 'live'
//   accessible  default true; pass false when the row composes its label
//   live     { result: 'win' | 'draw' | 'loss', score: '1–0' } while the
//            match is being played (Michael, 2026-12-16): the chip shows the
//            score and is tinted by how the pick stands right now
//
// TeamResultChip.Double: the double-week form, a blue DoubleBolt 16 then two
// chips, gap 6. Props: picks [{ team, result }, { team, result }].
import { Text, View } from 'react-native';
import Icon from './Icon';
import LiveDot from './LiveDot';
import { useTheme, makeStyles, fontScale, tabular } from '../theme';

// result -> [fill, text, spoken result]
const RESULTS = {
  win: ['winSubtle', 'winText', 'won'],
  draw: ['drawSubtle', 'drawText', 'drew'],
  loss: ['lossSubtle', 'lossText', 'lost'],
  missed: ['lossSubtle', 'lossText', 'missed pick'],
  waiting: ['waitingSubtle', 'waitingText', 'not played yet'],
  live: ['waitingSubtle', 'waitingText', 'playing now'],
};

// Not played yet / playing now: a dashed outline like an unpressed button,
// no fill (Michael, 2026-12-16).
const PENDING = new Set(['waiting', 'live']);

export const teamResultLabel = (team, result) => {
  const spoken = (RESULTS[result] ?? RESULTS.waiting)[2];
  return team?.name ? `${team.name}, ${spoken}` : spoken;
};

const LIVE_SPOKEN = { win: 'winning', draw: 'drawing', loss: 'losing' };

export default function TeamResultChip({ team, result = 'waiting', live, accessible = true, style, testID }) {
  const { colors } = useTheme();
  const styles = useStyles();
  if (live?.result) {
    const [fill, text] = RESULTS[live.result];
    const code = team?.short_name ?? team?.name ?? '';
    return (
      <View
        accessible={accessible}
        accessibilityRole={accessible ? 'text' : undefined}
        accessibilityLabel={accessible ? `${team?.name ?? code}, ${LIVE_SPOKEN[live.result]} ${live.score}, playing now` : undefined}
        importantForAccessibility={accessible ? 'yes' : 'no-hide-descendants'}
        testID={testID}
        style={[styles.chip, styles.liveChip, { backgroundColor: colors[fill] }, style]}
      >
        <LiveDot />
        <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.compact} style={[styles.code, { color: colors[text] }]}>
          {code} {live.score}
        </Text>
      </View>
    );
  }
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
        <TeamResultChip key={p.team?.id ?? i} team={p.team} result={p.result} live={p.live} accessible={false} />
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
  liveChip: { flexDirection: 'row', gap: layout.chip.gap },
}));
