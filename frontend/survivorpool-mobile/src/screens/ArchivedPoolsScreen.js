// Finished pools (Profile > Finished pools): pools whose season has ended,
// or survivor pools with a winner. Same rows as My pools (Michael,
// 2026-12-17), with how you finished instead of the pick status.
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import apiService from '../api/apiService';
import { describeError } from '../api/errors';
import EmptyState from '../components/EmptyState';
import ListGroup from '../components/ListGroup';
import ListRow from '../components/ListRow';
import PoolMark from '../components/PoolMark';
import ScreenHeader from '../components/ScreenHeader';
import Skeleton from '../components/Skeleton';
import { makeStyles, iconSize } from '../theme';
import { finishedSubtitle } from '../utils/myPools';

export default function ArchivedPoolsScreen({ route, navigation }) {
  const { userId } = route.params;
  const styles = useStyles();
  const [loading, setLoading] = useState(true);
  const [pools, setPools] = useState([]);
  const [loadError, setLoadError] = useState(null);

  const loadData = useCallback(async () => {
    try {
      const userPools = await apiService.getUserPoolsWithDetails(userId);
      setPools(userPools.filter((pool) => pool.is_active === false));
      setLoadError(null);
    } catch (error) {
      setLoadError(describeError(error));
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  let body;
  if (loading) {
    body = (
      <Skeleton.Group>
        <ListGroup>
          <Skeleton.Row titleWidth={140} subtitleWidth={100} />
          <Skeleton.Row titleWidth={120} subtitleWidth={90} divider={false} />
        </ListGroup>
      </Skeleton.Group>
    );
  } else if (loadError) {
    body = (
      <EmptyState
        variant={loadError.kind === 'offline' ? 'offline' : 'error'}
        title="Couldn’t load your finished pools"
        body={loadError.message}
        onRetry={() => {
          setLoading(true);
          loadData();
        }}
      />
    );
  } else if (pools.length === 0) {
    body = (
      <EmptyState
        variant="screen"
        icon="archive"
        title="No finished pools"
        body="Pools appear here when their season ends."
      />
    );
  } else {
    body = (
      <ListGroup>
        {pools.map((pool) => (
          <ListRow
            key={pool.pool_id || pool.id}
            leading={<PoolMark survivor={pool.has_lives !== false} uri={apiService.poolImageUri(pool)} size={iconSize.md} />}
            title={pool.name}
            titleLines={1}
            subtitle={finishedSubtitle(pool)}
            chevron
            onPress={() =>
              navigation.navigate('PoolDetail', {
                poolId: pool.pool_id || pool.id,
                competitionId: pool.competition_id ?? null,
                userId,
                poolName: pool.name,
              })
            }
          />
        ))}
      </ListGroup>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Finished pools" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={styles.content}>{body}</ScrollView>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, layout }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { flexGrow: 1, paddingTop: space.lg, paddingHorizontal: layout.gutter, paddingBottom: space.xxxl },
}));
