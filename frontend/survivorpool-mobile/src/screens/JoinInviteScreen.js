// "Join <pool>?" (Michael, 2026-12-18): shown when someone opens a pool's
// invite link or QR code - straight away if signed in, otherwise right after
// sign-in or sign-up. Always asks before joining, so a stray scan or an old
// screenshot never drops anyone into a pool.
import { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import ScreenHeader from '../components/ScreenHeader';
import Button from '../components/Button';
import BottomBar from '../components/BottomBar';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import { Skeleton } from '../components/Skeleton';
import { toast } from '../components/feedback/toast';
import apiService from '../api/apiService';
import { makeStyles, fontScale } from '../theme';
import { inviteMeta } from '../utils/invites';

export default function JoinInviteScreen({ route, navigation }) {
  const { code, userId } = route.params ?? {};
  const styles = useStyles();
  const [invite, setInvite] = useState(null);
  const [status, setStatus] = useState('loading'); // loading | loaded | invalid | error
  const [retrying, setRetrying] = useState(false);
  const [joining, setJoining] = useState(false);

  const load = useCallback(async () => {
    try {
      setInvite(await apiService.getInvite(code));
      setStatus('loaded');
    } catch (error) {
      setStatus(error?.status === 404 ? 'invalid' : 'error');
    }
  }, [code]);

  useEffect(() => {
    load();
  }, [load]);

  const openPool = (message) => {
    toast.success(message);
    navigation.replace('PoolDetail', { poolId: invite.pool_id, userId, poolName: invite.name });
  };

  const join = async () => {
    if (joining) return;
    setJoining(true);
    try {
      await apiService.joinPoolByCode(invite.code, userId);
      openPool(`You joined ${invite.name}`);
    } catch (error) {
      if (/already joined/i.test(String(error?.detail ?? error?.message ?? ''))) {
        openPool('You’re already in this pool');
      } else {
        toast.error('Couldn’t join the pool', { error });
      }
    } finally {
      setJoining(false);
    }
  };

  const close = () => navigation.goBack();

  let body;
  if (status === 'loading') {
    body = (
      <View style={styles.card}>
        <Skeleton.Bar width={56} height={56} radius="md" />
        <Skeleton.Bar width="70%" height={24} style={styles.gapLg} />
        <Skeleton.Bar width="50%" height={16} style={styles.gapSm} />
      </View>
    );
  } else if (status === 'invalid') {
    body = (
      <EmptyState
        icon="inviteCode"
        title="This invite isn’t valid any more"
        body="Ask whoever runs the pool for a new code."
        action={{ label: 'Close', onPress: close, variant: 'secondary' }}
      />
    );
  } else if (status === 'error') {
    body = (
      <EmptyState
        variant="error"
        onRetry={async () => {
          setRetrying(true);
          await load();
          setRetrying(false);
        }}
        retrying={retrying}
      />
    );
  } else {
    const survivor = invite.format === 'survivor';
    body = (
      <View style={styles.card}>
        <Icon name={survivor ? 'survivor' : 'points'} size={56} color={survivor ? 'lives' : 'brandText'} />
        <Text accessibilityRole="header" maxFontSizeMultiplier={fontScale.display} style={styles.title}>
          {invite.name}
        </Text>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.meta}>
          {inviteMeta(invite)}
        </Text>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.body}>
          You’ve been invited to this pool. Join to start picking.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Pool invite" onBack={close} />
      <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
        <View style={styles.column}>{body}</View>
      </ScrollView>
      {status === 'loaded' ? (
        <BottomBar>
          <Button label="Join pool" onPress={join} loading={joining} />
          <Button label="Not now" variant="text" size="medium" onPress={close} disabled={joining} />
        </BottomBar>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, layout, type }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: layout.gutter, paddingTop: space.xxl, paddingBottom: space.xxl },
  column: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  card: { alignItems: 'center' },
  title: { ...type.title1, color: colors.textPrimary, textAlign: 'center', marginTop: space.lg },
  meta: { ...type.subhead, color: colors.textSecondary, textAlign: 'center', marginTop: space.xs },
  body: { ...type.body, color: colors.textSecondary, textAlign: 'center', marginTop: space.lg },
  gapLg: { marginTop: space.lg },
  gapSm: { marginTop: space.sm },
}));
