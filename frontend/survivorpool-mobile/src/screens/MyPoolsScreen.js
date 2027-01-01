// Home (the My pools tab). The original screen, rebuilt and expanded
// (Michael, 2026-12-17): a greeting with your photo, the Active pools / Picks
// needed counts, then your pools as cards.
//
// One or two pools: large cards with a preview (how your place has moved,
// the teams you've picked). Three: the regular cards. More than three: the
// first three, pools needing a pick first, and a See all button to the full
// list (AllPools).
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import apiService from '../api/apiService';
import { describeError } from '../api/errors';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import PoolCard from '../components/PoolCard';
import usePinPool from '../hooks/usePinPool';
import usePoolOptions from '../hooks/usePoolOptions';
import { Skeleton } from '../components/Skeleton';
import { useTheme, makeStyles, fontScale, tabular } from '../theme';
import { pickUrgent, poolStatus } from '../utils/myPools';
import { greeting, homeLayout, orderPools } from '../utils/poolPreview';
import useReviewPrompt from '../utils/useReviewPrompt';

export default function MyPoolsScreen({ route, navigation }) {
  const { userId } = route.params;
  const styles = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [user, setUser] = useState(null);
  const [pools, setPools] = useState([]);
  // Hold a card for its options, e.g. Pin to Home (Michael, 2027-01-01).
  const togglePin = usePinPool(setPools, { announce: true });
  // The held card is drawn again over the dimmed screen, exactly as on Home.
  const poolOptions = usePoolOptions({
    onTogglePin: togglePin,
    renderPreview: (pool) => {
      const status = statusOf(pool);
      return (
        <PoolCard
          pool={pool}
          status={status}
          urgent={status === 'pickNeeded' && pickUrgent(pool, now)}
          large={layout.large}
          now={now}
          animateIn={false}
        />
      );
    },
  });
  const [loadError, setLoadError] = useState(null);

  const loadData = useCallback(
    async (pull = false) => {
      if (pull) setRefreshing(true);
      try {
        const [userData, userPools] = await Promise.all([
          apiService.getUser(userId).catch(() => null),
          apiService.getUserPoolsWithDetails(userId),
        ]);
        if (userData) setUser(userData);
        // Pools whose season has ended move to Profile > Finished pools.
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

  // A rating prompt after a win, now and then (Michael, 2026-12-22).
  useReviewPrompt(pools, !loading && !loadError);

  // Refresh on return (after making a pick, creating or joining a pool).
  useFocusEffect(
    useCallback(() => {
      if (!loading) loadData();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loading])
  );

  const now = new Date();
  const statusOf = (pool) => poolStatus(pool, now);
  const ordered = orderPools(pools, statusOf);
  const layout = homeLayout(ordered.length, ordered.filter((p) => p.pinned_at).length);
  const picksNeeded = pools.filter((p) => statusOf(p) === 'pickNeeded').length;
  const name = user?.firstName || user?.userName || '';

  const openPool = (pool) =>
    navigation.navigate('PoolDetail', {
      poolId: pool.pool_id || pool.id,
      competitionId: pool.competition_id ?? null,
      userId,
      poolName: pool.name,
    });

  const header = (
    <View style={styles.header}>
      <View style={styles.greetingCol}>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.greeting}>
          {greeting(now)}
        </Text>
        {loading && !user ? (
          <Skeleton.Bar width={140} height={28} style={styles.nameSkeleton} />
        ) : (
          <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.display} style={styles.name} accessibilityRole="header">
            {name}
          </Text>
        )}
      </View>
      <Pressable
        onPress={() => navigation.navigate('Profile')}
        accessibilityRole="button"
        accessibilityLabel="Profile"
        hitSlop={8}
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Avatar name={name || '?'} uri={apiService.avatarUri(user)} size={48} />
      </Pressable>
    </View>
  );

  let body;
  if (loading) {
    body = (
      <Skeleton.Group>
        <View style={styles.stats}>
          <Skeleton.Bar height={84} style={styles.statSkeleton} />
          <Skeleton.Bar height={84} style={styles.statSkeleton} />
        </View>
        <Skeleton.Bar height={160} style={styles.cardSkeleton} />
        <Skeleton.Bar height={160} style={styles.cardSkeleton} />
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
      <>
        {/* Two cards with brand-green numbers (Michael, 2026-12-18: kept as
            they were - he likes the green). */}
        <View style={styles.stats}>
          <View style={styles.statCard}>
            <Text maxFontSizeMultiplier={fontScale.display} style={styles.statValue}>
              {pools.length}
            </Text>
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.statLabel}>
              Active pools
            </Text>
          </View>
          <View style={styles.statCard}>
            <Text
              maxFontSizeMultiplier={fontScale.display}
              style={[styles.statValue, picksNeeded > 0 && { color: colors.warningText }]}
            >
              {picksNeeded}
            </Text>
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.statLabel}>
              Picks needed
            </Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.sectionTitle} accessibilityRole="header">
            My pools
          </Text>
          {layout.seeAll ? (
            <Button variant="text" size="small" label="See all" onPress={() => navigation.navigate('AllPools', { userId })} />
          ) : null}
        </View>

        <View style={styles.cards}>
          {ordered.slice(0, layout.shown).map((pool, index) => {
            const status = statusOf(pool);
            return (
              <PoolCard
                key={pool.pool_id || pool.id}
                pool={pool}
                status={status}
                urgent={status === 'pickNeeded' && pickUrgent(pool, now)}
                large={layout.large}
                index={index}
                now={now}
                onPress={() => openPool(pool)}
                onOptions={poolOptions.open}
                onTogglePin={togglePin}
              />
            );
          })}
        </View>

      </>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadData(true)} tintColor={colors.textSecondary} />
        }
      >
        {header}
        {body}
      </ScrollView>
      {poolOptions.renderMenu()}
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type, elevation }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, paddingHorizontal: layout.gutter, paddingBottom: space.xxxl },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.xxl },
  greetingCol: { flex: 1, minWidth: 0 },
  greeting: { ...type.subhead, color: colors.textSecondary },
  name: { ...type.title1, color: colors.textPrimary, marginTop: space.xxs },
  nameSkeleton: { marginTop: space.xs },
  pressed: { opacity: 0.7 },
  stats: { flexDirection: 'row', gap: space.md },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingVertical: space.lg,
    alignItems: 'center',
    ...elevation.flat,
  },
  statSkeleton: { flex: 1, borderRadius: radius.lg },
  statValue: { ...type.title1, ...tabular, color: colors.brandText },
  statLabel: { ...type.footnote, color: colors.textSecondary, marginTop: space.xxs },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 44,
    marginTop: space.xxl,
    marginBottom: space.sm,
  },
  sectionTitle: { ...type.title3, color: colors.textPrimary },
  cards: { gap: space.md },
  cardSkeleton: { borderRadius: radius.lg, marginTop: space.md },
}));
