// The old History tab, hidden behind FEATURES.historyTab (off). Its "by
// week" view now lives in Summary's picks list and "by player" in Table
// (tap a row). Moved here unchanged from PoolDetailScreen when the pool
// screens were rebuilt, so the flag can still bring it back; it keeps the
// pre-redesign styles.
import { View, Text, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/colors';
import { createStyles } from '../styles/PoolDetailScreen.styles';

export default function HistoryTab({ pool, leaderboard, allPoolPicks, teams, currentGameweek, historyWeek, setHistoryWeek }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  const [historyFilter, setHistoryFilter] = useState('week'); // 'week' or 'user'
  const [selectedHistoryUser, setSelectedHistoryUser] = useState(null);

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

  return (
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
  );
}
