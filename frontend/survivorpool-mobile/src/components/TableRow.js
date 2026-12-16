// Table grid (table.md 2.3 to 2.5, plus Michael's reviews in sections 10
// and 11): the header and every row share one fixed column grid, so each
// number sits under its heading. Spacing follows the original
// pre-redesign table (layout.table).
//
//   points / teams: rank 36 | name flex (padding 6) | P W D L 26 each | GD 36 | Pts 36 | chevron 16
//   survivor:       rank 36 | name flex (padding 6) | P W D L 26 each | Pts 36 | lives 28 | chevron 16
//   no column gap, row padding 14 x 8, header padding 10 x 8.
//   Numbers right-aligned, tabular, always full size (no auto-shrink).
//
// Above a font scale of 1.3 the grid can't hold, so rows stack (X4):
// line 1 rank, name, the you icon, main number; line 2 the other numbers. The
// header hides.
//
// <TableHeader variant />          'points' | 'survivor' | 'teams'
// <TableRow
//   variant      'points' | 'survivor' | 'teams'
//   rank         backend rank (players) or position (teams)
//   shared       players only: prefix "=" (teams never show "=")
//   name         player name; or `team` for the teams variant
//   team         { name, short_name, logo }, shown as a 22pt crest + name
//   you          brandSubtle fill, bodyStrong name (no marker)
//   live         a pick / the team is being played right now: a pulsing
//                green dot after the name (Michael, 2026-12-16)
//   out          survivor: name secondary, heart-break in the lives cell
//   played won drawn lost goalDifference points lives
//   notPicked    teams: "Not picked yet" across P to Pts, not pressable
//   onPress      whole row pressable, shows the chevron
//   movementSlot reserve the movement column (pass to every row and the
//                header while any row has moved) so names stay aligned
//   movement     places moved since the end of last gameweek (+ up,
//                - down), only passed while the gameweek is being played;
//                a small green up / red down caret before the name
//   divider      bottom hairline inset 12 (ListGroup / TableGroup manage it)
//   accessibilityLabel / accessibilityHint
// />
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Icon from './Icon';
import LiveDot from './LiveDot';
import { TeamCrest } from './TeamLabel';
import { useTheme, makeStyles, fontScale, tabular } from '../theme';
import { formatSigned, formatTableRank, spokenRank, spokenSigned } from '../utils/format';

const NOT_PICKED = 'Not picked yet';

export function useTableStacked() {
  const { fontScale: scale } = useWindowDimensions();
  const { layout } = useTheme();
  return scale > layout.table.stackAbove;
}

// Shared cell props for numbers. Never auto-shrink (Michael's phone review,
// table.md 11): iOS shrank whole rows whose width was marginally tight. The
// columns are wide enough instead, and above fontScale.compact rows stack.
const numberText = {
  numberOfLines: 1,
  maxFontSizeMultiplier: fontScale.compact,
};

