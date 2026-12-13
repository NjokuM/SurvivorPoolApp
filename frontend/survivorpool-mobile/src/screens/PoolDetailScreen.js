// Pool screen: header, PoolTabBar and the four tabs (Summary, Pick, Table,
// Info). Specs: internal-docs/design/specs/screens/pool-summary.md,
// make-pick.md and table.md. The tabs live in ./pool/; this file owns the
// data (one load for the whole screen, as before), the pick and double-week
// actions, and the sticky confirm bar.
//
// API calls are unchanged: getHomeScreenData + getTeamLeaderboard on load,
// createPick / updatePick to save, activate/deactivateDoubleWeek,
// setDoubleWeekAllowance, leavePool and deletePool.
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import apiService from '../api/apiService';
import { describeError } from '../api/errors';
import { FEATURES } from '../config/features';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import ListGroup from '../components/ListGroup';
import PoolTabBar, { POOL_TABS } from '../components/PoolTabBar';
import ScreenHeader from '../components/ScreenHeader';
import SegmentedControl from '../components/SegmentedControl';
import Skeleton from '../components/Skeleton';
import { PickListSkeleton, SummarySkeleton, TableSkeleton } from '../components/LoadingSkeletons';
import { toast } from '../components/feedback/toast';
import { useConfirmSheet } from '../components/feedback/ConfirmSheetProvider';
import useReduceMotion from '../hooks/useReduceMotion';
import { useTheme, makeStyles } from '../theme';
import { firstKickoff, fixtureState, isOut, pickScore } from '../utils/pool';
import SummaryTab from './pool/SummaryTab';
import PickTab from './pool/PickTab';
import TableTab from './pool/TableTab';
import InfoTab from './pool/InfoTab';
import HistoryTab from './pool/HistoryTab';

const DAY_MS = 24 * 60 * 60 * 1000;
const TABS = FEATURES.historyTab
  ? [...POOL_TABS.slice(0, 3), { key: 'history', label: 'History', icon: 'pending' }, POOL_TABS[3]]
  : POOL_TABS;

