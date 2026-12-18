// New pool tab (create-pool.md 3 and 8).
// - Chooser: "Join a pool" and "Create a pool", each pushing its own flow.
// - Success: when the Create Pool flow finishes it pops back here with
//   route.params.created = { id, name, code }, so the
//   bottom tab bar is visible again and there is no Back into step 3.
//   "Go to pool", or leaving the tab any other way, clears it, so the tab
//   returns to the chooser.
import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Share, StatusBar, Text, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenHeader from '../components/ScreenHeader';
import ListGroup from '../components/ListGroup';
import ListRow from '../components/ListRow';
import Button from '../components/Button';
import Icon from '../components/Icon';
import TintIcon from '../components/TintIcon';
import { toast } from '../components/feedback/toast';
import apiService from '../api/apiService';
import { createPoolDraft } from '../context/createPoolDraft';
import { shareMessage } from '../utils/createPool';
import { useTheme, makeStyles, fontScale } from '../theme';

function Chooser({ navigation, userId }) {
  const styles = useStyles();
  // Large title scrolls away iOS style (design review 2026-12-18).
  const scrollY = useRef(new Animated.Value(0)).current;
  return (
    <View style={styles.screen}>
      <ScreenHeader variant="large" title="New pool" scrollY={scrollY} />
      <Animated.ScrollView
        contentContainerStyle={styles.chooserContent}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
      >
        <ScreenHeader.LargeTitle title="New pool" />
        <ListGroup>
          <ListRow
            leading={<TintIcon name="inviteCode" size={40} />}
            title="Join a pool"
            subtitle="Enter an invite code from a friend"
            chevron
            onPress={() => navigation.navigate('JoinPool', { userId })}
          />
          <ListRow
            leading={<TintIcon name="createPool" size={40} />}
            title="Create a pool"
            subtitle="Pick a competition, set the rules, invite friends"
            chevron
            onPress={() => {
              createPoolDraft.reset();
              navigation.navigate('CreatePoolCompetition', { userId });
            }}
          />
        </ListGroup>
      </Animated.ScrollView>
    </View>
  );
}

function Success({ navigation, userId, created }) {
  const { colors, space } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [sharing, setSharing] = useState(false);

  const copyCode = async () => {
    await Clipboard.setStringAsync(created.code);
    toast.success('Code copied');
  };

  const shareInvite = async () => {
    setSharing(true);
    try {
      // Dismissing the sheet does nothing; no toast after sharing.
      await Share.share({ message: shareMessage(created.name, created.code, apiService.poolInviteLink(created.code)) });
    } catch (error) {
      if (__DEV__) console.warn('Share failed:', error);
    } finally {
      setSharing(false);
    }
  };

  const goToPool = () => {
    navigation.setParams({ created: undefined });
    navigation.navigate('PoolDetail', {
      poolId: created.id,
      competitionId: created.competition_id ?? null,
      userId,
      poolName: created.name || 'Pool',
    });
  };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle={colors.statusBar} />
      <ScrollView
        contentContainerStyle={[styles.successContent, { paddingTop: insets.top + space.xxxl }]}
        bounces={false}
      >
        <View style={styles.successBlock}>
          <Icon name="createPool" size="xl" weight="duotone" color="brandText" duotoneColor="brand" />
          <Text accessibilityRole="header" numberOfLines={2} maxFontSizeMultiplier={fontScale.body} style={styles.successTitle}>
            {`${created.name} is ready`}
          </Text>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.successBody}>
            Send friends the invite code. They enter it under New pool, then Join a pool.
          </Text>

          <Pressable
            onLongPress={copyCode}
            accessibilityLabel={`Invite code, ${created.code.split('').join(' ')}`}
            accessibilityHint="Long press to copy"
            style={({ pressed }) => [styles.codeCard, pressed && styles.codeCardPressed]}
          >
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.codeLabel}>
              Invite code
            </Text>
            <Text selectable maxFontSizeMultiplier={fontScale.display} style={styles.code}>
              {created.code}
            </Text>
          </Pressable>
        </View>
      </ScrollView>

      <View style={styles.successActions}>
        <Button label="Share invite" icon="share" onPress={shareInvite} loading={sharing} />
        <Button label="Copy code" icon="copy" variant="secondary" onPress={copyCode} />
        <Button label="Go to pool" variant="text" size="medium" onPress={goToPool} style={styles.goToPool} />
      </View>
    </View>
  );
}

export default function NewPoolScreen({ route, navigation }) {
  const { userId, created } = route.params ?? {};

  // Leaving the tab (e.g. to look at the new pool in My pools) ends the
  // success screen, so coming back to New pool shows the chooser again
  // (Michael, 2026-12-17: it kept showing the pool just created).
  useEffect(() => {
    if (!created) return undefined;
    return navigation.addListener('blur', () => navigation.setParams({ created: undefined }));
  }, [navigation, created]);

  if (created?.code) return <Success navigation={navigation} userId={userId} created={created} />;
  return <Chooser navigation={navigation} userId={userId} />;
}

const useStyles = makeStyles(({ colors, space, radius, layout, type, elevation }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  chooserContent: {
    paddingHorizontal: layout.gutter,
    paddingTop: space.sm,
    paddingBottom: space.xxl,
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
  },

  // Content block centred in the space above the buttons.
  successContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: layout.gutter },
  successBlock: { alignItems: 'center', width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  successTitle: { ...type.title2, color: colors.textPrimary, textAlign: 'center', marginTop: space.lg },
  successBody: {
    ...type.subhead,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: space.sm,
    maxWidth: layout.emptyBodyMaxWidth,
  },
  codeCard: {
    alignSelf: 'stretch',
    alignItems: 'center',
    marginTop: space.xxl,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    ...elevation.flat,
  },
  codeCardPressed: { opacity: 0.7 },
  codeLabel: { ...type.footnoteStrong, color: colors.textSecondary },
  code: { ...type.code, color: colors.textPrimary, marginTop: space.xs },
  // Pinned above the tab bar.
  successActions: {
    padding: space.lg,
    gap: space.sm,
    width: '100%',
    maxWidth: layout.maxContentWidth,
    alignSelf: 'center',
  },
  goToPool: { alignSelf: 'center' },
}));
