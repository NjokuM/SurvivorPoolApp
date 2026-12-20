// Player picks (internal-docs/design/specs/screens/table.md section 3).
// Opened from a row in the pool's Players table. Everything is passed in
// from that row, so this screen shows the same snapshot as the table it came
// from and makes no API calls (hence no loading or error state).
import { LeagueThemeProvider } from '../theme';
import usePoolLeague from '../hooks/usePoolLeague';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import ListGroup from '../components/ListGroup';
import ListRow from '../components/ListRow';
import ResultBadge from '../components/ResultBadge';
import ScreenHeader from '../components/ScreenHeader';
import StatBlock, { LivesHearts } from '../components/StatBlock';
import { TeamCrest } from '../components/TeamLabel';
import { useTheme, makeStyles, fontScale, tabular } from '../theme';
import { picksLeftByTeam, playerWeeks } from '../utils/pool';
import { formatDayTime, formatRank, formatScore, formatSigned, plural, spokenSigned } from '../utils/format';

const RESULT_KIND = { WIN: 'win', DRAW: 'draw', LOSS: 'loss', NP: 'missed' };
const SPOKEN = { noPick: 'no pick made', win: 'won', draw: 'drew', loss: 'lost', missed: 'missed pick', live: 'playing now', waiting: 'not played yet' };

const kindOf = (pick) =>
  pick.noRecord
    ? 'noPick'
    : RESULT_KIND[pick.result] ?? (pick.missed ? 'missed' : pick.state === 'live' ? 'live' : 'waiting');

function PlayerPicks({ route, navigation }) {
  const {
    username,
    isCurrentUser,
    poolName,
    hasLives = false,
    totalLives = 3,
    totalPoints = 0,
    goalDifference = 0,
    goalsScored = null,
    livesLeft = null,
    eliminatedGameweek = null,
    rank = null,
    sharedRank = false,
    record,
    gameweeks = [],
    closedGameweeks = [],
    picks = [],
    teams = [],
    maxPicksPerTeam = 2,
    doubleWeeksLeft = null,
    currentGameweek = null,
  } = route.params;
  const styles = useStyles();
  const { layout } = useTheme();
  const { fontScale: scale } = useWindowDimensions();
  const stacked = scale > layout.table.stackAbove;
  // Both sections collapse, as the season makes them long (Michael,
  // 2026-12-16). Open by default.
  const [picksLeftOpen, setPicksLeftOpen] = useState(true);
  const [picksOpen, setPicksOpen] = useState(true);

  const out = hasLives && livesLeft === 0;
  const counts = record ?? {
    won: picks.filter((p) => p.result === 'WIN').length,
    drawn: picks.filter((p) => p.result === 'DRAW').length,
    lost: picks.filter((p) => p.result === 'LOSS' || p.result === 'NP').length,
  };

  // Newest first, one row per gameweek with a pick or a missed week. A
  // finished gameweek with no pick at all shows as missed too, e.g. the
  // weeks before a player joined (Michael, 2026-12-16). A survivor player's
  // rows stop at the week they went out.
  const weeks = playerWeeks({ gameweeks, closedGameweeks, picks, lastGameweek: out ? eliminatedGameweek : null });

  const livesLabel = out
    ? eliminatedGameweek
      ? `Out in Gameweek ${eliminatedGameweek}`
      : 'Out'
    : `${plural(livesLeft ?? 0, 'life', 'lives')} left`;

  const summary = [
    `${counts.won} won, ${counts.drawn} drew, ${counts.lost} lost`,
    goalsScored !== null && goalsScored !== undefined ? `${plural(goalsScored, 'goal', 'goals')} scored` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <View style={styles.screen}>
      <ScreenHeader title={username} subtitle={poolName} onBack={() => navigation.goBack()} />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <View style={styles.inner}>
          {/* 1. Stats */}
          <View style={styles.stats}>
            <StatBlock.Row>
              {hasLives ? (
                <StatBlock
                  value={<LivesHearts left={livesLeft ?? 0} total={totalLives} />}
                  valueLabel={livesLabel}
                  label={livesLabel}
                />
              ) : (
                <StatBlock value={totalPoints} label="Points" />
              )}
              <StatBlock
                value={formatRank(rank, sharedRank)}
                valueLabel={sharedRank ? `equal ${formatRank(rank)}` : undefined}
                label="Rank"
              />
              <StatBlock value={formatSigned(goalDifference)} valueLabel={spokenSigned(goalDifference)} label="Goal difference" />
            </StatBlock.Row>
            <View style={styles.statsDivider} />
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.summary}>
              {summary}
            </Text>
          </View>

          {/* 2. Picks left per team (the old pick grid, Michael 2026-12-16) */}
          {teams.length ? (
            <PicksLeftGrid
              teams={teams}
              picks={picks}
              limit={maxPicksPerTeam}
              doubleWeeksLeft={doubleWeeksLeft}
              currentGameweek={currentGameweek}
              collapsed={!picksLeftOpen}
              onToggle={() => setPicksLeftOpen((v) => !v)}
            />
          ) : null}

          {/* 3. Picks */}
          <ListGroup
            header="Picks"
            style={styles.picks}
            collapsed={!picksOpen}
            onToggle={() => setPicksOpen((v) => !v)}
            summary={weeks.length ? plural(weeks.length, 'gameweek', 'gameweeks') : undefined}
          >
            {weeks.length ? (
              <View style={styles.columns} divider={false} accessible={false} importantForAccessibility="no-hide-descendants">
                <Text maxFontSizeMultiplier={fontScale.compact} style={[styles.columnText, styles.gwColumn]}>
                  GW
                </Text>
                <View style={styles.flex} />
              </View>
            ) : null}
            {weeks.length ? (
              weeks.map((w) => (
                <WeekRow key={w.gw} gameweek={w.gw} picks={w.picks} hasLives={hasLives} stacked={stacked} />
              ))
            ) : (
              <EmptyState
                variant="inline"
                icon="tabPick"
                duotoneColor="brand"
                title="No picks yet"
                body={
                  isCurrentUser
                    ? 'Your picks appear here after each gameweek starts.'
                    : `${username}’s picks appear here after each gameweek starts.`
                }
              />
            )}
          </ListGroup>
        </View>
      </ScrollView>
    </View>
  );
}

