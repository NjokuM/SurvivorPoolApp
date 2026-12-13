// Table grid (table.md 2.3 to 2.5, plus Michael's prototype review): the
// header and every row share one fixed column grid, so each number sits
// under its heading.
//
//   points / teams: rank 26 | name flex | P W D L 20 each | GD 34 | Pts 30 | chevron 16
//   survivor:       rank 26 | name flex | P W D L 20 each | Pts 30 | lives 34 | chevron 16
//   column gap 4, row padding 12. Numbers right-aligned and tabular.
//
// Above a font scale of 1.3 the grid can't hold, so rows stack (X4):
// line 1 rank, name, "You", main number; line 2 the other numbers. The
// header hides.
//
// <TableHeader variant />          'points' | 'survivor' | 'teams'
// <TableRow
//   variant      'points' | 'survivor' | 'teams'
//   rank         backend rank (players) or position (teams)
//   shared       players only: prefix "=" (teams never show "=")
//   name         player name; or `team` for the teams variant
//   team         { name, short_name, logo }, shown with TeamLabel inline
//   you          brandSubtle fill, bodyStrong name, "You" pill
//   out          survivor: name secondary, heart-break in the lives cell
//   played won drawn lost goalDifference points lives
//   notPicked    teams: "Not picked yet" across P to Pts, not pressable
//   onPress      whole row pressable, shows the chevron
//   divider      bottom hairline inset 12 (ListGroup / TableGroup manage it)
//   accessibilityLabel / accessibilityHint
// />
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Icon from './Icon';
import Pill from './Pill';
import TeamLabel from './TeamLabel';
import { useTheme, makeStyles, fontScale, tabular } from '../theme';
import { formatSigned, formatTableRank, spokenRank, spokenSigned } from '../utils/format';

const NOT_PICKED = 'Not picked yet';

export function useTableStacked() {
  const { fontScale: scale } = useWindowDimensions();
  const { layout } = useTheme();
  return scale > layout.table.stackAbove;
}

// Shared cell props for numbers: shrink a little rather than clip between
// the default size and the stacking point.
const numberText = {
  numberOfLines: 1,
  adjustsFontSizeToFit: true,
  minimumFontScale: 0.8,
  maxFontSizeMultiplier: fontScale.compact,
};

export function TableHeader({ variant = 'points', style }) {
  const styles = useStyles();
  const stacked = useTableStacked();
  if (stacked) return null;
  const survivor = variant === 'survivor';

  const h = (text, w) => (
    <Text {...numberText} style={[styles.headerCell, styles[w]]}>
      {text}
    </Text>
  );

  return (
    <View style={[styles.header, style]} accessible={false} importantForAccessibility="no-hide-descendants">
      <Text maxFontSizeMultiplier={fontScale.compact} style={[styles.headerCell, styles.rank, styles.left]}>
        #
      </Text>
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={fontScale.compact}
        style={[styles.headerCell, styles.name, styles.left]}
      >
        {variant === 'teams' ? 'Team' : 'Player'}
      </Text>
      {h('P', 'stat')}
      {h('W', 'stat')}
      {h('D', 'stat')}
      {h('L', 'stat')}
      {survivor ? (
        <>
          {h('Pts', 'pts')}
          <View style={[styles.lives, styles.cellEnd]}>
            <Icon name="lives" size="xs" weight="fill" label="Lives" />
          </View>
        </>
      ) : (
        <>
          {h('GD', 'gd')}
          {h('Pts', 'pts')}
        </>
      )}
      <View style={styles.chevron} />
    </View>
  );
}

