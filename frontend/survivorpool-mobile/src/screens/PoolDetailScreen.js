// Pool screen: header, PoolTabBar and the four tabs (Summary, Pick, Table,
// Info). Specs: internal-docs/design/specs/screens/pool-summary.md,
// make-pick.md and table.md. The tabs live in ./pool/; this file owns the
// data (one load for the whole screen, as before), the pick and double-week
// actions, and the sticky confirm bar.
//
// API calls are unchanged: getHomeScreenData + getTeamLeaderboard on load,
// createPick / updatePick to save, activate/deactivateDoubleWeek,
// setDoubleWeekAllowance, leavePool and deletePool.
import { LeagueThemeProvider } from '../theme';
import usePoolLeague from '../hooks/usePoolLeague';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, RefreshControl, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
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
import {
  firstKickoff,
  fixtureState,
  gameweekInProgress,
  isOut,
  liveStandings,
  liveTeamStandings,
  gameweeksPhrase,
  movablePicks,
  pickScore,
  placesMoved,
  playerRanksAfter,
  sharesMatch,
  teamPositionsAfter,
  toggleDoubleSelection,
} from '../utils/pool';
import { useIsFocused } from '@react-navigation/native';

// Matches the server's 30s live-score check (Michael, 2026-12-19).
const LIVE_REFRESH_MS = 30000;
import SummaryTab from './pool/SummaryTab';
import PickTab from './pool/PickTab';
import TableTab from './pool/TableTab';
import InfoTab from './pool/InfoTab';
import HistoryTab from './pool/HistoryTab';

const DAY_MS = 24 * 60 * 60 * 1000;
const TABS = FEATURES.historyTab
  ? [...POOL_TABS.slice(0, 3), { key: 'history', label: 'History', icon: 'pending' }, POOL_TABS[3]]
  : POOL_TABS;