function WeekRow({ gameweek, picks, hasLives, stacked, divider = true }) {
  const styles = useStyles();
  const double = picks.filter((p) => !p.missed).length > 1;
  const label = [`Gameweek ${gameweek}`, double ? 'double week' : null, ...picks.map((p) => spokenPick(p, hasLives))]
    .filter(Boolean)
    .join(', ');

  return (
    <View style={styles.row} accessible accessibilityLabel={label}>
      <View style={styles.gwColumn}>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.gwText}>
          {gameweek}
        </Text>
        {double ? <Icon name="doubleWeek" size="xs" weight="fill" color="double" /> : null}
      </View>
      <View style={styles.blocks}>
        {picks.map((pick) => (
          <PickBlock key={pick.id} pick={pick} hasLives={hasLives} stacked={stacked} />
        ))}
      </View>
      {divider ? <View pointerEvents="none" style={styles.divider} /> : null}
    </View>
  );
}

function PickBlock({ pick, hasLives, stacked }) {
  const styles = useStyles();
  const { layout } = useTheme();
  const kind = kindOf(pick);
  const scored = kind === 'win' || kind === 'draw' || kind === 'loss' || kind === 'missed';
  const venue = pick.isHome === null || pick.isHome === undefined ? '' : pick.isHome ? 'H' : 'A';
  const vs = pick.opponentName ? `vs ${pick.opponentName}${venue ? ` (${venue})` : ''}` : '';
  const score = pick.teamGoals !== null && pick.teamGoals !== undefined ? formatScore(pick.teamGoals, pick.opponentGoals) : null;

  let line1 = pick.teamName;
  let line2;
  let live = false;
  if (pick.missed) {
    line1 = 'Missed pick';
    // noRecord: no pick was ever saved (e.g. before joining), so nothing
    // was scored for it.
    line2 = pick.noRecord ? 'No pick made' : hasLives ? 'Lost a life' : 'Counts as a loss';
  } else if (scored) {
    line2 = [score, vs].filter(Boolean).join(' ');
  } else if (pick.state === 'postponed') {
    line2 = `${vs} · Postponed`;
  } else if (kind === 'live') {
    line2 = `${[score, vs].filter(Boolean).join(' ')} · `;
    live = true;
  } else if (pick.state === 'finished') {
    line2 = [score, vs].filter(Boolean).join(' ');
  } else {
    line2 = pick.kickoffTime ? `${vs} · ${formatDayTime(pick.kickoffTime)}` : vs;
  }


  return (
    <View style={styles.block}>
      <View style={styles.crest}>
        {pick.missed ? (
          <Icon name="missed" size="md" color={pick.noRecord ? "textTertiary" : "lossText"} />
        ) : (
          <TeamCrest uri={pick.teamLogo} size={layout.crest.inline} />
        )}
      </View>
      <View style={styles.text}>
        <Text numberOfLines={stacked ? 2 : 1} maxFontSizeMultiplier={fontScale.body} style={styles.line1}>
          {line1}
        </Text>
        {line2 ? (
          <Text numberOfLines={2} maxFontSizeMultiplier={fontScale.body} style={styles.line2}>
            {line2}
            {live ? <Text style={styles.live}>Live</Text> : null}
          </Text>
        ) : null}
      </View>
      {/* No points column (Michael, 2026-12-16): the bigger W / D / L badge says it. */}
      <ResultBadge result={kind} size="lg" accessible={false} />
    </View>
  );
}

