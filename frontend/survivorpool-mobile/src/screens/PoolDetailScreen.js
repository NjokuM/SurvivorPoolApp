import { View, Text, TouchableOpacity, ScrollView, ActivityIndicator, StatusBar, RefreshControl, Image } from 'react-native';
import { useEffect, useState, useCallback } from 'react';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../theme/colors';
import apiService from '../api/apiService';
import { createStyles } from './styles/PoolDetailScreen.styles';
import { formatGoalDifference } from '../utils/format';
import { FEATURES } from '../config/features';
import Icon from '../components/Icon';
import { toast } from '../components/feedback/toast';
import { useConfirmSheet } from '../components/feedback/ConfirmSheetProvider';

export default function PoolDetailScreen({ route, navigation }) {
  const { poolId, userId, poolName } = route.params;
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const confirm = useConfirmSheet();
  
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState('summary'); // 'summary', 'pick', 'standings', 'teams', 'history', 'info'
  
  // Data state
  const [pool, setPool] = useState(null);
  const [userStats, setUserStats] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [teamLeaderboard, setTeamLeaderboard] = useState([]);
  const [teams, setTeams] = useState([]);
  const [fixtures, setFixtures] = useState([]);
  const [userPicks, setUserPicks] = useState([]);
  const [allPoolPicks, setAllPoolPicks] = useState([]);
  const [currentGameweek, setCurrentGameweek] = useState(1);
  const [earliestKickoff, setEarliestKickoff] = useState(null);
  const [hasCurrentPick, setHasCurrentPick] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState(null);
  const [historyWeek, setHistoryWeek] = useState(null);
  const [historyFilter, setHistoryFilter] = useState('week'); // 'week' or 'user'
  const [selectedHistoryUser, setSelectedHistoryUser] = useState(null);
  const [standingsView, setStandingsView] = useState('players'); // 'players' or 'teams'
  const [pickGameweek, setPickGameweek] = useState(null); // Gameweek for making picks
  const [doubleWeeks, setDoubleWeeks] = useState({ allowance: 0, used: 0, remaining: 0, active_gameweeks: [] });
  // In a double week with both picks made, which of the two a new selection replaces
  const [editPickId, setEditPickId] = useState(null);
  const [adminDoubleWeeks, setAdminDoubleWeeks] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const [data, teamBoard] = await Promise.all([
        apiService.getHomeScreenData(userId, poolId),
        // The Teams tab is secondary - don't let it block the rest of the screen.
        apiService.getTeamLeaderboard(poolId).catch((error) => {
          console.error('Error loading team leaderboard:', error);
          return [];
        }),
      ]);
      setTeamLeaderboard(teamBoard);
      setPool(data.pool);
      setUserStats(data.userStats);
      setLeaderboard(data.leaderboard);
      setTeams(data.teams);
      setFixtures(data.fixtures);
      setUserPicks(data.userPicks);
      setAllPoolPicks(data.allPoolPicks || []);
      setCurrentGameweek(data.currentGameweek);
      setEarliestKickoff(data.earliestKickoff);
      setHasCurrentPick(data.hasCurrentPick || false);
      if (data.doubleWeeks) setDoubleWeeks(data.doubleWeeks);
      setAdminDoubleWeeks(data.pool?.double_weeks ?? 0);
      setHistoryWeek((week) => week ?? data.currentGameweek);
      if (!pickGameweek) setPickGameweek(data.currentGameweek); // Default to current gameweek
    } catch (error) {
      console.error('Error loading pool data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [userId, poolId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const isPoolCreator = pool?.created_by === userId;

  // Pool name as the user typed it; the route param covers the first load.
  const displayName = pool?.name || poolName;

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

  const handleMakePick = async () => {
    // The confirm button only renders once a team is selected.
    if (!selectedTeam) return;
    const teamFullName = (teamId) => teams.find(t => t.id === teamId)?.name || teamShortName(teamId);

    try {
      // Find fixture for the selected team in the selected gameweek
      const fixture = fixtures.find(f => 
        (f.home_team_id === selectedTeam || f.away_team_id === selectedTeam) &&
        f.gameweek === pickGameweek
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
        // Update existing pick
        await apiService.updatePick(existingPick.id, {
          team_id: selectedTeam,
          fixture_id: fixture.id,
        });
        
        toast.success('Pick changed', { detail: `${teamFullName(selectedTeam)} for Gameweek ${pickGameweek}.` });
      } else {
        // Create new pick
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
    }
  };

  const getUsedTeamIds = () => {
    return userPicks.map(p => p.team_id);
  };

  // ---- Double weeks (points-only pools) ----
  const isPointsPool = pool?.has_lives === false;
  const weekPicksFor = (gw) => userPicks.filter(p => p.gameweek === gw).sort((a, b) => a.id - b.id);
  const isDoubleWeekOn = (gw) => (doubleWeeks.active_gameweeks || []).includes(gw);
  const fixtureStarted = (fixtureId) => {
    const f = fixtures.find(x => x.id === fixtureId);
    return !!f && new Date(f.kickoff_time) <= new Date();
  };
  const gameweekOpen = (gw) => fixtures.some(f => f.gameweek === gw && new Date(f.kickoff_time) > new Date());

  // Which existing pick a new selection replaces, or null to add a new pick.
  const getEditTarget = (gw) => {
    const weekPicks = weekPicksFor(gw);
    const maxPicks = isDoubleWeekOn(gw) ? 2 : 1;
    if (weekPicks.length < maxPicks) return null;
    return (
      weekPicks.find(p => p.id === editPickId) ||
      [...weekPicks].reverse().find(p => !fixtureStarted(p.fixture_id)) ||
      weekPicks[weekPicks.length - 1]
    );
  };

  const teamShortName = (teamId) => {
    const team = teams.find(t => t.id === teamId);
    return team?.short_name || team?.name || 'TBD';
  };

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
      ? [...weekPicks].reverse().find(p => !fixtureStarted(p.fixture_id))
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

  const renderHistoryPicks = (picks, teamStyle, align = 'flex-end') => {
    const realPicks = picks.filter(p => p.team_id);
    if (realPicks.length === 0) {
      return <Text style={styles.historyNoPick}>No pick</Text>;
    }
    return (
      <View style={{ flex: 1, alignItems: align, gap: 4 }}>
        {realPicks.map((pick) => (
          <View key={pick.id} style={{ flexDirection: 'row', alignItems: 'center' }}>
            {realPicks.length > 1 && <Ionicons name="flash" size={13} color={colors.warning} style={{ marginRight: 4 }} />}
            <Text style={[teamStyle, { flex: 0, flexShrink: 1, marginRight: 8 }]} numberOfLines={1}>{teams.find(t => t.id === pick.team_id)?.name || 'TBD'}</Text>
            <View style={[
              styles.historyResult,
              pick.result === 'WIN' && styles.historyResultWin,
              pick.result === 'DRAW' && styles.historyResultDraw,
              pick.result === 'LOSS' && styles.historyResultLoss,
            ]}>
              <Text style={styles.historyResultText}>
                {pick.result === 'WIN' ? 'W' : pick.result === 'DRAW' ? 'D' : pick.result === 'LOSS' ? 'L' : '-'}
              </Text>
            </View>
          </View>
        ))}
      </View>
    );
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

  const getDeadlineCountdown = () => {
    if (!earliestKickoff) {
      return 'No deadline';
    }
    
    const now = new Date();
    const deadline = new Date(earliestKickoff);
    const diff = deadline - now;
    
    if (diff <= 0) {
      return 'Games Started';
    }
    
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h`;
    }
    return `${hours}h ${minutes}m`;
  };

  const livesLeft = userStats?.lives_left || pool?.total_lives || 3;
  const usedTeamIds = getUsedTeamIds();
  
  // Calculate user's rank from leaderboard
  const userRank = leaderboard.findIndex(e => e.user_id === userId) + 1 || '-';

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle={colors.statusBar} backgroundColor={colors.background} />
        <ActivityIndicator size="large" color={colors.accent} />
        <Text style={styles.loadingText}>Loading pool...</Text>
      </View>
    );
  }

  const tabs = [
    { id: 'summary', label: 'Summary', icon: 'home' },
    { id: 'pick', label: 'Make Pick', icon: 'football' },
    { id: 'standings', label: 'Standings', icon: 'trophy' },
    { id: 'history', label: 'History', icon: 'time' },
    { id: 'info', label: 'Info', icon: 'information-circle' },
  ].filter((tab) => tab.id !== 'history' || FEATURES.historyTab);

  // Gameweeks the Summary picks card can step through (and, newest first,
  // the weeks a player's picks page lists).
  const firstGameweek = Math.min(pool?.start_gameweek || 1, currentGameweek || 1);
  const summaryWeek = historyWeek ?? currentGameweek;
  const playedGameweeks = currentGameweek
    ? [...Array(currentGameweek - firstGameweek + 1)].map((_, i) => currentGameweek - i)
    : [];

  return (
    <View style={styles.container}>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.surface} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={styles.headerTitle} numberOfLines={1}>{poolName || pool?.name}</Text>
          <Text style={styles.headerSubtitle}>Gameweek {currentGameweek}</Text>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.livesIndicator}>
            {pool?.has_lives === false ? (
              <>
                <Ionicons name="trophy" size={16} color={colors.accent} />
                <Text style={styles.livesText}>{userStats?.total_points || 0}</Text>
              </>
            ) : (
              <>
                <Ionicons name="heart" size={16} color={colors.heart} />
                <Text style={styles.livesText}>{livesLeft}</Text>
              </>
            )}
          </View>
        </View>
      </View>

      {/* Tab Bar */}
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabBarContent}>
          {tabs.map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabButton, activeTab === tab.id && styles.tabButtonActive]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Ionicons 
                name={tab.icon} 
                size={18} 
                color={activeTab === tab.id ? colors.textOnAccent : colors.textMuted} 
              />
              <Text style={[styles.tabText, activeTab === tab.id && styles.tabTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        {/* SUMMARY TAB */}
        {activeTab === 'summary' && (
          <>
            {/* Deadline Alert - only show if user hasn't made a pick */}
            {!hasCurrentPick && (() => {
              const gamesStarted = earliestKickoff && new Date(earliestKickoff) <= new Date();
              
              return gamesStarted ? (
                <View style={[styles.deadlineCard, styles.deadlineCardUrgent]}>
                  <View style={[styles.deadlineIcon, styles.deadlineIconUrgent]}>
                    <Ionicons name="warning" size={24} color={colors.error} />
                  </View>
                  <View style={styles.deadlineContent}>
                    <Text style={[styles.deadlineLabel, styles.deadlineLabelUrgent]}>Games Started</Text>
                    <Text style={[styles.deadlineTime, styles.deadlineTimeUrgent]}>
                      Some teams may be unavailable
                    </Text>
                  </View>
                  <TouchableOpacity 
                    style={[styles.deadlineButton, styles.deadlineButtonUrgent]}
                    onPress={() => setActiveTab('pick')}
                  >
                    <Text style={styles.deadlineButtonText}>Pick Now</Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.deadlineCard}>
                  <View style={styles.deadlineIcon}>
                    <Ionicons name="alarm" size={24} color={colors.warning} />
                  </View>
                  <View style={styles.deadlineContent}>
                    <Text style={styles.deadlineLabel}>Pick Deadline</Text>
                    <Text style={styles.deadlineTime}>{getDeadlineCountdown()}</Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.deadlineButton}
                    onPress={() => setActiveTab('pick')}
                  >
                    <Text style={styles.deadlineButtonText}>Make Pick</Text>
                  </TouchableOpacity>
                </View>
              );
            })()}

            {/* Stats Overview */}
            <View style={styles.statsGrid}>
              {pool?.has_lives === false ? (
                <View style={styles.statsCard}>
                  <Text style={styles.statsValue}>{userStats?.total_points || 0}</Text>
                  <Text style={styles.statsLabel}>Total Points</Text>
                </View>
              ) : (
                <View style={styles.statsCard}>
                  <View style={styles.livesDisplay}>
                    {[...Array(livesLeft)].map((_, i) => (
                      <Ionicons key={i} name="heart" size={20} color={colors.heart} />
                    ))}
                    {[...Array(Math.max(0, (pool?.total_lives || 3) - livesLeft))].map((_, i) => (
                      <Ionicons key={`e-${i}`} name="heart-outline" size={20} color={colors.heartEmpty} />
                    ))}
                  </View>
                  <Text style={styles.statsLabel}>Lives Remaining</Text>
                </View>
              )}
              <View style={styles.statsCard}>
                <Text style={styles.statsValue}>#{userRank}</Text>
                <Text style={styles.statsLabel}>Your Rank</Text>
              </View>
              <View style={styles.statsCard}>
                <Text style={styles.statsValue}>{userPicks.length}</Text>
                <Text style={styles.statsLabel}>Picks Made</Text>
              </View>
              <View style={styles.statsCard}>
                <Text style={styles.statsValue}>{leaderboard.length}</Text>
                <Text style={styles.statsLabel}>Players</Text>
              </View>
            </View>

            {/* Picks for This Week - All Pool Members */}
            <View style={styles.recentPickCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>
                  {summaryWeek === currentGameweek ? 'Picks This Week' : 'Picks'}
                </Text>
                <View style={styles.summaryWeekSelector}>
                  <TouchableOpacity
                    style={styles.weekButton}
                    onPress={() => setHistoryWeek(Math.max(firstGameweek, summaryWeek - 1))}
                    disabled={summaryWeek <= firstGameweek}
                  >
                    <Ionicons name="chevron-back" size={18} color={summaryWeek <= firstGameweek ? colors.textMuted : colors.textPrimary} />
                  </TouchableOpacity>
                  <Text style={styles.cardSubtitle}>GW{summaryWeek}</Text>
                  <TouchableOpacity
                    style={styles.weekButton}
                    onPress={() => setHistoryWeek(Math.min(currentGameweek, summaryWeek + 1))}
                    disabled={summaryWeek >= currentGameweek}
                  >
                    <Ionicons name="chevron-forward" size={18} color={summaryWeek >= currentGameweek ? colors.textMuted : colors.textPrimary} />
                  </TouchableOpacity>
                </View>
              </View>
              {leaderboard.map((entry) => {
                const memberPicks = allPoolPicks.filter(p => p.user_id === entry.user_id && p.gameweek === summaryWeek && p.team_id);
                const isCurrentUser = entry.user_id === userId;
                
                return (
                  <View key={entry.user_id} style={[styles.weekPickRow, isCurrentUser && styles.weekPickRowHighlight]}>
                    <View style={styles.weekPickUser}>
                      <View style={[styles.weekPickAvatar, isCurrentUser && styles.weekPickAvatarHighlight]}>
                        <Text style={[styles.weekPickAvatarText, isCurrentUser && styles.weekPickAvatarTextHighlight]}>
                          {entry.username[0].toUpperCase()}
                        </Text>
                      </View>
                      <Text style={[styles.weekPickUsername, isCurrentUser && styles.weekPickUsernameHighlight]}>
                        {isCurrentUser ? 'You' : entry.username}
                      </Text>
                    </View>
                    {memberPicks.length > 0 ? (
                      <View style={styles.weekPickBadges}>
                        {memberPicks.length > 1 && (
                          <Ionicons name="flash" size={14} color={colors.warning} />
                        )}
                        {memberPicks.map((memberPick) => {
                          const pickResult = memberPick.result?.toUpperCase();
                          return (
                            <View key={memberPick.id} style={[
                              styles.weekPickTeamBadge,
                              pickResult === 'WIN' && styles.weekPickTeamBadgeWin,
                              pickResult === 'DRAW' && styles.weekPickTeamBadgeDraw,
                              pickResult === 'LOSS' && styles.weekPickTeamBadgeLoss,
                            ]}>
                              <Text style={[
                                styles.weekPickTeamText,
                                pickResult === 'WIN' && styles.weekPickTeamTextWin,
                                pickResult === 'DRAW' && styles.weekPickTeamTextDraw,
                                pickResult === 'LOSS' && styles.weekPickTeamTextLoss,
                              ]}>
                                {teamShortName(memberPick.team_id)}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    ) : (
                      <Text style={styles.weekPickNoPick}>No pick</Text>
                    )}
                  </View>
                );
              })}
            </View>
          </>
        )}

        {/* MAKE PICK TAB */}
        {activeTab === 'pick' && (
          <>
            <View style={styles.pickHeader}>
              <Text style={styles.pickTitle}>Select Your Team</Text>
              <Text style={styles.pickSubtitle}>
                Choose wisely - you can only pick each team {pool?.max_picks_per_team || 2} times
              </Text>
            </View>

            {/* Gameweek Selector */}
            <View style={styles.weekSelectorContainer}>
              <View style={styles.weekSelector}>
                <TouchableOpacity 
                  style={styles.weekButton}
                  onPress={() => { setPickGameweek(Math.max(currentGameweek, pickGameweek - 1)); setEditPickId(null); }}
                  disabled={pickGameweek <= currentGameweek}
                >
                  <Ionicons name="chevron-back" size={20} color={pickGameweek <= currentGameweek ? colors.textMuted : colors.textPrimary} />
                </TouchableOpacity>
                <View style={{ alignItems: 'center' }}>
                  <Text style={styles.weekText}>Gameweek {pickGameweek}</Text>
                  {pickGameweek === currentGameweek && (
                    <Text style={{ color: colors.success, fontSize: 11 }}>Current</Text>
                  )}
                  {pickGameweek > currentGameweek && (
                    <Text style={{ color: colors.info, fontSize: 11 }}>Future</Text>
                  )}
                </View>
                <TouchableOpacity 
                  style={styles.weekButton}
                  onPress={() => { setPickGameweek(Math.min(38, pickGameweek + 1)); setEditPickId(null); }}
                >
                  <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
                </TouchableOpacity>
              </View>
            </View>

            {/* Double Week (points-only pools) */}
            {isPointsPool && doubleWeeks.allowance > 0 && (() => {
              const doubleOn = isDoubleWeekOn(pickGameweek);
              const weekPicks = weekPicksFor(pickGameweek);
              const open = gameweekOpen(pickGameweek);
              if (!doubleOn && !open) return null;
              const target = getEditTarget(pickGameweek);

              return (
                <View style={[styles.doubleWeekCard, doubleOn && styles.doubleWeekCardActive]}>
                  <View style={styles.doubleWeekRow}>
                    <Ionicons name="flash" size={22} color={colors.warning} />
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.doubleWeekTitle}>
                        {doubleOn ? 'Double Week on' : 'Double Week'}
                      </Text>
                      <Text style={styles.doubleWeekSub}>
                        {doubleOn
                          ? (weekPicks.length < 2
                            ? 'Pick a second team from a different match'
                            : 'Both picks count this gameweek')
                          : `Pick two teams this gameweek · ${doubleWeeks.remaining} of ${doubleWeeks.allowance} left`}
                      </Text>
                    </View>
                    {doubleOn ? (
                      open && (
                        <TouchableOpacity style={styles.doubleWeekButtonOutline} onPress={handleDeactivateDoubleWeek}>
                          <Text style={styles.doubleWeekButtonOutlineText}>Turn off</Text>
                        </TouchableOpacity>
                      )
                    ) : (
                      <TouchableOpacity
                        style={[styles.doubleWeekButton, doubleWeeks.remaining <= 0 && styles.doubleWeekButtonDisabled]}
                        onPress={handleActivateDoubleWeek}
                        disabled={doubleWeeks.remaining <= 0}
                      >
                        <Text style={styles.doubleWeekButtonText}>
                          {doubleWeeks.remaining > 0 ? 'Play' : 'None left'}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  {/* With both picks made, choose which one a new selection replaces */}
                  {doubleOn && weekPicks.length === 2 && (
                    <View style={styles.doubleWeekChips}>
                      <Text style={styles.doubleWeekSub}>Change:</Text>
                      {weekPicks.map((p) => {
                        const started = fixtureStarted(p.fixture_id);
                        const active = target?.id === p.id;
                        return (
                          <TouchableOpacity
                            key={p.id}
                            style={[styles.doubleWeekChip, active && styles.doubleWeekChipActive, started && { opacity: 0.5 }]}
                            onPress={() => { setEditPickId(p.id); setSelectedTeam(null); }}
                            disabled={started}
                          >
                            <Text style={[styles.doubleWeekChipText, active && styles.doubleWeekChipTextActive]}>
                              {teamShortName(p.team_id)}{started ? ' (started)' : ''}
                            </Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}
                </View>
              );
            })()}

            {/* Teams Grid */}
            {(() => {
              // The pick a selection would replace (null = adding a new pick).
              // Editing is locked once that pick's match has started.
              const weekPicks = weekPicksFor(pickGameweek);
              const existingPick = getEditTarget(pickGameweek);
              const currentPickStarted = existingPick ? fixtureStarted(existingPick.fixture_id) : false;
              // Adding a second pick: it must come from a different match.
              const takenFixtureIds = existingPick ? [] : weekPicks.map(p => p.fixture_id);
              
              return (
                <View style={styles.teamsGrid}>
                  {teams.map((team) => {
                    const isSelected = selectedTeam === team.id;
                    const isUsed = usedTeamIds.includes(team.id);
                    const usedCount = usedTeamIds.filter(id => id === team.id).length;
                    const isMaxed = usedCount >= (pool?.max_picks_per_team || 2);
                    
                    // Check if this is one of the user's picks for this gameweek
                    const isUserPick = weekPicks.some(p => p.team_id === team.id);
                    
                    // Find fixture for this team in the selected gameweek
                    const gameweekFixture = fixtures.find(f => 
                      (f.home_team_id === team.id || f.away_team_id === team.id) &&
                      f.gameweek === pickGameweek
                    );
                    
                    // Check if match has already started
                    const matchStarted = gameweekFixture && new Date(gameweekFixture.kickoff_time) <= new Date();
                    
                    // Build match display string for selected gameweek
                    let matchDisplay = 'No match this week';
                    if (gameweekFixture) {
                      const homeTeam = teams.find(t => t.id === gameweekFixture.home_team_id);
                      const awayTeam = teams.find(t => t.id === gameweekFixture.away_team_id);
                      const homeShort = homeTeam?.short_name || homeTeam?.name?.substring(0, 3) || 'TBD';
                      const awayShort = awayTeam?.short_name || awayTeam?.name?.substring(0, 3) || 'TBD';
                      matchDisplay = `${homeShort} vs ${awayShort}`;
                    }
                    
                    // Determine if team is disabled:
                    // - maxed out picks for this team
                    // - no fixture this week
                    // - this team's match has started
                    // - user's current pick's match has started (can't edit anymore)
                    // - this is the user's current pick (no point selecting same team)
                    // - a second double week pick in the same match as the first
                    const sameMatchAsPick = !!gameweekFixture && takenFixtureIds.includes(gameweekFixture.id);
                    const isDisabled = isMaxed || !gameweekFixture || matchStarted || (currentPickStarted && !isUserPick) || isUserPick || sameMatchAsPick;
                    
                    return (
                      <TouchableOpacity
                        key={team.id}
                        style={[
                          styles.teamCard,
                          isSelected && styles.teamCardSelected,
                          isUserPick && styles.teamCardUserPick,
                          isDisabled && !isUserPick && styles.teamCardDisabled,
                        ]}
                        onPress={() => !isDisabled && !currentPickStarted && setSelectedTeam(isSelected ? null : team.id)}
                        disabled={isDisabled || currentPickStarted}
                        activeOpacity={0.7}
                      >
                        {/* Match Started ribbon banner */}
                        {matchStarted && !isMaxed && !isUserPick && (
                          <View style={styles.matchStartedBanner} pointerEvents="none">
                            <View style={styles.matchStartedRibbon}>
                              <Text style={styles.matchStartedText}>STARTED</Text>
                            </View>
                          </View>
                        )}
                        {/* User's Pick indicator */}
                        {isUserPick && (
                          <View style={styles.userPickBadge}>
                            <Text style={styles.userPickBadgeText}>YOUR PICK</Text>
                          </View>
                        )}
                        <Image
                          source={{ uri: team.logo }}
                          style={styles.teamLogo}
                          resizeMode="contain"
                        />
                        <Text style={styles.teamName} numberOfLines={1}>{team.name}</Text>
                        <Text style={styles.teamFixture} numberOfLines={1}>{matchDisplay}</Text>
                        {usedCount > 0 && (
                          <View style={[styles.usedCountBadge, isMaxed && styles.usedCountBadgeMaxed]}>
                            <Text style={[styles.usedCountText, isMaxed && styles.usedCountTextMaxed]}>
                              {usedCount}/{pool?.max_picks_per_team || 2}
                            </Text>
                          </View>
                        )}
                        {isSelected && (
                          <View style={styles.selectedIndicator}>
                            <Ionicons name="checkmark-circle" size={16} color={colors.accent} />
                          </View>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              );
            })()}

            {/* Confirm Button */}
            {selectedTeam && (() => {
              const isEditMode = !!getEditTarget(pickGameweek);
              const isSecondPick = !isEditMode && weekPicksFor(pickGameweek).length > 0;
              const teamName = teams.find(t => t.id === selectedTeam)?.name;
              const firstTeamName = isSecondPick
                ? teams.find(t => t.id === weekPicksFor(pickGameweek)[0]?.team_id)?.name
                : null;
              
              return (
                <View style={styles.confirmContainer}>
                  <TouchableOpacity 
                    style={[styles.confirmButton, isEditMode && styles.confirmButtonEdit]} 
                    onPress={handleMakePick}
                    accessibilityRole="button"
                  >
                    <View style={styles.confirmButtonContent}>
                      {isSecondPick && <Icon name="doubleWeek" size="sm" weight="fill" color={colors.textOnAccent} />}
                      <Text style={styles.confirmButtonText}>
                        {isEditMode
                          ? `Change pick to ${teamName}`
                          : isSecondPick
                            ? `Confirm picks: ${firstTeamName} and ${teamName}`
                            : `Confirm pick: ${teamName}`
                        }
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              );
            })()}
          </>
        )}

        {/* STANDINGS TAB */}
        {activeTab === 'standings' && (
          <>
            <View style={styles.historyFilterRow}>
              {[
                { id: 'players', label: 'Players', icon: 'person' },
                { id: 'teams', label: 'Teams', icon: 'shield' },
              ].map((view) => (
                <TouchableOpacity
                  key={view.id}
                  style={[styles.historyFilterButton, standingsView === view.id && styles.historyFilterButtonActive]}
                  onPress={() => setStandingsView(view.id)}
                >
                  <Ionicons name={view.icon} size={16} color={standingsView === view.id ? colors.textOnAccent : colors.textMuted} />
                  <Text style={[styles.historyFilterText, standingsView === view.id && styles.historyFilterTextActive]}>
                    {view.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {standingsView === 'players' && (
            <>
            <View style={styles.standingsHeader}>
              <Text style={styles.standingsTitle}>Pool Standings</Text>
              <Text style={styles.standingsSubtitle}>{leaderboard.length} players · tap a player to see their picks · missed weeks count as L</Text>
            </View>

            {/* League table - one card, P/W/D/L like a football table */}
            <View style={styles.tableCard}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.tableHeaderText, styles.tableRankCell]}>#</Text>
                <Text style={[styles.tableHeaderText, styles.tablePlayerCell]}>Player</Text>
                <Text style={[styles.tableHeaderText, styles.tableStatCell]}>P</Text>
                <Text style={[styles.tableHeaderText, styles.tableStatCell]}>W</Text>
                <Text style={[styles.tableHeaderText, styles.tableStatCell]}>D</Text>
                <Text style={[styles.tableHeaderText, styles.tableStatCell]}>L</Text>
                <Text style={[styles.tableHeaderText, styles.tableWideCell]}>GD</Text>
                <Text style={[styles.tableHeaderText, styles.tableWideCell]}>Pts</Text>
                {pool?.has_lives !== false && (
                  <Ionicons name="heart" size={14} color={colors.textMuted} style={styles.tableLivesCell} />
                )}
                <View style={styles.tableChevronCell} />
              </View>

              {leaderboard.map((entry, index) => {
                const isCurrentUser = entry.user_id === userId;
                // Scored picks only. A missed week (NP) counts as a loss -
                // it costs a life / scores nothing, just like losing.
                const results = allPoolPicks
                  .filter(p => p.user_id === entry.user_id && p.result)
                  .map(p => p.result.toUpperCase());
                const wins = results.filter(r => r === 'WIN').length;
                const draws = results.filter(r => r === 'DRAW').length;
                const losses = results.filter(r => r === 'LOSS' || r === 'NP').length;
                return (
                  <TouchableOpacity
                    key={entry.user_id}
                    style={[styles.tableRow, index > 0 && styles.tableRowDivider, isCurrentUser && styles.tableRowHighlight]}
                    onPress={() => navigation.navigate('PlayerPicks', {
                      username: entry.username,
                      isCurrentUser,
                      totalPoints: entry.total_points || 0,
                      goalDifference: entry.goal_difference,
                      livesLeft: pool?.has_lives !== false ? (entry.lives_left || 0) : null,
                      gameweeks: playedGameweeks,
                      picks: allPoolPicks
                        .filter(p => p.user_id === entry.user_id && p.team_id)
                        .map(p => {
                          const fixture = fixtures.find(f => f.id === p.fixture_id);
                          const isHome = fixture ? fixture.home_team_id === p.team_id : null;
                          const opponentId = fixture ? (isHome ? fixture.away_team_id : fixture.home_team_id) : null;
                          const hasScore = p.home_score !== null && p.home_score !== undefined;
                          return {
                            id: p.id,
                            gameweek: p.gameweek,
                            result: p.result?.toUpperCase(),
                            points: p.points,
                            teamName: teams.find(t => t.id === p.team_id)?.name || 'TBD',
                            opponentName: teams.find(t => t.id === opponentId)?.name || null,
                            isHome,
                            teamGoals: hasScore ? (isHome ? p.home_score : p.away_score) : null,
                            opponentGoals: hasScore ? (isHome ? p.away_score : p.home_score) : null,
                          };
                        }),
                    })}
                    activeOpacity={0.7}
                  >
                    <View style={styles.tableRankCell}>
                      <View style={[
                        styles.tableRankBadge,
                        index === 0 && styles.standingsRankGold,
                        index === 1 && styles.standingsRankSilver,
                        index === 2 && styles.standingsRankBronze,
                      ]}>
                        <Text style={styles.tableRankText}>{index + 1}</Text>
                      </View>
                    </View>
                    <Text
                      style={[styles.tableCellText, styles.tablePlayerCell, styles.tablePlayerName, isCurrentUser && styles.standingsNameHighlight]}
                      numberOfLines={1}
                    >
                      {entry.username}
                    </Text>
                    <Text style={[styles.tableCellText, styles.tableStatCell]}>{results.length}</Text>
                    <Text style={[styles.tableCellText, styles.tableStatCell]}>{wins}</Text>
                    <Text style={[styles.tableCellText, styles.tableStatCell]}>{draws}</Text>
                    <Text style={[styles.tableCellText, styles.tableStatCell]}>{losses}</Text>
                    <Text style={[styles.tableCellText, styles.tableWideCell, styles.tableMutedText]}>
                      {formatGoalDifference(entry.goal_difference)}
                    </Text>
                    <Text style={[styles.tableCellText, styles.tableWideCell, styles.tablePointsText]}>
                      {entry.total_points || 0}
                    </Text>
                    {pool?.has_lives !== false && (
                      <Text style={[styles.tableCellText, styles.tableLivesCell, (entry.lives_left || 0) === 0 && styles.tableMutedText]}>
                        {entry.lives_left || 0}
                      </Text>
                    )}
                    <Ionicons name="chevron-forward" size={14} color={colors.textMuted} style={styles.tableChevronCell} />
                  </TouchableOpacity>
                );
              })}
            </View>
            </>
            )}

            {/* Teams view - points players earned picking each team */}
            {standingsView === 'teams' && (
            <>
            <View style={styles.standingsHeader}>
              <Text style={styles.standingsTitle}>Team Leaderboard</Text>
              <Text style={styles.standingsSubtitle}>Points players earned picking each team · tap a team to see who picked them</Text>
            </View>

            {teamLeaderboard.length === 0 ? (
              <Text style={styles.historySubtitle}>No team data yet</Text>
            ) : (
            <View style={styles.tableCard}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.tableHeaderText, styles.tableRankCell]}>#</Text>
                <Text style={[styles.tableHeaderText, styles.tablePlayerCell]}>Team</Text>
                <Text style={[styles.tableHeaderText, styles.tableStatCell]}>P</Text>
                <Text style={[styles.tableHeaderText, styles.tableStatCell]}>W</Text>
                <Text style={[styles.tableHeaderText, styles.tableStatCell]}>D</Text>
                <Text style={[styles.tableHeaderText, styles.tableStatCell]}>L</Text>
                <Text style={[styles.tableHeaderText, styles.tableWideCell]}>GD</Text>
                <Text style={[styles.tableHeaderText, styles.tableWideCell]}>Pts</Text>
                <View style={styles.tableChevronCell} />
              </View>

              {teamLeaderboard.map((team, index) => (
                <TouchableOpacity
                  key={team.team_id}
                  style={[styles.tableRow, index > 0 && styles.tableRowDivider]}
                  onPress={() => navigation.navigate('TeamPicks', {
                    poolId,
                    userId,
                    teamId: team.team_id,
                    teamName: team.team_name,
                    teamLogo: team.logo,
                  })}
                  activeOpacity={0.7}
                >
                  <View style={styles.tableRankCell}>
                    <View style={[
                      styles.tableRankBadge,
                      team.total_points > 0 && team.rank === 1 && styles.standingsRankGold,
                      team.total_points > 0 && team.rank === 2 && styles.standingsRankSilver,
                      team.total_points > 0 && team.rank === 3 && styles.standingsRankBronze,
                    ]}>
                      <Text style={styles.tableRankText}>{team.rank}</Text>
                    </View>
                  </View>
                  <View style={[styles.tablePlayerCell, styles.teamRowInfo, { gap: 6 }]}>
                    {team.logo ? (
                      <Image source={{ uri: team.logo }} style={styles.tableTeamLogo} resizeMode="contain" />
                    ) : null}
                    <Text style={[styles.tableCellText, styles.tablePlayerName, { flexShrink: 1, textAlign: 'left' }]} numberOfLines={1}>
                      {team.team_name}
                    </Text>
                  </View>
                  <Text style={[styles.tableCellText, styles.tableStatCell]}>{team.wins + team.draws + team.losses}</Text>
                  <Text style={[styles.tableCellText, styles.tableStatCell]}>{team.wins}</Text>
                  <Text style={[styles.tableCellText, styles.tableStatCell]}>{team.draws}</Text>
                  <Text style={[styles.tableCellText, styles.tableStatCell]}>{team.losses}</Text>
                  <Text style={[styles.tableCellText, styles.tableWideCell, styles.tableMutedText]}>
                    {formatGoalDifference(team.goal_difference)}
                  </Text>
                  <Text style={[styles.tableCellText, styles.tableWideCell, styles.tablePointsText]}>
                    {team.total_points}
                  </Text>
                  <Ionicons name="chevron-forward" size={14} color={colors.textMuted} style={styles.tableChevronCell} />
                </TouchableOpacity>
              ))}
            </View>
            )}
            </>
            )}
          </>
        )}

        {/* HISTORY TAB */}
        {activeTab === 'history' && (
          <>
            <View style={styles.historyHeader}>
              <Text style={styles.historyTitle}>Pick History</Text>
            </View>

            {/* Filter Toggle */}
            <View style={styles.historyFilterRow}>
              <TouchableOpacity
                style={[styles.historyFilterButton, historyFilter === 'week' && styles.historyFilterButtonActive]}
                onPress={() => { setHistoryFilter('week'); setSelectedHistoryUser(null); }}
              >
                <Ionicons name="calendar" size={16} color={historyFilter === 'week' ? colors.textOnAccent : colors.textMuted} />
                <Text style={[styles.historyFilterText, historyFilter === 'week' && styles.historyFilterTextActive]}>
                  By Week
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.historyFilterButton, historyFilter === 'user' && styles.historyFilterButtonActive]}
                onPress={() => setHistoryFilter('user')}
              >
                <Ionicons name="person" size={16} color={historyFilter === 'user' ? colors.textOnAccent : colors.textMuted} />
                <Text style={[styles.historyFilterText, historyFilter === 'user' && styles.historyFilterTextActive]}>
                  By Player
                </Text>
              </TouchableOpacity>
            </View>

            {/* Week Selector (when filter is 'week') */}
            {historyFilter === 'week' && (
              <>
                <View style={styles.weekSelectorContainer}>
                  <View style={styles.weekSelector}>
                    <TouchableOpacity 
                      style={styles.weekButton}
                      onPress={() => setHistoryWeek(Math.max(1, historyWeek - 1))}
                    >
                      <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
                    </TouchableOpacity>
                    <Text style={styles.weekText}>Gameweek {historyWeek}</Text>
                    <TouchableOpacity 
                      style={styles.weekButton}
                      onPress={() => setHistoryWeek(Math.min(currentGameweek, historyWeek + 1))}
                    >
                      <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Week's picks */}
                {leaderboard.map((entry) => {
                  const picks = allPoolPicks.filter(p => p.user_id === entry.user_id && p.gameweek === historyWeek);

                  return (
                    <View key={entry.user_id} style={styles.historyRow}>
                      <View style={styles.historyUser}>
                        <View style={styles.historyAvatar}>
                          <Text style={styles.historyAvatarText}>
                            {entry.username[0].toUpperCase()}
                          </Text>
                        </View>
                        <Text style={styles.historyUsername}>{entry.username}</Text>
                      </View>
                      {renderHistoryPicks(picks, styles.historyTeam)}
                    </View>
                  );
                })}
              </>
            )}

            {/* User Selector (when filter is 'user') */}
            {historyFilter === 'user' && !selectedHistoryUser && (
              <>
                <Text style={styles.historySubtitle}>Select a player to view their pick history</Text>
                {leaderboard.map((entry) => (
                  <TouchableOpacity
                    key={entry.user_id}
                    style={styles.historyUserSelect}
                    onPress={() => setSelectedHistoryUser(entry)}
                  >
                    <View style={styles.historyAvatar}>
                      <Text style={styles.historyAvatarText}>
                        {entry.username[0].toUpperCase()}
                      </Text>
                    </View>
                    <View style={styles.historyUserSelectInfo}>
                      <Text style={styles.historyUsername}>{entry.username}</Text>
                      <Text style={styles.historyUserSelectSub}>
                        {entry.total_points || 0} pts{pool?.has_lives !== false ? `, ${entry.lives_left || 0} lives` : ''}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                  </TouchableOpacity>
                ))}
              </>
            )}

            {/* User's Full History (when a user is selected) */}
            {historyFilter === 'user' && selectedHistoryUser && (
              <>
                <TouchableOpacity 
                  style={styles.historyBackButton}
                  onPress={() => setSelectedHistoryUser(null)}
                >
                  <Ionicons name="arrow-back" size={18} color={colors.accent} />
                  <Text style={styles.historyBackText}>Back to players</Text>
                </TouchableOpacity>

                <View style={styles.historyUserHeader}>
                  <View style={styles.historyAvatarLarge}>
                    <Text style={styles.historyAvatarLargeText}>
                      {selectedHistoryUser.username[0].toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.historyUserName}>{selectedHistoryUser.username}</Text>
                  <Text style={styles.historyUserStats}>
                    {selectedHistoryUser.total_points || 0} pts{pool?.has_lives !== false ? `, ${selectedHistoryUser.lives_left || 0} lives` : ''}
                  </Text>
                </View>

                {/* All picks for this user */}
                {[...Array(currentGameweek)].map((_, i) => {
                  const gw = currentGameweek - i;
                  const picks = allPoolPicks.filter(p => p.user_id === selectedHistoryUser.user_id && p.gameweek === gw);

                  return (
                    <View key={gw} style={styles.historyWeekRow}>
                      <View style={styles.historyWeekBadge}>
                        <Text style={styles.historyWeekBadgeText}>GW{gw}</Text>
                      </View>
                      {renderHistoryPicks(picks, styles.historyWeekTeam, 'flex-start')}
                    </View>
                  );
                })}
              </>
            )}
          </>
        )}

        {/* INFO TAB */}
        {activeTab === 'info' && (
          <>
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Pool Rules</Text>
              <View style={styles.infoRow}>
                <Ionicons name="heart" size={18} color={colors.heart} />
                <Text style={styles.infoText}>Starting Lives: {pool?.total_lives || 3}</Text>
              </View>
              <View style={styles.infoRow}>
                <Ionicons name="repeat" size={18} color={colors.accent} />
                <Text style={styles.infoText}>Max picks per team: {pool?.max_picks_per_team || 2}</Text>
              </View>
              {isPointsPool && (
                <View style={styles.infoRow}>
                  <Ionicons name="flash" size={18} color={colors.warning} />
                  <Text style={styles.infoText}>
                    {pool?.double_weeks
                      ? `Double weeks: ${pool.double_weeks} per player (${doubleWeeks.remaining} left for you)`
                      : 'Double weeks: off'}
                  </Text>
                </View>
              )}
              <View style={styles.infoRow}>
                <Ionicons name="people" size={18} color={colors.info} />
                <Text style={styles.infoText}>Players: {leaderboard.length}</Text>
              </View>
            </View>

            {isPoolCreator && isPointsPool && adminDoubleWeeks !== null && (
              <View style={styles.infoCard}>
                <Text style={styles.infoTitle}>Double Weeks</Text>
                <Text style={styles.infoSubtitle}>
                  Let every player pick two teams in a gameweek and score both. Set to 0 to switch off - weeks already played stay scored. To give one player their own number, use the edit button next to them in Pool Members.
                </Text>
                <View style={styles.doubleWeekRow}>
                  <TouchableOpacity
                    style={styles.counterButton}
                    onPress={() => setAdminDoubleWeeks(Math.max(0, adminDoubleWeeks - 1))}
                  >
                    <Ionicons name="remove" size={20} color={colors.textPrimary} />
                  </TouchableOpacity>
                  <Text style={styles.counterValue}>{adminDoubleWeeks}</Text>
                  <TouchableOpacity
                    style={styles.counterButton}
                    onPress={() => setAdminDoubleWeeks(Math.min(5, adminDoubleWeeks + 1))}
                  >
                    <Ionicons name="add" size={20} color={colors.textPrimary} />
                  </TouchableOpacity>
                  <View style={{ flex: 1 }} />
                  <TouchableOpacity
                    style={[styles.doubleWeekButton, adminDoubleWeeks === (pool?.double_weeks ?? 0) && styles.doubleWeekButtonDisabled]}
                    onPress={handleSaveDoubleWeekAllowance}
                    disabled={adminDoubleWeeks === (pool?.double_weeks ?? 0)}
                  >
                    <Text style={styles.doubleWeekButtonText}>Save</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Session Code</Text>
              <Text style={styles.infoSubtitle}>Share this code to invite friends</Text>
              <View style={styles.sessionCodeContainer}>
                <Text style={styles.sessionCode}>{pool?.session_code || '------'}</Text>
                <TouchableOpacity 
                  style={styles.copyButton}
                  accessibilityRole="button"
                  accessibilityLabel="Copy invite code"
                  onPress={async () => {
                    if (pool?.session_code) {
                      await Clipboard.setStringAsync(pool.session_code);
                      toast.success('Code copied');
                    }
                  }}
                >
                  <Ionicons name="copy" size={20} color={colors.accent} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Pool Members</Text>
              {leaderboard.map((entry) => (
                <View key={entry.user_id} style={styles.memberRow}>
                  <View style={styles.memberAvatar}>
                    <Text style={styles.memberAvatarText}>
                      {entry.username[0].toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.memberName}>{entry.username}</Text>
                  {entry.user_id === pool?.created_by && (
                    <View style={styles.creatorBadge}>
                      <Text style={styles.creatorBadgeText}>Creator</Text>
                    </View>
                  )}
                  {isPoolCreator && (
                    <TouchableOpacity
                      style={{ marginLeft: 10, padding: 4 }}
                      onPress={() => navigation.navigate('AdminEditPicks', {
                        poolId,
                        targetUserId: entry.user_id,
                        targetUsername: entry.username,
                      })}
                    >
                      <Ionicons name="create-outline" size={20} color={colors.accent} />
                    </TouchableOpacity>
                  )}
                </View>
              ))}
            </View>

            {/* Pool Actions */}
            <View style={styles.infoCard}>
              <Text style={styles.infoTitle}>Pool Actions</Text>
              <View style={styles.poolActionsContainer}>
                {isPoolCreator ? (
                  <TouchableOpacity style={styles.deleteButton} onPress={handleDeletePool}>
                    <Ionicons name="trash" size={20} color={colors.error} />
                    <Text style={styles.deleteButtonText}>Delete Pool</Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity style={styles.leaveButton} onPress={handleLeavePool}>
                    <Ionicons name="exit" size={20} color={colors.warning} />
                    <Text style={styles.leaveButtonText}>Leave Pool</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </>
        )}

        {/* Bottom spacing */}
        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}