export default function TableRow({
  variant = 'points',
  rank,
  shared = false,
  name,
  team,
  you = false,
  out = false,
  played,
  won,
  drawn,
  lost,
  goalDifference,
  points,
  lives,
  notPicked = false,
  onPress,
  divider = true,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}) {
  const { colors } = useTheme();
  const styles = useStyles();
  const stacked = useTableStacked();
  const survivor = variant === 'survivor';
  const teams = variant === 'teams';
  const isShared = shared && !teams;
  const pressable = Boolean(onPress) && !notPicked;
  const displayName = teams ? team?.name : name;

  const rankText = formatTableRank(rank, isShared);
  const n = (v) => (v === undefined || v === null ? '' : String(v));

  // Composed label (table.md 5): "Joku, you, rank equal 1st, 37 points,
  // goal difference plus 21, played 17, won 11, drew 4, lost 2."
  const parts = [displayName];
  if (you) parts.push('you');
  parts.push(`rank ${spokenRank(rank, isShared)}`);
  if (notPicked) parts.push(NOT_PICKED.toLowerCase());
  else {
    if (survivor) parts.push(out ? 'out' : `${lives} ${lives === 1 ? 'life' : 'lives'} left`);
    parts.push(`${points} ${points === 1 ? 'point' : 'points'}`);
    if (!survivor) parts.push(`goal difference ${spokenSigned(goalDifference)}`);
    parts.push(`played ${played}`, `won ${won}`, `drew ${drawn}`, `lost ${lost}`);
  }
  const label = accessibilityLabel ?? parts.join(', ');

  const nameColor = out ? colors.textSecondary : colors.textPrimary;
  const nameNode = teams ? (
    <TeamLabel team={team} form="name" variant="inline" accessible={false} style={styles.shrink} />
  ) : (
    <Text
      numberOfLines={1}
      maxFontSizeMultiplier={fontScale.body}
      style={[you ? styles.nameStrong : styles.nameText, { color: nameColor }, styles.shrink]}
    >
      {name}
    </Text>
  );

  const livesCell = out ? (
    <Icon name="eliminated" size="xs" weight="fill" color="lossText" />
  ) : (
    <View style={styles.livesInner}>
      <Icon name="lives" size="xs" weight="fill" color="lives" />
      <Text {...numberText} style={styles.livesText}>
        {n(lives)}
      </Text>
    </View>
  );

  const cell = (text, w) => (
    <Text {...numberText} style={[styles.cell, styles[w]]}>
      {text}
    </Text>
  );

  let body;
  if (stacked) {
    const line2 = notPicked
      ? NOT_PICKED
      : [
          `P ${n(played)}`,
          `W ${n(won)}`,
          `D ${n(drawn)}`,
          `L ${n(lost)}`,
          survivor ? `Pts ${n(points)}` : `GD ${formatSigned(goalDifference)}`,
        ].join(' · ');
    body = (
      <View style={styles.stackedBody}>
        <View style={styles.stackedLine}>
          <Text maxFontSizeMultiplier={fontScale.body} style={[styles.cell, styles.left, styles.rankStacked]}>
            {rankText}
          </Text>
          <View style={[styles.name, styles.nameWrap]}>
            {nameNode}
            {you && <Pill tone="brand" label="You" style={styles.centerSelf} />}
          </View>
          {!notPicked && (survivor ? livesCell : (
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.ptsText}>
              {n(points)}
            </Text>
          ))}
        </View>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.stackedLine2}>
          {line2}
        </Text>
      </View>
    );
  } else {
    body = (
      <>
        <Text {...numberText} style={[styles.cell, styles.rank, styles.left]}>
          {rankText}
        </Text>
        <View style={[styles.name, styles.nameWrap]}>
          {nameNode}
          {you && <Pill tone="brand" label="You" style={styles.centerSelf} />}
        </View>
        {notPicked ? (
          <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.compact} style={[styles.notPicked, styles.span]}>
            {NOT_PICKED}
          </Text>
        ) : (
          <>
            {cell(n(played), 'stat')}
            {cell(n(won), 'stat')}
            {cell(n(drawn), 'stat')}
            {cell(n(lost), 'stat')}
            {survivor ? (
              <>
                {cell(n(points), 'pts')}
                <View style={[styles.lives, styles.cellEnd]}>{livesCell}</View>
              </>
            ) : (
              <>
                {cell(formatSigned(goalDifference), 'gd')}
                <Text {...numberText} style={[styles.ptsText, styles.pts]}>
                  {n(points)}
                </Text>
              </>
            )}
          </>
        )}
      </>
    );
  }

  return (
    <Pressable
      onPress={pressable ? onPress : undefined}
      disabled={!pressable}
      accessible
      accessibilityRole={pressable ? 'button' : undefined}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      testID={testID}
      style={[styles.row, you && { backgroundColor: colors.brandSubtle }, style]}
    >
      {({ pressed }) => (
        <>
          {pressed && pressable && <View pointerEvents="none" style={styles.pressed} />}
          {body}
          <View style={styles.chevron}>
            {pressable && <Icon name="forward" size="xs" color="textTertiary" />}
          </View>
          {divider && <View pointerEvents="none" style={styles.divider} />}
        </>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors, space, layout, type }) => {
  const t = layout.table;
  const spanWidth = 4 * t.stat + t.gd + t.pts + 5 * t.gap;
  return {
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.gap,
      minHeight: t.headerHeight,
      paddingHorizontal: t.rowPadding,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    headerCell: { ...type.caption, ...tabular, color: colors.textSecondary, textAlign: 'right' },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.gap,
      minHeight: layout.rowMinHeight,
      paddingHorizontal: t.rowPadding,
      paddingVertical: layout.rowPaddingVertical,
    },
    pressed: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.pressed },
    divider: {
      position: 'absolute',
      left: t.rowPadding,
      right: 0,
      bottom: 0,
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },
    rank: { width: t.rank },
    name: { flex: 1, minWidth: 0 },
    stat: { width: t.stat },
    gd: { width: t.gd },
    pts: { width: t.pts },
    lives: { width: t.lives },
    chevron: { width: t.chevron, alignItems: 'flex-end' },
    span: { width: spanWidth },
    left: { textAlign: 'left' },
    cellEnd: { alignItems: 'flex-end' },
    cell: { ...type.subhead, ...tabular, color: colors.textSecondary, textAlign: 'right' },
    nameWrap: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minWidth: 0 },
    shrink: { flexShrink: 1, minWidth: 0 },
    centerSelf: { alignSelf: 'center' },
    nameText: type.body,
    nameStrong: type.bodyStrong,
    ptsText: { ...type.bodyStrong, ...tabular, color: colors.textPrimary, textAlign: 'right' },
    livesInner: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
    livesText: { ...type.subheadStrong, ...tabular, color: colors.livesText },
    notPicked: { ...type.footnote, color: colors.textTertiary, textAlign: 'right' },
    stackedBody: { flex: 1, minWidth: 0, gap: space.xxs },
    stackedLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    rankStacked: { minWidth: t.rank },
    stackedLine2: { ...type.subhead, ...tabular, color: colors.textSecondary },
  };
});