export default function PoolDetailScreen({ route, navigation }) {
  const { poolId, userId, poolName } = route.params;
  const { colors, isDark, layout, motion, space } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const confirm = useConfirmSheet();
  const scrollRef = useRef(null);
  const hasData = useRef(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [loadError, setLoadError] = useState(null); // describeError kind on a failed first load
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'pick' | 'table' | 'info' (| 'history')

  // Data state
  const [pool, setPool] = useState(null);
  const [userStats, setUserStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [teamLeaderboard, setTeamLeaderboard] = useState([]);
  const [teamBoardFailed, setTeamBoardFailed] = useState(false);
  const [teams, setTeams] = useState([]);
  const [fixtures, setFixtures] = useState([]);
  const [userPicks, setUserPicks] = useState([]);
  const [allPoolPicks, setAllPoolPicks] = useState([]);
  const [currentGameweek, setCurrentGameweek] = useState(1);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [saving, setSaving] = useState(false);
  const [historyWeek, setHistoryWeek] = useState(null); // Summary picks list gameweek
  const [standingsView, setStandingsView] = useState('players'); // 'players' or 'teams'
  const [pickGameweek, setPickGameweek] = useState(null); // Gameweek for making picks
  const [doubleWeeks, setDoubleWeeks] = useState({ allowance: 0, used: 0, remaining: 0, active_gameweeks: [] });
  // In a double week with both picks made, which of the two a new selection replaces
  const [editPickId, setEditPickId] = useState(null);
  const [adminDoubleWeeks, setAdminDoubleWeeks] = useState(null);
  const [barHeight, setBarHeight] = useState(0);

  const loadData = useCallback(async () => {
    try {
      const [data, teamBoard] = await Promise.all([
        apiService.getHomeScreenData(userId, poolId),
        // The Teams table is secondary - don't let it block the rest of the screen.
        apiService.getTeamLeaderboard(poolId).catch((error) => {
          console.error('Error loading team leaderboard:', error);
          return null;
        }),
      ]);
      setTeamLeaderboard(teamBoard ?? []);
      setTeamBoardFailed(teamBoard === null);
      setPool(data.pool);
      setUserStats(data.userStats);
      setLeaderboard(data.leaderboard);
      setTeams(data.teams);
      setFixtures(data.fixtures);
      setUserPicks(data.userPicks);
      setAllPoolPicks(data.allPoolPicks || []);
      setCurrentGameweek(data.currentGameweek);
      if (data.doubleWeeks) setDoubleWeeks(data.doubleWeeks);
      setAdminDoubleWeeks(data.pool?.double_weeks ?? 0);
      setHistoryWeek((week) => week ?? data.currentGameweek);
      setPickGameweek((week) => week ?? data.currentGameweek); // Default to current gameweek
      hasData.current = true;
      setLoadError(null);
    } catch (error) {
      console.error('Error loading pool data:', error);
      if (hasData.current) {
        // Content is already on screen: keep it (voice.md 6.3).
        toast.error("Couldn't refresh", { detail: 'Check your connection and try again.' });
      } else {
        setLoadError(describeError(error).kind);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
      setRetrying(false);
    }
  }, [userId, poolId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const onRetry = useCallback(() => {
    setRetrying(true);
    loadData();
  }, [loadData]);

  const now = new Date();
  const isPoolCreator = pool?.created_by === userId;
  const hasLives = pool?.has_lives !== false;
  // Pool name as the user typed it; the route param covers the first load.
  const displayName = pool?.name || poolName;

  const teamsById = Object.fromEntries(teams.map((t) => [t.id, t]));
  const fixturesById = Object.fromEntries(fixtures.map((f) => [f.id, f]));
  const nameOf = (teamId) => teamsById[teamId]?.name || 'TBD';
  const me = leaderboard.find((e) => e.user_id === userId);
  const out = isOut(me, hasLives);

  // ---- Leave / delete (unchanged) ----
  const handleLeavePool = () => {
    confirm({
      title: `Leave ${displayName}?`,
      body: "Your picks and points in this pool will be deleted. You can rejoin with the invite code, but you'll start from zero.",
      confirmLabel: 'Leave pool',
      errorTitle: "Couldn't leave the pool.",
      onConfirm: () => apiService.leavePool(poolId, userId),
      onDone: () => {
        navigation.goBack();
        toast.success(`You left ${displayName}`);
      },
    });
  };

  const handleDeletePool = () => {
    const players = leaderboard.length;
    confirm({
      title: `Delete ${displayName}?`,
      body: players > 1
        ? `This removes the pool for all ${players} players, with every pick and result. It can't be undone.`
        : "This removes the pool, with every pick and result. It can't be undone.",
      confirmLabel: 'Delete pool',
      errorTitle: "Couldn't delete the pool.",
      permanent: true,
      onConfirm: () => apiService.deletePool(poolId, userId),
      onDone: () => {
        navigation.goBack();
        toast.success(`${displayName} deleted`);
      },
    });
  };

  // ---- Picks (behaviour unchanged; `saving` drives the button spinner) ----
  const weekPicksFor = (gw) => userPicks.filter((p) => p.gameweek === gw).sort((a, b) => a.id - b.id);
  const isDoubleWeekOn = (gw) => (doubleWeeks.active_gameweeks || []).includes(gw);
  const fixtureStarted = (fixtureId) => {
    const f = fixturesById[fixtureId];
    return !!f && new Date(f.kickoff_time) <= new Date();
  };
  const gameweekOpen = (gw) => fixtures.some((f) => f.gameweek === gw && new Date(f.kickoff_time) > new Date());

  // Which existing pick a new selection replaces, or null to add a new pick.
  const getEditTarget = (gw) => {
    const weekPicks = weekPicksFor(gw);
    const maxPicks = isDoubleWeekOn(gw) ? 2 : 1;
    if (weekPicks.length < maxPicks) return null;
    return (
      weekPicks.find((p) => p.id === editPickId) ||
      [...weekPicks].reverse().find((p) => !fixtureStarted(p.fixture_id)) ||
      weekPicks[weekPicks.length - 1]
    );
  };

  const teamShortName = (teamId) => {
    const team = teamsById[teamId];
    return team?.short_name || team?.name || 'TBD';
  };

  const handleMakePick = async () => {
    // The confirm button only renders once a team is selected.
    if (!selectedTeam || saving) return;
    const teamFullName = (teamId) => teamsById[teamId]?.name || teamShortName(teamId);

    setSaving(true);
    try {
      // Find fixture for the selected team in the selected gameweek
      const fixture = fixtures.find(
        (f) => (f.home_team_id === selectedTeam || f.away_team_id === selectedTeam) && f.gameweek === pickGameweek
      );

      if (!fixture) {
        toast.error("Couldn't save your pick", { detail: `That team doesn't play in Gameweek ${pickGameweek}.` });
        return;
      }

      // Edit an existing pick, or add one (a second pick in a double week)
      const existingPick = getEditTarget(pickGameweek);
      const firstPick = weekPicksFor(pickGameweek)[0];
      const isSecondPick = !existingPick && !!firstPick;

      if (existingPick) {
        await apiService.updatePick(existingPick.id, {
          team_id: selectedTeam,
          fixture_id: fixture.id,
        });
        toast.success('Pick changed', { detail: `${teamFullName(selectedTeam)} for Gameweek ${pickGameweek}.` });
      } else {
        await apiService.createPick({
          pool_id: poolId,
          user_id: userId,
          team_id: selectedTeam,
          fixture_id: fixture.id,
        });
        if (isSecondPick) {
          toast.success('Double week saved', {
            detail: `${teamFullName(firstPick.team_id)} and ${teamFullName(selectedTeam)} for Gameweek ${pickGameweek}.`,
          });
        } else {
          toast.success('Pick saved', { detail: `${teamFullName(selectedTeam)} for Gameweek ${pickGameweek}.` });
        }
      }

      setSelectedTeam(null);
      loadData();
    } catch (error) {
      toast.error("Couldn't save your pick", { error });
    } finally {
      setSaving(false);
    }
  };

  // ---- Double weeks (points-only pools; behaviour unchanged) ----
  // A double week is reversible, so no confirmation: it turns on or off
  // straight away and the toast offers Undo (toast spec 5.6).
  const turnOnDoubleWeek = async (gw) => {
    setDoubleWeeks(await apiService.activateDoubleWeek(poolId, gw));
    setEditPickId(null);
    setSelectedTeam(null);
  };

  const turnOffDoubleWeek = async (gw) => {
    setDoubleWeeks(await apiService.deactivateDoubleWeek(poolId, gw));
    setEditPickId(null);
    setSelectedTeam(null);
    loadData();
  };

  const handleActivateDoubleWeek = async () => {
    const gw = pickGameweek;
    try {
      await turnOnDoubleWeek(gw);
      toast.undo(
        'Double week on',
        async () => {
          try {
            await turnOffDoubleWeek(gw);
          } catch (error) {
            toast.error("Couldn't turn off the double week", { error });
          }
        },
        { detail: `Pick a second team for Gameweek ${gw}.` }
      );
    } catch (error) {
      toast.error("Couldn't turn on the double week", { error });
    }
  };

  const handleDeactivateDoubleWeek = async () => {
    const gw = pickGameweek;
    const weekPicks = weekPicksFor(gw);
    // The backend removes the most recent pick that hasn't kicked off.
    const removed = weekPicks.length > 1
      ? [...weekPicks].reverse().find((p) => !fixtureStarted(p.fixture_id))
      : null;
    try {
      await turnOffDoubleWeek(gw);
      if (!removed) {
        toast.success('Double week off');
        return;
      }
      toast.undo(
        'Double week off',
        async () => {
          try {
            // Bring back the double week and the removed pick together.
            await turnOnDoubleWeek(gw);
            await apiService.createPick({
              pool_id: poolId,
              user_id: userId,
              team_id: removed.team_id,
              fixture_id: removed.fixture_id,
            });
            loadData();
          } catch (error) {
            loadData();
            toast.error("Couldn't turn on the double week", { error });
          }
        },
        { detail: `Your second pick for Gameweek ${gw} is removed.` }
      );
    } catch (error) {
      toast.error("Couldn't turn off the double week", { error });
    }
  };

  const handleSaveDoubleWeekAllowance = async () => {
    try {
      await apiService.setDoubleWeekAllowance(poolId, adminDoubleWeeks);
      if (adminDoubleWeeks > 0) {
        toast.success('Double weeks saved', {
          detail: `Each player gets ${adminDoubleWeeks}. Players with their own number keep it.`,
        });
      } else {
        toast.success('Double weeks off', { detail: 'Players with their own number keep it.' });
      }
      loadData();
    } catch (error) {
      toast.error("Couldn't save double weeks", { error });
    }
  };

  const handleCopyCode = async () => {
    if (pool?.session_code) {
      await Clipboard.setStringAsync(pool.session_code);
      toast.success('Code copied');
    }
  };

  // ---- Navigation out ----
  // Gameweeks a player's picks page lists, newest first.
  const firstGameweek = Math.min(pool?.start_gameweek || 1, currentGameweek || 1);
  const playedGameweeks = currentGameweek
    ? [...Array(currentGameweek - firstGameweek + 1)].map((_, i) => currentGameweek - i)
    : [];

  const openPlayer = (entry, { record, shared }) => {
    navigation.navigate('PlayerPicks', {
      username: entry.username,
      isCurrentUser: entry.user_id === userId,
      poolName: displayName,
      hasLives,
      totalLives: pool?.total_lives || 3,
      totalPoints: entry.total_points || 0,
      goalDifference: entry.goal_difference,
      goalsScored: entry.goals_scored ?? null,
      livesLeft: hasLives ? entry.lives_left || 0 : null,
      eliminatedGameweek: entry.eliminated_gameweek ?? null,
      rank: entry.rank ?? null,
      sharedRank: shared,
      record,
      gameweeks: playedGameweeks,
      // Scored, pending and missed (NP) picks, with what each row shows.
      picks: allPoolPicks
        .filter((p) => p.user_id === entry.user_id)
        .map((p) => {
          const fixture = fixturesById[p.fixture_id];
          const missed = !p.team_id;
          const isHome = fixture && !missed ? fixture.home_team_id === p.team_id : null;
          const opponentId = isHome === null ? null : isHome ? fixture.away_team_id : fixture.home_team_id;
          const score = missed ? null : pickScore(p, fixture);
          const team = teamsById[p.team_id];
          return {
            id: p.id,
            gameweek: p.gameweek,
            result: p.result ? String(p.result).toUpperCase() : null,
            points: p.points,
            missed,
            teamName: missed ? null : team?.name || 'TBD',
            teamLogo: team?.logo ?? null,
            opponentName: opponentId ? nameOf(opponentId) : null,
            isHome,
            teamGoals: score ? score[0] : null,
            opponentGoals: score ? score[1] : null,
            kickoffTime: fixture?.kickoff_time ?? null,
            state: fixtureState(fixture, now),
          };
        }),
    });
  };

  const openTeam = (team) => {
    navigation.navigate('TeamPicks', {
      poolId,
      userId,
      teamId: team.team_id,
      teamName: team.team_name,
      teamLogo: team.logo,
    });
  };

  const changePickGameweek = (gw) => {
    setPickGameweek(gw);
    setEditPickId(null);
    // make-pick.md 6: switching gameweeks scrolls to the top.
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  // ---- Pick tab attention dot (pool-summary.md 2.2) ----
  const attention = {};
  const currentTeamPicks = weekPicksFor(currentGameweek).filter((p) => p.team_id);
  if (pool && !out && currentTeamPicks.length === 0 && gameweekOpen(currentGameweek)) {
    const start = firstKickoff(fixtures, currentGameweek);
    attention.pick = start && start - now < DAY_MS ? 'warning' : 'waiting';
  }

  // ---- Sticky confirm bar (make-pick.md 2.3.F) ----
  const showBar = activeTab === 'pick' && !!selectedTeam && !loading && !loadError && !out;
  const barAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (!showBar) return;
    if (reduceMotion) {
      barAnim.setValue(1);
      return;
    }
    barAnim.setValue(0);
    Animated.timing(barAnim, {
      toValue: 1,
      duration: motion.base,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [showBar, reduceMotion, barAnim, motion.base]);

  let barLabel = '';
  let barSecondPick = false;
  if (showBar) {
    const isEditMode = !!getEditTarget(pickGameweek);
    barSecondPick = !isEditMode && weekPicksFor(pickGameweek).length > 0;
    const teamName = teamsById[selectedTeam]?.name;
    const firstTeamName = barSecondPick ? teamsById[weekPicksFor(pickGameweek)[0]?.team_id]?.name : null;
    barLabel = isEditMode
      ? `Change pick to ${teamName}`
      : barSecondPick
        ? `Confirm picks: ${firstTeamName} and ${teamName}`
        : `Confirm pick: ${teamName}`;
  }

  // ---- Render ----
  const subtitle = pool ? (hasLives ? 'Survivor' : 'Points') : undefined;
  const header = (
    <ScreenHeader title={displayName} subtitle={subtitle} titleLoading={!displayName} onBack={() => navigation.goBack()} />
  );

  if (loadError && !loading) {
    let errorState;
    if (loadError === 'notFound') {
      errorState = (
        <EmptyState
          variant="screen"
          icon="errorState"
          duotoneColor="warning"
          title="This pool no longer exists"
          body="The admin may have deleted it."
          action={{ label: 'Back to pools', onPress: () => navigation.popToTop() }}
        />
      );
    } else if (loadError === 'offline') {
      errorState = <EmptyState variant="offline" onRetry={onRetry} retrying={retrying} />;
    } else {
      errorState = (
        <EmptyState variant="error" title={`Couldn’t load ${displayName || 'this pool'}`} onRetry={onRetry} retrying={retrying} />
      );
    }
    return (
      <View style={styles.screen}>
        {header}
        {errorState}
      </View>
    );
  }

  let content;
  if (loading) {
    content =
      activeTab === 'pick' ? (
        <PickListSkeleton />
      ) : activeTab === 'table' ? (
        <>
          <SegmentedControl segments={['Players', 'Teams']} value="Players" disabled />
          <Skeleton.Group style={styles.countSkeleton}>
            <Skeleton.Bar width={64} height={12} />
          </Skeleton.Group>
          <TableSkeleton />
        </>
      ) : activeTab === 'info' ? (
        <ListGroup>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton.Row key={i} subtitleWidth={0} />
          ))}
        </ListGroup>
      ) : (
        <SummarySkeleton />
      );
  } else if (activeTab === 'summary') {
    content = (
      <SummaryTab
        pool={pool}
        userId={userId}
        userStats={userStats}
        leaderboard={leaderboard}
        allPoolPicks={allPoolPicks}
        fixtures={fixtures}
        fixturesById={fixturesById}
        teamsById={teamsById}
        nameOf={nameOf}
        currentGameweek={currentGameweek}
        summaryWeek={historyWeek ?? currentGameweek}
        firstGameweek={firstGameweek}
        onChangeWeek={setHistoryWeek}
        onOpenPick={() => setActiveTab('pick')}
        now={now}
      />
    );
  } else if (activeTab === 'pick') {
    content = (
      <PickTab
        pool={pool}
        out={out}
        userPicks={userPicks}
        fixtures={fixtures}
        teamsById={teamsById}
        nameOf={nameOf}
        currentGameweek={currentGameweek}
        gameweek={pickGameweek ?? currentGameweek}
        onChangeGameweek={changePickGameweek}
        selectedTeam={selectedTeam}
        onSelectTeam={setSelectedTeam}
        saving={saving}
        doubleWeeks={doubleWeeks}
        isDoubleWeekOn={isDoubleWeekOn}
        weekPicksFor={weekPicksFor}
        getEditTarget={getEditTarget}
        fixtureStarted={fixtureStarted}
        gameweekOpen={gameweekOpen}
        onSetEditPick={(id) => {
          setEditPickId(id);
          setSelectedTeam(null);
        }}
        onActivateDoubleWeek={handleActivateDoubleWeek}
        onDeactivateDoubleWeek={handleDeactivateDoubleWeek}
        onViewTable={() => setActiveTab('table')}
        now={now}
      />
    );
  } else if (activeTab === 'table') {
    content = (
      <TableTab
        pool={pool}
        userId={userId}
        view={standingsView}
        onChangeView={setStandingsView}
        leaderboard={leaderboard}
        allPoolPicks={allPoolPicks}
        teamLeaderboard={teamLeaderboard}
        teamBoardFailed={teamBoardFailed}
        onRetry={onRefresh}
        onOpenPlayer={openPlayer}
        onOpenTeam={openTeam}
      />
    );
  } else if (activeTab === 'history') {
    content = (
      <HistoryTab
        pool={pool}
        leaderboard={leaderboard}
        allPoolPicks={allPoolPicks}
        teams={teams}
        currentGameweek={currentGameweek}
        historyWeek={historyWeek ?? currentGameweek}
        setHistoryWeek={setHistoryWeek}
      />
    );
  } else {
    content = (
      <InfoTab
        pool={pool}
        leaderboard={leaderboard}
        doubleWeeks={doubleWeeks}
        isPoolCreator={isPoolCreator}
        adminDoubleWeeks={adminDoubleWeeks}
        onChangeAdminDoubleWeeks={setAdminDoubleWeeks}
        onSaveDoubleWeeks={handleSaveDoubleWeekAllowance}
        onCopyCode={handleCopyCode}
        onEditPicks={(entry) =>
          navigation.navigate('AdminEditPicks', {
            poolId,
            targetUserId: entry.user_id,
            targetUsername: entry.username,
          })
        }
        onLeave={handleLeavePool}
        onDelete={handleDeletePool}
      />
    );
  }

  const bottomPadding = showBar ? barHeight + layout.gutter : space.xxxl;

  return (
    <View style={styles.screen}>
      {header}
      <PoolTabBar activeKey={activeTab} onChange={setActiveTab} attention={attention} tabs={TABS} />
      <ScrollView
        ref={scrollRef}
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: bottomPadding }]}
        refreshControl={
          loading ? undefined : (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.brandText}
              colors={[colors.brandText]}
              progressBackgroundColor={colors.surface}
            />
          )
        }
      >
        <View style={styles.inner}>{content}</View>
      </ScrollView>

      {showBar ? (
        <Animated.View
          onLayout={(e) => setBarHeight(e.nativeEvent.layout.height)}
          style={[
            styles.bar,
            isDark && styles.barDark,
            { paddingBottom: space.md + insets.bottom },
            {
              transform: [
                { translateY: barAnim.interpolate({ inputRange: [0, 1], outputRange: [barHeight || layout.buttonHeight.large * 2, 0] }) },
              ],
            },
          ]}
        >
          <Button
            label={barLabel}
            variant="primary"
            size="large"
            icon={barSecondPick ? 'doubleWeek' : undefined}
            loading={saving}
            onPress={handleMakePick}
          />
        </Animated.View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, layout, elevation }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingTop: space.lg,
    paddingHorizontal: layout.gutter,
    paddingBottom: space.xxxl,
  },
  // Centre on wide screens (layout.maxContentWidth).
  inner: { flexGrow: 1, width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  countSkeleton: { paddingHorizontal: space.lg, marginTop: space.lg, marginBottom: space.sm },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: space.md,
    paddingHorizontal: space.lg,
    backgroundColor: colors.surfaceRaised,
    ...elevation.raised,
  },
  barDark: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
}));
