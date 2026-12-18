// Team picks: who in the pool has picked one team, opened from a row in the
// Teams table. Rebuilt to match Player picks (Michael, 2026-12-17): a stats
// card, then each player as a row that expands to their picks of this team,
// with W / D / L badges and the double-week icon instead of typed symbols.
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import apiService from '../api/apiService';
import { describeError } from '../api/errors';
import Avatar from '../components/Avatar';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import ListGroup from '../components/ListGroup';
import ListRow from '../components/ListRow';
import ResultBadge from '../components/ResultBadge';
import ScreenHeader from '../components/ScreenHeader';
import Skeleton from '../components/Skeleton';
import StatBlock from '../components/StatBlock';
import usePoolLeague from '../hooks/usePoolLeague';
import { LeagueThemeProvider, useTheme, makeStyles, fontScale, tabular } from '../theme';
import { formatScore, formatSigned, plural, spokenSigned } from '../utils/format';

const RESULT_KIND = { WIN: 'win', DRAW: 'draw', LOSS: 'loss' };
const SPOKEN = { win: 'won', draw: 'drew', loss: 'lost', waiting: 'not played yet' };

function TeamPicks({ route, navigation }) {
  const { poolId, userId, teamId, teamName } = route.params;
  const styles = useStyles();
  const { colors } = useTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [picks, setPicks] = useState([]);
  const [expanded, setExpanded] = useState(new Set());

  const toggle = (id) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const loadData = useCallback(async () => {
    try {
      const data = await apiService.getTeamPicks(poolId, teamId);
      setPicks(data.picks || []);
      setLoadError(null);
    } catch (error) {
      setLoadError(describeError(error));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [poolId, teamId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const scored = picks.filter((p) => p.result);
  const totalPoints = scored.reduce((sum, p) => sum + p.points, 0);
  const goalDifference = scored.reduce((sum, p) => sum + ((p.team_goals ?? 0) - (p.opponent_goals ?? 0)), 0);
  const count = (result) => scored.filter((p) => p.result === result).length;

  // One entry per player who picked this team, most points first. Picks
  // arrive newest first, so each player's list stays that way.
  const players = Object.values(
    picks.reduce((acc, pick) => {
      const entry =
        acc[pick.user_id] || (acc[pick.user_id] = { userId: pick.user_id, username: pick.username, picks: [], points: 0 });
      entry.picks.push(pick);
      if (pick.result) entry.points += pick.points;
      return acc;
    }, {})
  ).sort((a, b) => b.points - a.points || b.picks.length - a.picks.length || a.username.localeCompare(b.username));

  let body;
  if (loading) {
    body = (
      <Skeleton.Group>
        <ListGroup>
          <Skeleton.Row titleWidth={120} subtitleWidth={60} />
          <Skeleton.Row titleWidth={100} subtitleWidth={60} divider={false} />
        </ListGroup>
      </Skeleton.Group>
    );
  } else if (loadError) {
    body = (
      <EmptyState
        variant={loadError.kind === 'offline' ? 'offline' : 'error'}
        title="Couldn’t load the picks"
        body={loadError.message}
        onRetry={() => {
          setLoading(true);
          loadData();
        }}
      />
    );
  } else {
    body = (
      <>
        <View style={styles.stats}>
          <StatBlock.Row>
            <StatBlock value={totalPoints} label="Points" />
            <StatBlock value={picks.length} label="Picks" />
            <StatBlock value={formatSigned(goalDifference)} valueLabel={spokenSigned(goalDifference)} label="Goal difference" />
          </StatBlock.Row>
          <View style={styles.statsDivider} />
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.summary}>
            {count('WIN')} won, {count('DRAW')} drew, {count('LOSS')} lost
          </Text>
        </View>

        {players.length === 0 ? (
          <ListGroup style={styles.group}>
            <EmptyState variant="inline" icon="players" title={`Nobody has picked ${teamName} yet`} />
          </ListGroup>
        ) : (
          <ListGroup header="Players" style={styles.group}>
            {players.map((player, index) => {
              const open = expanded.has(player.userId);
              const last = index === players.length - 1;
              return (
                <View key={player.userId}>
                  <ListRow
                    leading={<Avatar name={player.username} size="sm" />}
                    title={player.username}
                    titleLines={1}
                    subtitle={plural(player.picks.length, 'pick', 'picks')}
                    value={plural(player.points, 'point', 'points')}
                    you={player.userId === userId}
                    trailing={<Icon name="expand" size="sm" style={open ? styles.caretOpen : null} />}
                    onPress={() => toggle(player.userId)}
                    divider={!last || open}
                  />
                  {open
                    ? player.picks.map((pick, i) => (
                        <PickRow key={pick.pick_id} pick={pick} divider={!last || i < player.picks.length - 1} />
                      ))
                    : null}
                </View>
              );
            })}
          </ListGroup>
        )}
      </>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader title={teamName} onBack={() => navigation.goBack()} />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              loadData();
            }}
            tintColor={colors.textSecondary}
          />
        }
      >
        {body}
      </ScrollView>
    </View>
  );
}

function PickRow({ pick, divider }) {
  const styles = useStyles();
  const kind = RESULT_KIND[pick.result] ?? 'waiting';
  const venue = pick.is_home ? 'H' : 'A';
  const vs = `vs ${pick.opponent_name || ''} (${venue})`;
  const hasScore = pick.team_goals !== null && pick.team_goals !== undefined;
  const line = hasScore ? `${formatScore(pick.team_goals, pick.opponent_goals)} ${vs}` : vs;
  const label = [
    `Gameweek ${pick.gameweek}`,
    pick.is_double ? 'double week' : null,
    hasScore ? `${pick.team_goals} ${pick.opponent_goals} ${vs.replace('(H)', 'at home').replace('(A)', 'away')}` : vs,
    SPOKEN[kind],
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <View style={styles.pickRow} accessible accessibilityLabel={label}>
      <View style={styles.gwColumn}>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.gwText}>
          GW {pick.gameweek}
        </Text>
      </View>
      {pick.is_double ? <Icon name="doubleWeek" size="xs" weight="fill" color="double" /> : null}
      <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.body} style={styles.pickText}>
        {line}
      </Text>
      <ResultBadge result={kind} size="md" accessible={false} />
      {divider ? <View pointerEvents="none" style={styles.divider} /> : null}
    </View>
  );
}

// Same league colours as the pool it was opened from.
export default function TeamPicksScreen(props) {
  const league = usePoolLeague(props.route.params?.competitionId ?? null);
  return (
    <LeagueThemeProvider league={league}>
      <TeamPicks {...props} />
    </LeagueThemeProvider>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type, elevation }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, paddingTop: space.lg, paddingHorizontal: layout.gutter, paddingBottom: space.xxxl },
  stats: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, ...elevation.flat },
  statsDivider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginVertical: space.md },
  summary: { ...type.subhead, ...tabular, color: colors.textSecondary },
  group: { marginTop: space.xxl },
  caretOpen: { transform: [{ rotate: '180deg' }] },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: layout.rowMinHeight,
    paddingVertical: space.sm,
    paddingLeft: space.lg + layout.leadingSlot + space.md,
    paddingRight: space.lg,
    backgroundColor: colors.fillMuted, // not a hole in dark mode
  },
  gwColumn: { minWidth: layout.pool.gwColumn },
  gwText: { ...type.footnoteStrong, ...tabular, color: colors.textSecondary },
  pickText: { ...type.subhead, ...tabular, color: colors.textPrimary, flex: 1, minWidth: 0 },
  divider: {
    position: 'absolute',
    left: space.lg,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
}));