// How many more times this player can pick each team.
// Points pools with double weeks also show how many the player has left
// (Michael, 2026-12-19). Picks saved for later gameweeks don't count yet.
function PicksLeftGrid({ teams, picks, limit, doubleWeeksLeft, currentGameweek, collapsed, onToggle }) {
  const styles = useStyles();
  const { layout } = useTheme();
  const leftFor = picksLeftByTeam({ teams, picks, limit, currentGameweek });
  const sorted = [...teams].sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
  return (
    <ListGroup
      header="Picks left"
      style={styles.picksLeft}
      collapsed={collapsed}
      onToggle={onToggle}
      summary={plural(sorted.filter((t) => leftFor[t.id] > 0).length, 'team', 'teams') + ' available'}
    >
      {doubleWeeksLeft !== null && doubleWeeksLeft !== undefined ? (
        <ListRow
          icon="doubleWeek"
          iconColor="double"
          iconWeight="fill"
          title="Double weeks"
          value={doubleWeeksLeft === 0 ? 'None left' : `${doubleWeeksLeft} left`}
        />
      ) : null}
      <View style={styles.grid} divider={false}>
        {sorted.map((team) => {
          const left = leftFor[team.id];
          const none = left === 0;
          return (
            <View
              key={team.id}
              style={styles.tile}
              accessible
              accessibilityLabel={`${team.name}, ${none ? 'none left' : `${plural(left, 'pick', 'picks')} left`}`}
            >
              <TeamCrest uri={team.logo} size={layout.crest.stacked} disabled={none} />
              <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.compact} style={[styles.tileName, none && styles.tileMuted]}>
                {team.short_name || team.name}
              </Text>
              <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.compact} style={[styles.tileCount, none && styles.tileMuted]}>
                {none ? 'None left' : `${left}/${limit} left`}
              </Text>
            </View>
          );
        })}
      </View>
    </ListGroup>
  );
}

// "Manchester United, won 3 1, at home to Coventry, 3 points"
function spokenPick(pick, hasLives) {
  const kind = kindOf(pick);
  if (pick.missed) {
    if (pick.noRecord) return 'missed pick, no pick made';
    return hasLives ? 'missed pick, lost a life' : 'missed pick, counts as a loss';
  }
  const parts = [pick.teamName, SPOKEN[kind]];
  if (pick.teamGoals !== null && pick.teamGoals !== undefined) parts[1] += ` ${pick.teamGoals} ${pick.opponentGoals}`;
  if (pick.opponentName) parts.push(`${pick.isHome ? 'at home to' : 'away at'} ${pick.opponentName}`);
  if (kind === 'win' || kind === 'draw' || kind === 'loss') {
    if (hasLives) {
      if (kind === 'loss') parts.push('lost a life');
    } else {
      parts.push(plural(pick.points ?? 0, 'point', 'points'));
    }
  }
  return parts.join(', ');
}

const useStyles = makeStyles(({ colors, space, radius, layout, type, elevation }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  content: { paddingTop: space.lg, paddingHorizontal: layout.gutter, paddingBottom: space.xxxl },
  inner: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  flex: { flex: 1 },

  stats: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    ...elevation.flat,
  },
  statsDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: space.md },
  summary: { ...type.subhead, ...tabular, color: colors.textSecondary },
  picks: { marginTop: space.xxl },

  // Column header row (32 tall)
  columns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: layout.pool.gwColumn,
    paddingHorizontal: space.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  columnText: { ...type.caption, color: colors.textSecondary },

  // Gameweek row
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
    minHeight: layout.rowMinHeightWithSubtitle,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
  },
  divider: {
    position: 'absolute',
    left: space.lg,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  gwColumn: { width: layout.pool.gwColumn, gap: space.xxs },
  gwText: { ...type.subheadStrong, ...tabular, color: colors.textSecondary },
  blocks: { flex: 1, minWidth: 0, gap: space.sm },
  block: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  crest: { width: layout.crest.inline, alignItems: 'center' },
  text: { flex: 1, minWidth: 0, marginLeft: space.xs },
  line1: { ...type.body, color: colors.textPrimary },
  line2: { ...type.subhead, color: colors.textSecondary },
  live: { color: colors.accentText },

  // Picks left grid: 4 columns of crest, short name, count.
  grid: { flexDirection: 'row', flexWrap: 'wrap', padding: space.sm },
  tile: { width: '25%', alignItems: 'center', gap: space.xxs, paddingVertical: space.md, paddingHorizontal: space.xxs },
  tileName: { ...type.footnoteStrong, color: colors.textPrimary, textAlign: 'center' },
  tileCount: { ...type.caption, ...tabular, color: colors.textSecondary, textAlign: 'center' },
  tileMuted: { color: colors.textDisabled },
  picksLeft: { marginTop: space.xxl },
}));

// Same league colours as the pool it was opened from.
export default function PlayerPicksScreen(props) {
  const league = usePoolLeague(props.route.params?.competitionId ?? null);
  return (
    <LeagueThemeProvider league={league}>
      <PlayerPicks {...props} />
    </LeagueThemeProvider>
  );
}