function PoolDetail({ route, navigation, onCompetition }) {
  const { poolId, userId, poolName } = route.params;
  const { colors, isDark, layout, motion, space } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const confirm = useConfirmSheet();
  const hasData = useRef(false);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [loadError, setLoadError] = useState(null); // describeError kind on a failed first load
  const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'pick' | 'table' | 'info' (| 'history')

  // The tabs sit side by side in a paging scroll view, so a swipe drags
  // the next tab in under your finger and the tab underline follows
  // (Michael, 2026-12-20). Each tab keeps its own vertical scroll.
  const pagerRef = useRef(null);
  const pageRefs = useRef({});
  const { width: windowWidth } = useWindowDimensions();
  const [pageWidth, setPageWidth] = useState(windowWidth);
  const pagerX = useRef(new Animated.Value(0)).current;
  const pagerPosition = useMemo(() => Animated.divide(pagerX, pageWidth || 1), [pagerX, pageWidth]);
  const [visitedTabs, setVisitedTabs] = useState(() => new Set(['summary']));
  const activeIndex = Math.max(0, TABS.findIndex((t) => t.key === activeTab));
  useEffect(() => {
    setVisitedTabs((seen) => (seen.has(activeTab) ? seen : new Set([...seen, activeTab])));
  }, [activeTab]);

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
  // Double-week toggle switched on but not saved yet: the player is choosing
  // the week's teams (Michael, 2026-12-16). Nothing is used up until they
  // confirm, which turns the double week on and saves both picks together.
  const [doubleDraft, setDoubleDraft] = useState(false);
  const [doubleSelection, setDoubleSelection] = useState([]);
  const [adminDoubleWeeks, setAdminDoubleWeeks] = useState(null);
  const [barHeight, setBarHeight] = useState(0);

  const loadData = useCallback(async ({ silent = false } = {}) => {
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
      if (data.pool?.competition_id) onCompetition?.(data.pool.competition_id);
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
        // The live auto-refresh retries quietly a minute later.
        if (!silent) toast.error('Couldn’t refresh', { detail: 'Check your connection and try again.' });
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
  const nameOf = (teamId) => teamsById[teamId]?.name || '';
  const me = leaderboard.find((e) => e.user_id === userId);
  const out = isOut(me, hasLives);

  // ---- Live matchday (Michael, 2026-12-16) ----
  // While picks are being played, the table shows where everyone would be
  // if those matches ended now, and the screen refreshes every 45 seconds
  // (the server updates live scores once a minute).
  const standings = liveStandings({ leaderboard, picks: allPoolPicks, fixturesById, hasLives, now });
  const shownLeaderboard = standings.live ? standings.entries : leaderboard;
  const anyMatchLive = fixtures.some((f) => f.gameweek === currentGameweek && fixtureState(f, now) === 'live');
  const isFocused = useIsFocused();
  useEffect(() => {
    if (!anyMatchLive || !isFocused) return undefined;
    const timer = setInterval(() => loadData({ silent: true }), LIVE_REFRESH_MS);
    return () => clearInterval(timer);
  }, [anyMatchLive, isFocused, loadData]);

  // ---- Leave / delete (unchanged) ----
  const handleLeavePool = () => {
    confirm({
      title: `Leave ${displayName}?`,
      body: 'Your picks and points in this pool will be deleted. You can rejoin with the invite code, but you’ll start from zero.',
      confirmLabel: 'Leave pool',
      errorTitle: 'Couldn’t leave the pool.',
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
        ? `This removes the pool for all ${players} players, with every pick and result. It can’t be undone.`
        : 'This removes the pool, with every pick and result. It can’t be undone.',
      confirmLabel: 'Delete pool',
      errorTitle: 'Couldn’t delete the pool.',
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
  const movablePicksFor = (teamId, gw) => movablePicks({ picks: userPicks, teamId, gameweek: gw, fixturesById, now });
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
    return team?.short_name || team?.name || '';
  };

  const teamFullName = (teamId) => teamsById[teamId]?.name || teamShortName(teamId);
  const fixtureForTeam = (teamId, gw) =>
    fixtures.find((f) => (f.home_team_id === teamId || f.away_team_id === teamId) && f.gameweek === gw);

  // Both picks from one match is allowed (it's the player's call), but check
  // it was meant before saving (Michael, 2026-12-16).
  const checkSameMatch = (teamIds, save) => {
    const [a, b] = teamIds.map(teamFullName);
    confirm({
      variant: 'primary',
      title: 'Pick both teams from one match?',
      body: `${a} play ${b} in Gameweek ${pickGameweek}. Only one can win, but a draw scores for both.`,
      confirmLabel: 'Pick both',
      errorTitle: 'Couldn’t save your picks.',
      onConfirm: async () => {
        await save.run();
      },
      onDone: save.done,
    });
  };

  // Double-week toggle on: save the double week and its new picks together.
  const confirmDoublePicks = async () => {
    const gw = pickGameweek;
    const existing = weekPicksFor(gw);
    const picks = doubleSelection.map((teamId) => ({ team_id: teamId, fixture_id: fixtureForTeam(teamId, gw)?.id }));
    if (picks.some((p) => !p.fixture_id)) {
      toast.error('Couldn’t save your picks', { detail: `One of those teams doesn’t play in Gameweek ${gw}.` });
      return;
    }
    const allTeams = [...existing.map((p) => p.team_id), ...doubleSelection];
    const save = {
      run: async () => {
        setDoubleWeeks(await apiService.playDoubleWeek(poolId, gw, picks));
      },
      done: () => {
        setDoubleDraft(false);
        setDoubleSelection([]);
        setEditPickId(null);
        toast.success('Double week saved', {
          detail: `${teamFullName(allTeams[0])} and ${teamFullName(allTeams[1])} for Gameweek ${gw}.`,
        });
        loadData();
      },
    };
    if (sharesMatch([...existing.map((p) => p.fixture_id), ...picks.map((p) => p.fixture_id)])) {
      checkSameMatch(allTeams, save);
      return;
    }
    setSaving(true);
    try {
      await save.run();
      save.done();
    } catch (error) {
      toast.error('Couldn’t save your picks', { error });
    } finally {
      setSaving(false);
    }
  };

  const handleMakePick = async () => {
    if (doubleDraft) {
      if (!saving) confirmDoublePicks();
      return;
    }
    // The confirm button only renders once a team is selected.
    if (!selectedTeam || saving) return;

    // Find fixture for the selected team in the selected gameweek
    const fixture = fixtureForTeam(selectedTeam, pickGameweek);
    if (!fixture) {
      toast.error('Couldn’t save your pick', { detail: `That team doesn’t play in Gameweek ${pickGameweek}.` });
      return;
    }

    // Edit an existing pick, or add one (a second pick in a double week)
    const gw = pickGameweek;
    const teamId = selectedTeam;
    const weekPicks = weekPicksFor(gw);
    const existingPick = getEditTarget(gw);
    const firstPick = weekPicks[0];
    const isSecondPick = !existingPick && !!firstPick;
    // The week's other pick, if this one lands in a double week
    const otherPick = existingPick ? weekPicks.find((p) => p.id !== existingPick.id) : firstPick;

    // No picks of this team left: one in another gameweek can move here
    // (Michael, 2026-12-29). The server moves the same one.
    const limit = pool?.max_picks_per_team || 2;
    const used = userPicks.filter((p) => p.team_id === teamId).length;
    const saved = used >= limit ? movablePicksFor(teamId, gw) : [];
    const moving = saved.at(-1) ?? null;
    const move = moving ? { move_future_pick: true } : {};

    const save = {
      run: async () => {
        if (existingPick) {
          await apiService.updatePick(existingPick.id, { team_id: teamId, fixture_id: fixture.id, ...move });
        } else {
          await apiService.createPick({ pool_id: poolId, user_id: userId, team_id: teamId, fixture_id: fixture.id, ...move });
        }
      },
      done: () => {
        if (moving) {
          toast.success('Pick moved', {
            detail: `${teamFullName(teamId)} for Gameweek ${gw}. Gameweek ${moving.gameweek} needs a new pick.`,
          });
        } else if (existingPick) {
          toast.success('Pick changed', { detail: `${teamFullName(teamId)} for Gameweek ${gw}.` });
        } else if (isSecondPick) {
          toast.success('Double week saved', {
            detail: `${teamFullName(firstPick.team_id)} and ${teamFullName(teamId)} for Gameweek ${gw}.`,
          });
        } else {
          toast.success('Pick saved', { detail: `${teamFullName(teamId)} for Gameweek ${gw}.` });
        }
        setSelectedTeam(null);
        loadData();
      },
    };

    if (moving) {
      const name = teamFullName(teamId);
      confirm({
        variant: 'primary',
        title: `Move ${name} to Gameweek ${gw}?`,
        body:
          saved.length > 1
            ? `You’ve picked them for ${gameweeksPhrase(saved)}. Moving one here leaves Gameweek ${moving.gameweek} without a pick.`
            : `You’ve picked them for Gameweek ${moving.gameweek}. Moving them leaves Gameweek ${moving.gameweek} without a pick.`,
        confirmLabel: 'Move pick',
        errorTitle: 'Couldn’t move your pick.',
        onConfirm: async () => {
          await save.run();
        },
        onDone: save.done,
      });
      return;
    }

    if (otherPick && isDoubleWeekOn(gw) && otherPick.fixture_id === fixture.id) {
      checkSameMatch([otherPick.team_id, teamId], save);
      return;
    }

    setSaving(true);
    try {
      await save.run();
      save.done();
    } catch (error) {
      toast.error('Couldn’t save your pick', { error });
    } finally {
      setSaving(false);
    }
  };

  // ---- Double weeks (points-only pools) ----
  // Turning a saved double week off is reversible, so no confirmation: the
  // toast offers Undo (toast spec 5.6).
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
            toast.error('Couldn’t turn on the double week', { error });
          }
        },
        { detail: `Your second pick for Gameweek ${gw} is removed.` }
      );
    } catch (error) {
      toast.error('Couldn’t turn off the double week', { error });
    }
  };

  // Remove pick (Michael, 2026-12-29): leave a gameweek with no pick. It's
  // reversible, so no confirmation - the toast offers Undo (toast spec 5.6).
  const removablePicksFor = (gw) =>
    weekPicksFor(gw).filter((p) => p.team_id && !p.result && !fixtureStarted(p.fixture_id));

  const handleRemovePicks = async () => {
    const gw = pickGameweek;
    const removing = removablePicksFor(gw);
    if (!removing.length || saving) return;
    const keeps = weekPicksFor(gw).length > removing.length;
    setSaving(true);
    try {
      const result = await apiService.removeGameweekPicks(poolId, gw);
      setSelectedTeam(null);
      setEditPickId(null);
      loadData();
      toast.undo(
        removing.length > 1 ? 'Picks removed' : 'Pick removed',
        async () => {
          try {
            if (result?.double_week_off) await turnOnDoubleWeek(gw);
            for (const p of removing) {
              await apiService.createPick({ pool_id: poolId, user_id: userId, team_id: p.team_id, fixture_id: p.fixture_id });
            }
            loadData();
          } catch (error) {
            loadData();
            toast.error('Couldn’t bring back your pick', { error });
          }
        },
        // A kicked-off double-week pick stays, so don't say the week is empty.
        keeps ? {} : { detail: `Gameweek ${gw} has no pick.` }
      );
    } catch (error) {
      toast.error('Couldn’t remove your pick', { error });
    } finally {
      setSaving(false);
    }
  };

  // The double-week toggle (Michael, 2026-12-16). Switching it on starts
  // choosing teams; nothing is saved until the player confirms. Switching
  // off a saved double week works as before (Undo toast).
  const handleToggleDoubleWeek = (on) => {
    if (isDoubleWeekOn(pickGameweek)) {
      if (!on) handleDeactivateDoubleWeek();
      return;
    }
    setDoubleDraft(on);
    setEditPickId(null);
    // A team already tapped before switching on counts as the first choice.
    setDoubleSelection(on && selectedTeam ? [selectedTeam] : []);
    setSelectedTeam(null);
  };

  const doubleNeeded = doubleDraft ? Math.max(0, 2 - weekPicksFor(pickGameweek).length) : 0;
  const handleSelectTeam = (teamId) => {
    if (doubleDraft) {
      setDoubleSelection((current) => toggleDoubleSelection(current, teamId, doubleNeeded));
    } else {
      setSelectedTeam(teamId);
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
      toast.error('Couldn’t save double weeks', { error });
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

  // Weekly movement arrows (Michael, 2026-12-16): places gained or lost
  // since the end of last gameweek, shown only while this gameweek is
  // being played.
  const showMovement = gameweekInProgress(fixtures, currentGameweek, now) && currentGameweek - 1 >= firstGameweek;
  const playerBaseline = showMovement
    ? playerRanksAfter({
        members: leaderboard,
        picks: allPoolPicks,
        fixturesById,
        upTo: currentGameweek - 1,
        hasLives,
        totalLives: pool?.total_lives || 3,
      })
    : null;
  const teamBaseline = showMovement
    ? teamPositionsAfter({ teams, picks: allPoolPicks, fixturesById, upTo: currentGameweek - 1 })
    : null;
  const playerMovement = (entry) => placesMoved(playerBaseline?.get(entry.user_id), entry.rank);
  const teamMovement = (teamId, position) => placesMoved(teamBaseline?.get(teamId), position);
  const teamStandings = liveTeamStandings({ teamLeaderboard, picks: allPoolPicks, fixturesById, now });
  const playedGameweeks = currentGameweek
    ? [...Array(currentGameweek - firstGameweek + 1)].map((_, i) => currentGameweek - i)
    : [];

  const openPlayer = (entry, { record, shared }) => {
    navigation.navigate('PlayerPicks', {
      competitionId: pool?.competition_id ?? null,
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
      // Gameweeks with every match kicked off: a week with no pick is missed.
      closedGameweeks: playedGameweeks.filter((gw) => {
        const week = fixtures.filter((f) => f.gameweek === gw);
        return week.length > 0 && week.every((f) => new Date(f.kickoff_time) <= now);
      }),
      // For the "Picks left" grid: every team and the per-team limit.
      teams: teams.map((t) => ({ id: t.id, name: t.name, short_name: t.short_name, logo: t.logo })),
      maxPicksPerTeam: pool?.max_picks_per_team || 2,
      // Shown at the top of "Picks left"; null when the pool has none.
      doubleWeeksLeft: entry.double_weeks_left ?? null,
      // Picks for later gameweeks don't count against "Picks left" yet.
      currentGameweek,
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
            teamId: p.team_id ?? null,
            gameweek: p.gameweek,
            result: p.result ? String(p.result).toUpperCase() : null,
            points: p.points,
            missed,
            teamName: missed ? null : team?.name || '',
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
      competitionId: pool?.competition_id ?? null,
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
    setDoubleDraft(false);
    setDoubleSelection([]);
    // make-pick.md 6: switching gameweeks scrolls to the top.
    pageRefs.current.pick?.scrollTo({ y: 0, animated: false });
  };

  // Tapping a tab (or a link to one) slides the pager there; after a
  // swipe it's already in place.
  const pagerReady = useRef(false);
  useEffect(() => {
    pagerRef.current?.scrollTo({ x: activeIndex * pageWidth, animated: pagerReady.current && !reduceMotion });
    pagerReady.current = true;
  }, [activeIndex, pageWidth, reduceMotion]);

  // ---- Pick tab attention dot (pool-summary.md 2.2) ----
  const attention = {};
  const currentTeamPicks = weekPicksFor(currentGameweek).filter((p) => p.team_id);
  if (pool && !out && currentTeamPicks.length === 0 && gameweekOpen(currentGameweek)) {
    const start = firstKickoff(fixtures, currentGameweek);
    attention.pick = start && start - now < DAY_MS ? 'warning' : 'waiting';
  }

  // ---- Sticky confirm bar (make-pick.md 2.3.F) ----
  const showBar =
    activeTab === 'pick' && (doubleDraft ? doubleSelection.length > 0 : !!selectedTeam) && !loading && !loadError && !out;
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
  let barReady = true;
  if (showBar && doubleDraft) {
    const names = [...weekPicksFor(pickGameweek).map((p) => p.team_id), ...doubleSelection].map(
      (id) => teamsById[id]?.name
    );
    barSecondPick = true;
    barReady = doubleSelection.length >= doubleNeeded;
    barLabel = barReady ? `Confirm picks: ${names[0]} and ${names[1]}` : 'Pick 1 more team';
  } else if (showBar) {
    const isEditMode = !!getEditTarget(pickGameweek);
    barSecondPick = !isEditMode && weekPicksFor(pickGameweek).length > 0;
    const teamName = teamsById[selectedTeam]?.name;
    const firstTeamName = barSecondPick ? teamsById[weekPicksFor(pickGameweek)[0]?.team_id]?.name : null;
    // A pick that moves here from another gameweek (design review 2026-12-29).
    const movesPick =
      (userPicks.filter((p) => p.team_id === selectedTeam).length >= (pool?.max_picks_per_team || 2)) &&
      movablePicksFor(selectedTeam, pickGameweek).length > 0;
    barLabel = movesPick
      ? `Move pick: ${teamName}`
      : isEditMode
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

  const renderTab = (tab) => {
  let content;
  if (loading) {
    content =
      tab === 'pick' ? (
        <PickListSkeleton />
      ) : tab === 'table' ? (
        <>
          <SegmentedControl segments={['Players', 'Teams']} value="Players" disabled />
          <Skeleton.Group style={styles.countSkeleton}>
            <Skeleton.Bar width={64} height={12} />
          </Skeleton.Group>
          <TableSkeleton />
        </>
      ) : tab === 'info' ? (
        <ListGroup>
          {[0, 1, 2, 3].map((i) => (
            <Skeleton.Row key={i} subtitleWidth={0} />
          ))}
        </ListGroup>
      ) : (
        <SummarySkeleton />
      );
  } else if (tab === 'summary') {
    content = (
      <SummaryTab
        pool={pool}
        userId={userId}
        userStats={userStats}
        leaderboard={shownLeaderboard}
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
        onOpenPlayer={openPlayer}
        now={now}
      />
    );
  } else if (tab === 'pick') {
    content = (
      <PickTab
        movablePicksFor={movablePicksFor}
        removablePicks={removablePicksFor(pickGameweek)}
        onRemovePicks={handleRemovePicks}
        pool={pool}
        out={out}
        userPicks={userPicks}
        fixtures={fixtures}
        teamsById={teamsById}
        nameOf={nameOf}
        currentGameweek={currentGameweek}
        firstGameweek={firstGameweek}
        gameweek={pickGameweek ?? currentGameweek}
        onChangeGameweek={changePickGameweek}
        selectedTeam={selectedTeam}
        onSelectTeam={handleSelectTeam}
        doubleDraft={doubleDraft}
        doubleSelection={doubleSelection}
        onToggleDoubleWeek={handleToggleDoubleWeek}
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
        onViewTable={() => setActiveTab('table')}
        now={now}
      />
    );
  } else if (tab === 'table') {
    content = (
      <TableTab
        pool={pool}
        userId={userId}
        view={standingsView}
        onChangeView={setStandingsView}
        leaderboard={leaderboard}
        liveLeaderboard={standings.live ? standings.entries : null}
        liveTeamLeaderboard={teamStandings.live ? teamStandings.rows : null}
        playerMovement={playerMovement}
        teamMovement={teamMovement}
        allPoolPicks={allPoolPicks}
        teamLeaderboard={teamLeaderboard}
        teamBoardFailed={teamBoardFailed}
        onRetry={onRefresh}
        onOpenPlayer={openPlayer}
        onOpenTeam={openTeam}
      />
    );
  } else if (tab === 'history') {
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
        userId={userId}
        leaderboard={leaderboard}
        doubleWeeks={doubleWeeks}
        isPoolCreator={isPoolCreator}
        adminDoubleWeeks={adminDoubleWeeks}
        onChangeAdminDoubleWeeks={setAdminDoubleWeeks}
        onSaveDoubleWeeks={handleSaveDoubleWeekAllowance}
        onPoolImage={(imageUrl) => setPool((p) => (p ? { ...p, image_url: imageUrl } : p))}
        onCopyCode={handleCopyCode}
        onEditPicks={(entry) =>
          navigation.navigate('AdminEditPicks', {
            poolId,
            targetUserId: entry.user_id,
            targetUsername: entry.username,
            competitionId: pool?.competition_id ?? null,
          })
        }
        onLeave={handleLeavePool}
        onDelete={handleDeletePool}
      />
    );
  }
  return content;
  };

  const bottomPadding = showBar ? barHeight + layout.gutter : space.xxxl;

  return (
    <View style={styles.screen}>
      {header}
      <PoolTabBar
        activeKey={activeTab}
        onChange={setActiveTab}
        attention={attention}
        tabs={TABS}
        position={pagerPosition}
      />
      <Animated.ScrollView
        ref={pagerRef}
        horizontal
        pagingEnabled
        bounces={false}
        directionalLockEnabled
        showsHorizontalScrollIndicator={false}
        scrollEventThrottle={16}
        style={styles.flex}
        onLayout={(e) => setPageWidth(e.nativeEvent.layout.width)}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: pagerX } } }], { useNativeDriver: true })}
        onMomentumScrollEnd={(e) => {
          const index = Math.round(e.nativeEvent.contentOffset.x / (pageWidth || 1));
          const key = TABS[Math.min(TABS.length - 1, Math.max(0, index))].key;
          if (key !== activeTab) setActiveTab(key);
        }}
      >
        {TABS.map((tab, i) => {
          // Render a tab once it's been opened, and the ones either side of
          // the current tab so they're there to swipe into.
          const rendered = visitedTabs.has(tab.key) || Math.abs(i - activeIndex) <= 1;
          return (
            <ScrollView
              key={tab.key}
              ref={(r) => {
                pageRefs.current[tab.key] = r;
              }}
              style={{ width: pageWidth }}
              contentContainerStyle={[
                styles.content,
                { paddingBottom: tab.key === 'pick' ? bottomPadding : space.xxxl },
              ]}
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
              <View style={styles.inner}>{rendered ? renderTab(tab.key) : null}</View>
            </ScrollView>
          );
        })}
      </Animated.ScrollView>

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
            disabled={!barReady}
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
  flex: { flex: 1 },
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

// Inside a pool the brand colours follow its league (theme/leagues.js).
// The competition comes from the route when the pools list knows it, and
// from the loaded pool otherwise.
export default function PoolDetailScreen(props) {
  const [competitionId, setCompetitionId] = useState(props.route.params?.competitionId ?? null);
  const league = usePoolLeague(competitionId);
  return (
    <LeagueThemeProvider league={league}>
      <PoolDetail {...props} onCompetition={setCompetitionId} />
    </LeagueThemeProvider>
  );
}
