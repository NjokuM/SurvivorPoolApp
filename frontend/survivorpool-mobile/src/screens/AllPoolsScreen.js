// All pools: every active pool as one list, opened from "See all" on the
// home screen when there are more pools than fit (Michael, 2026-12-17). Each
// row: the pool's format icon, its name, "2 lives left · 3rd" / "12 points
// · 1st", the pick deadline while a pick is needed, and a Pick needed / Picked
// pill. Pools whose season has ended live in Profile > Finished pools.
import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import apiService from '../api/apiService';
import { describeError } from '../api/errors';
import EmptyState from '../components/EmptyState';
import ListGroup from '../components/ListGroup';
import ListRow from '../components/ListRow';
import Pill from '../components/Pill';
import IconButton from '../components/IconButton';
import usePinPool from '../hooks/usePinPool';
import ScreenHeader from '../components/ScreenHeader';
import Skeleton from '../components/Skeleton';
import PoolMark from '../components/PoolMark';
import { useTheme, makeStyles } from '../theme';
import { pickDeadline, pickUrgent, poolStatus, poolSubtitle } from '../utils/myPools';
import { orderPools } from '../utils/poolPreview';

// Pick needed is amber inside the last 24 hours, otherwise neutral. Picked
// is coloured like the result chips, as on Home (Michael, 2026-12-20).
const pillFor = (status, urgent, pickedTone) =>
  status === 'pickNeeded'
    ? { tone: urgent ? 'warning' : 'neutral', icon: 'pickNeeded', label: 'Pick needed' }
    : status === 'picked'
      ? { tone: pickedTone ?? 'waiting', icon: 'picked', label: 'Picked' }
      : null;

export default function AllPoolsScreen({ route, navigation }) {
  const { userId } = route.params;
  const styles = useStyles();
  const { colors } = useTheme();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pools, setPools] = useState([]);
  const [loadError, setLoadError] = useState(null);
  const togglePin = usePinPool(setPools);

  const loadData = useCallback(
    async (pull = false) => {
      if (pull) setRefreshing(true);
      try {
        const userPools = await apiService.getUserPoolsWithDetails(userId);
        // Pools whose season has ended (or, for a lives pool, is already
        // decided) move to the archive in the Profile tab.
        // Ordered once per load, not on every render, so pinning a row
        // doesn't send it away from your finger (design review 2027-01-01).
        const now = new Date();
        setPools(orderPools(userPools.filter((pool) => pool.is_active !== false), (p) => poolStatus(p, now)));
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
      <ListGroup footer="Pinned pools show first on Home. You can also hold a pool on Home to pin or unpin it.">
        {pools.map((pool) => {
          const status = poolStatus(pool, now);
          const pill = pillFor(status, pickUrgent(pool, now), pool.preview?.pickedTone);
          const subtitle = [poolSubtitle(pool), status === 'pickNeeded' ? pickDeadline(pool) : null]
            .filter(Boolean)
            .join('\n');
          return (
            <ListRow
              key={pool.pool_id || pool.id}
              leading={
                <PoolMark survivor={pool.has_lives !== false} uri={apiService.poolImageUri(pool)} size={32} />
              }
              title={pool.name}
              titleLines={1}
              subtitle={subtitle}
              muted={status === 'out'}
              trailing={
                <>
                  {pill ? <Pill tone={pill.tone} icon={pill.icon} label={pill.label} solid style={styles.pill} /> : null}
                  {/* Pin to Home (Michael, 2027-01-01): pinned pools always show there, first. */}
                  <IconButton
                    icon="pin"
                    size="sm"
                    placement="inline"
                    weight={pool.pinned_at ? 'fill' : 'regular'}
                    color={pool.pinned_at ? 'brandText' : undefined}
                    label={pool.pinned_at ? `Unpin ${pool.name} from Home` : `Pin ${pool.name} to Home`}
                    onPress={() => togglePin(pool)}
                  />
                </>
              }
              chevron
              accessibilityLabel={[pool.name, pool.pinned_at ? 'pinned' : null, subtitle.replace('\n', ', '), pill?.label].filter(Boolean).join(', ')}
              accessibilityActions={[{ name: 'togglePin', label: pool.pinned_at ? 'Unpin from Home' : 'Pin to Home' }]}
              onAccessibilityAction={(e) => e.nativeEvent.actionName === 'togglePin' && togglePin(pool)}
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
      <ScreenHeader title="All pools" onBack={() => navigation.goBack()} />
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
