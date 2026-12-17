import { View, Text, ScrollView, Linking, Platform } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { useTheme, makeStyles, fontScale } from '../theme';
import Avatar from '../components/Avatar';
import ListGroup from '../components/ListGroup';
import ListRow from '../components/ListRow';
import ScreenHeader from '../components/ScreenHeader';
import StatBlock from '../components/StatBlock';
import apiService from '../api/apiService';
import { toast } from '../components/feedback/toast';
import { useConfirmSheet } from '../components/feedback/ConfirmSheetProvider';
import { FEATURES } from '../config/features';

const SUPPORT_EMAIL = 'bremorebros60@gmail.com';
const PRIVACY_POLICY_URL = 'https://njokum.github.io/SurvivorPoolApp/privacy-policy.html';
// Hosted help until the in-app Help screen ships (voice.md C4).
const HELP_URL = 'https://njokum.github.io/SurvivorPoolApp/support.html';
// Not hosted yet; the row is behind FEATURES.termsOfUse (voice.md C5).
const TERMS_URL = 'https://njokum.github.io/SurvivorPoolApp/terms.html';

const appVersion = () => {
  const config = Constants.expoConfig || {};
  const build = Platform.OS === 'ios' ? config.ios?.buildNumber : config.android?.versionCode;
  return build ? `${config.version} (${build})` : `${config.version || 'unknown'}`;
};

const deviceDescription = () =>
  [Device.modelName, [Device.osName, Device.osVersion].filter(Boolean).join(' ')].filter(Boolean).join(', ');

