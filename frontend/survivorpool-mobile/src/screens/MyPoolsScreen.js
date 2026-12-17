// My pools (tab root). Rebuilt on the design system (Michael, 2026-12-17):
// a large title and one list of pools instead of the old cards. Each row:
// the pool's format icon, its name, "2 lives left, 3rd" / "12 points, 1st",
// the pick deadline while a pick is needed, and a Pick needed / Picked pill.
// Pools whose season has ended live in Profile > Archived pools.
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import apiService from '../api/apiService';
import { describeError } from '../api/errors';
import EmptyState from '../components/EmptyState';
import ListGroup from '../components/ListGroup';
import ListRow from '../components/ListRow';
import Pill from '../components/Pill';
import ScreenHeader from '../components/ScreenHeader';
import Skeleton from '../components/Skeleton';
import { useTheme, makeStyles } from '../theme';
import { pickDeadline, pickUrgent, poolStatus, poolSubtitle } from '../utils/myPools';

// Pick needed is amber inside the last 24 hours, otherwise neutral; Picked
// is quiet (design review, 2026-12-17).
const pillFor = (status, urgent) =>
  status === 'pickNeeded'
    ? { tone: urgent ? 'warning' : 'neutral', icon: 'pickNeeded', label: 'Pick needed' }
    : status === 'picked'
      ? { tone: 'neutral', icon: 'picked', label: 'Picked' }
      : null;

export default function MyPoolsScreen({ route, navigation }) {
  const { userId } = route.params;
  const styles = useStyles();
  const { colors } = useTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pools, setPools] = useState([]);
  const [loadError, setLoadError] = useState(null);

  const loadData = useCallback(
    async (pull = false) => {
      if (pull) setRefreshing(true);
      try {
        const userPools = await apiService.getUserPoolsWithDetails(userId);
        // Pools whose season has ended (or, for a lives pool, is already
        // decided) move to the archive in the Profile tab.
        setPools(userPools.filter((pool) => pool.is_active !== false));
        setLoadError(null);
        // Look up each pool's league now so its colours show on the first frame.
        [...new Set(userPools.map((p) => p.competition_id).filter(Boolean))].forEach((id) =>
          apiService.getLeagueId(id).catch(() => {})
        );
      } catch (error) {
        setLoadError(describeError(error));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Refresh on return (after making a pick, creating or joining a pool).
  useFocusEffect(
    useCallback(() => {
      if (!loading) loadData();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loading])
  );

  const now = new Date();
  let body;
  if (loading) {
    body = (
      <Skeleton.Group>
        <ListGroup>
          <Skeleton.Row titleWidth={140} subtitleWidth={100} trailingWidth={80} trailingHeight={24} />
          <Skeleton.Row titleWidth={120} subtitleWidth={90} trailingWidth={80} trailingHeight={24} />
          <Skeleton.Row titleWidth={160} subtitleWidth={110} trailingWidth={80} trailingHeight={24} divider={false} />
        </ListGroup>
      </Skeleton.Group>
    );
  } else if (loadError && pools.length === 0) {
    body = (
      <EmptyState
        variant={loadError.kind === 'offline' ? 'offline' : 'error'}
        title="Couldn’t load your pools"
        body={loadError.message}
        onRetry={() => loadData(true)}
        retrying={refreshing}
      />
    );
  } else if (pools.length === 0) {
    body = (
      <EmptyState
        variant="screen"
        icon="tabPools"
        title="No pools yet"
        body="Join a friend’s pool with an invite code, or create your own."
        action={{ label: 'Join a pool', onPress: () => navigation.navigate('JoinPool', { userId }) }}
        secondaryAction={{ label: 'Create a pool', onPress: () => navigation.navigate('CreatePoolCompetition', { userId }) }}
      />
    );
  } else {
    body = (
      <ListGroup>
        {pools.map((pool) => {
          const status = poolStatus(pool, now);
          const pill = pillFor(status, pickUrgent(pool, now));
          const subtitle = [poolSubtitle(pool), status === 'pickNeeded' ? pickDeadline(pool) : null]
            .filter(Boolean)
            .join('\n');
          return (
            <ListRow
              key={pool.pool_id || pool.id}
              icon={pool.has_lives === false ? 'points' : 'survivor'}
              iconSize="md"
              title={pool.name}
              titleLines={1}
              subtitle={subtitle}
              muted={status === 'out'}
              trailing={pill ? <Pill tone={pill.tone} icon={pill.icon} label={pill.label} style={styles.pill} /> : null}
              chevron
              accessibilityLabel={[pool.name, subtitle.replace('\n', ', '), pill?.label].filter(Boolean).join(', ')}
              onPress={() =>
                navigation.navigate('PoolDetail', {
                  poolId: pool.pool_id || pool.id,
                  competitionId: pool.competition_id ?? null,
                  userId,
                  poolName: pool.name,
                })
              }
            />
          );
        })}
      </ListGroup>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader variant="large" title="My pools" />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} tintColor={colors.textSecondary} />
        }
      >
        {body}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, layout }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, paddingTop: space.sm, paddingHorizontal: layout.gutter, paddingBottom: space.xxxl },
  pill: { alignSelf: 'center' },
}));