export function TableHeader({ variant = 'points', movementSlot = false, style }) {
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
      {movementSlot ? <View style={styles.movementSlot} /> : null}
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
  movement = 0,
  movementSlot = false,
  live = false,
  onPress,
  divider = true,
  accessibilityLabel,
  accessibilityHint,
  style,
  testID,
}) {
  const { colors, layout } = useTheme();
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
  if (live) parts.push('playing now');
  parts.push(`rank ${spokenRank(rank, isShared)}`);
  if (movement) parts.push(`${movement > 0 ? 'up' : 'down'} ${Math.abs(movement)} ${Math.abs(movement) === 1 ? 'place' : 'places'} this gameweek`);
  if (notPicked) parts.push(NOT_PICKED.toLowerCase());
  else {
    if (survivor) parts.push(out ? 'out' : `${lives} ${lives === 1 ? 'life' : 'lives'} left`);
    parts.push(`${points} ${points === 1 ? 'point' : 'points'}`);
    if (!survivor) parts.push(`goal difference ${spokenSigned(goalDifference)}`);
    parts.push(`played ${played}`, `won ${won}`, `drew ${drawn}`, `lost ${lost}`);
  }
  const label = accessibilityLabel ?? parts.join(', ');

  const nameColor = out ? colors.textSecondary : colors.textPrimary;
  const nameText = (
    <Text
      numberOfLines={1}
      maxFontSizeMultiplier={fontScale.body}
      style={[you ? styles.nameStrong : styles.nameText, { color: nameColor }, styles.shrink]}
    >
      {displayName}
    </Text>
  );
  // Weekly movement: a green up / red down caret and how many places,
  // before the name.
  const caret = movement ? (
    <View style={styles.movement}>
      <Icon name={movement > 0 ? 'rankUp' : 'rankDown'} size="xs" weight="fill" />
      <Text {...numberText} style={[styles.movementText, { color: movement > 0 ? colors.winText : colors.lossText }]}>
        {Math.abs(movement)}
      </Text>
    </View>
  ) : null;
  // Teams: the live dot sits on the crest's corner, so the name keeps its room.
  const nameNode = teams ? (
    <View style={[styles.teamName, styles.shrink]}>
      <View>
        <TeamCrest uri={team?.logo} size={layout.table.logo} />
        {live ? <LiveDot style={styles.crestDot} /> : null}
      </View>
      {nameText}
    </View>
  ) : (
    nameText
  );
  // The movement caret sits in its own fixed-width column between the rank
  // and the name, so names stay lined up whether or not a row moved.
  const movementCell = movementSlot ? <View style={styles.movementSlot}>{caret}</View> : caret;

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
          {movementCell}
          <View style={[styles.name, styles.nameWrap]}>
            {nameNode}
            {live && !teams && <LiveDot style={styles.centerSelf} />}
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
        <Text {...numberText} style={[styles.rankText, styles.rank]}>
          {rankText}
        </Text>
        {movementCell}
        <View style={[styles.name, styles.nameWrap]}>
          {nameNode}
          {live && !teams && <LiveDot style={styles.centerSelf} />}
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
      paddingHorizontal: t.rowPadding,
      paddingVertical: t.headerPaddingVertical,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    headerCell: { ...type.tableHeader, color: colors.textSecondary, textAlign: 'right' },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: t.gap,
      paddingHorizontal: t.rowPadding,
      paddingVertical: t.rowPaddingVertical,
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
    name: { flex: 1, minWidth: 0, paddingHorizontal: t.namePadding },
    stat: { width: t.stat },
    gd: { width: t.gd },
    pts: { width: t.pts },
    lives: { width: t.lives },
    chevron: { width: t.chevron, alignItems: 'flex-end' },
    span: { width: spanWidth },
    left: { textAlign: 'left' },
    cellEnd: { alignItems: 'flex-end' },
    cell: { ...type.tableCell, color: colors.textSecondary, textAlign: 'right' },
    rankText: { ...type.tableRank, color: colors.textPrimary, textAlign: 'left' },
    nameWrap: { flexDirection: 'row', alignItems: 'center', gap: space.sm, minWidth: 0 },
    teamName: { flexDirection: 'row', alignItems: 'center', gap: t.namePadding },
    shrink: { flexShrink: 1, minWidth: 0 },
    centerSelf: { alignSelf: 'center' },
    nameText: type.tableName,
    nameStrong: type.tableNameStrong,
    ptsText: { ...type.tablePoints, color: colors.textPrimary, textAlign: 'right' },
    livesInner: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
    livesText: { ...type.tableCell, color: colors.livesText },
    notPicked: { ...type.footnote, color: colors.textTertiary, textAlign: 'right' },
    stackedBody: { flex: 1, minWidth: 0, gap: space.xxs },
    stackedLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    rankStacked: { minWidth: t.rank },
    movement: { flexDirection: 'row', alignItems: 'center' },
    movementSlot: { width: t.movement, flexDirection: 'row', alignItems: 'center' },
    crestDot: { position: 'absolute', right: -3, top: -3 },
    movementText: { ...type.captionStrong, ...tabular },
    stackedLine2: { ...type.subhead, ...tabular, color: colors.textSecondary },
  };
});