export default function ProfileScreen({ route, navigation }) {
  const { userId } = route.params;
  const { isDark, setPreference } = useTheme();
  const toggleTheme = (on) => setPreference(on ? 'dark' : 'light');
  const styles = useStyles();
  const confirm = useConfirmSheet();
  
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({ totalPools: 0, totalPicks: 0, winRate: 0 });
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [deadlineReminders, setDeadlineReminders] = useState(true);
  const [resultNotifications, setResultNotifications] = useState(true);

  useEffect(() => {
    loadNotificationPreferences();
  }, []);

  // Reload on every focus so edits made on Edit Profile show up on return.
  useFocusEffect(
    useCallback(() => {
      loadUserAndStats();
    }, [])
  );

  const loadUserAndStats = async () => {
    try {
      const [userData, userPools, userPicks] = await Promise.all([
        apiService.getUser(userId),
        apiService.getUserPools(userId),
        apiService.getUserPicks(userId),
      ]);
      setUser(userData);

      // Calculate stats from real data
      const totalPools = userPools.length;
      const totalPicks = userPicks.length;

      // Win rate is mode-aware, per pick's own pool: in a lives (survivor)
      // pool, a draw keeps you safe just like a win, so anything that
      // isn't a loss/missed-pick counts; in a league pool only an outright
      // win scores, so a draw shouldn't inflate the rate.
      const hasLivesByPool = new Map(userPools.map(p => [p.pool_id, p.has_lives]));
      const decidedPicks = userPicks.filter(p => p.result && p.result !== 'NP');
      const goodPicks = decidedPicks.filter(p => {
        const livesMode = hasLivesByPool.get(p.pool_id) ?? true;
        return livesMode ? p.result !== 'LOSS' : p.result === 'WIN';
      });
      const winRate = decidedPicks.length > 0
        ? Math.round((goodPicks.length / decidedPicks.length) * 100)
        : 0;

      setStats({ totalPools, totalPicks, winRate });
    } catch (error) {
      console.error('Error loading user:', error);
    }
  };

  const loadNotificationPreferences = async () => {
    try {
      const prefs = await apiService.getNotificationPreferences();
      setNotificationsEnabled(prefs.notifications_enabled);
      setDeadlineReminders(prefs.deadline_reminders_enabled);
      setResultNotifications(prefs.result_notifications_enabled);
    } catch (error) {
      console.error('Error loading notification preferences:', error);
    }
  };

  // Optimistic toggle: flips the switch immediately, then persists to the
  // backend and reverts + toasts on failure so the UI never silently lies
  // about what's actually enabled server-side.
  const handleTogglePreference = (key, setter) => async (value) => {
    setter(value);
    try {
      await apiService.updateNotificationPreferences({ [key]: value });
    } catch (error) {
      setter(!value);
      toast.error('Couldn’t update notifications', { error });
    }
  };

  const handleLogout = async () => {
    try {
      await apiService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    }
    navigation.reset({
      index: 0,
      routes: [{ name: 'Login' }],
    });
  };

  const handleDeleteAccount = () => {
    const username = user?.userName;
    if (!username) {
      // The sheet asks for the username, so it needs the profile loaded.
      toast.error('Couldn’t load your account', { detail: 'Check your connection and try again.' });
      loadUserAndStats();
      return;
    }
    confirm({
      title: 'Delete your account?',
      body: 'This deletes your account, every pool you’re admin of, and all your picks and stats. It can’t be undone.',
      requireText: username,
      requireTextLabel: `Type ${username} to confirm`,
      confirmLabel: 'Delete account',
      errorTitle: 'Couldn’t delete your account.',
      permanent: true,
      onConfirm: () => apiService.deleteAccount(),
      onDone: () => {
        navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
        toast.info('Your account has been deleted');
      },
    });
  };

  const openUrl = (url) =>
    Linking.openURL(url).catch(() => {
      toast.error('Couldn’t open the page', { detail: 'Check your connection and try again.' });
    });

  // Opens the mail composer with the one support template (voice.md C17).
  const handleEmailSupport = () => {
    const body =
      "Tell us what happened or what you'd like to see:\n\n\n\n" +
      `Username: ${user?.userName || ''}\n` +
      `App version: ${appVersion()}\n` +
      `Device: ${deviceDescription()}`;
    const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('Survivor Pool support')}&body=${encodeURIComponent(body)}`;

    Linking.openURL(mailtoUrl).catch(() => {
      toast.error('Couldn’t open your email app', {
        detail: `Email us at ${SUPPORT_EMAIL}.`,
        actionLabel: 'Copy',
        onAction: async () => {
          await Clipboard.setStringAsync(SUPPORT_EMAIL);
          toast.success('Email address copied');
        },
      });
    });
  };

  const notificationRows = [
    {
      icon: 'notifications',
      title: 'Notifications',
      value: notificationsEnabled,
      onChange: handleTogglePreference('notifications_enabled', setNotificationsEnabled),
    },
    {
      icon: 'reminders',
      title: 'Deadline reminders',
      subtitle: 'Before each pick deadline',
      value: deadlineReminders,
      onChange: handleTogglePreference('deadline_reminders_enabled', setDeadlineReminders),
    },
    {
      icon: 'results',
      title: 'Results',
      subtitle: 'When your picks are decided',
      value: resultNotifications,
      onChange: handleTogglePreference('result_notifications_enabled', setResultNotifications),
    },
  ];

  const name = user?.firstName || user?.userName || '';

  return (
    <View style={styles.screen}>
      <ScreenHeader variant="large" title="Profile" />
      <ScrollView contentContainerStyle={styles.content}>
        {/* Who's signed in */}
        <ListGroup>
          <ListRow
            leading={<Avatar name={name || '?'} size="md" />}
            title={name}
            subtitle={user?.email}
            titleLines={1}
            subtitleLines={1}
          />
        </ListGroup>

        {/* Stats across every pool */}
        <View style={[styles.stats, styles.gap]}>
          <StatBlock.Row>
            <StatBlock value={stats.totalPools} label="Pools" />
            <StatBlock value={stats.totalPicks} label="Picks" />
            <StatBlock value={`${stats.winRate}%`} valueLabel={`${stats.winRate} percent`} label="Win rate" />
          </StatBlock.Row>
        </View>

        <ListGroup header="Account" style={styles.gap}>
          <ListRow squircle="brand" icon="editProfile" title="Edit profile" chevron onPress={() => navigation.navigate('EditProfile', { userId })} />
          <ListRow squircle="brand" icon="changePassword" title="Change password" chevron onPress={() => navigation.navigate('ChangePassword', { userId })} />
          <ListRow
            squircle="brand"
            icon="archive"
            title="Finished pools"
            subtitle="Pools whose season has ended"
            chevron
            onPress={() => navigation.navigate('ArchivedPools', { userId })}
          />
        </ListGroup>

        <ListGroup header="Notifications" style={styles.gap}>
          {notificationRows.map((row) => (
            <ListRow
              key={row.title}
              squircle="brand"
              icon={row.icon}
              title={row.title}
              subtitle={row.subtitle}
              switchValue={row.value}
              onSwitchChange={row.onChange}
            />
          ))}
        </ListGroup>

        <ListGroup header="Appearance" style={styles.gap}>
          <ListRow squircle="brand" icon="appearance" title="Dark mode" switchValue={isDark} onSwitchChange={toggleTheme} />
        </ListGroup>

        <ListGroup header="Support" style={styles.gap}>
          <ListRow squircle="brand" icon="support" title="Email support" chevron onPress={handleEmailSupport} />
          <ListRow squircle="brand" icon="help" title="Help" chevron onPress={() => openUrl(HELP_URL)} />
          {FEATURES.termsOfUse ? (
            <ListRow squircle="brand" icon="terms" title="Terms of use" chevron onPress={() => openUrl(TERMS_URL)} />
          ) : null}
          <ListRow squircle="brand" icon="privacy" title="Privacy policy" chevron onPress={() => openUrl(PRIVACY_POLICY_URL)} />
        </ListGroup>

        <ListGroup style={styles.gap}>
          <ListRow squircle="brand" icon="signOut" title="Sign out" onPress={handleLogout} />
          <ListRow squircle="danger" icon="deleteAccount" title="Delete account" destructive onPress={handleDeleteAccount} />
        </ListGroup>

        <Text maxFontSizeMultiplier={fontScale.body} style={styles.version}>
          Version {appVersion()}
        </Text>
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type, elevation }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingTop: space.sm, paddingHorizontal: layout.gutter, paddingBottom: space.xxxl },
  gap: { marginTop: space.xxl },
  stats: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    ...elevation.flat,
  },
  version: { ...type.footnote, color: colors.textTertiary, textAlign: 'center', marginTop: space.xxl },
}));
