import { ActionSheetIOS, ActivityIndicator, Linking, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
import OptionsSheet from '../components/OptionsSheet';
import TintIcon from '../components/TintIcon';
import apiService from '../api/apiService';
import { toast } from '../components/feedback/toast';
import { useConfirmSheet } from '../components/feedback/ConfirmSheetProvider';
import { FEATURES } from '../config/features';
import { lifetimeStats } from '../utils/profileStats';
import { pickProfilePhoto } from '../utils/profilePhoto';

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
  const { colors, isDark, setPreference } = useTheme();
  const toggleTheme = (on) => setPreference(on ? 'dark' : 'light');
  const styles = useStyles();
  const confirm = useConfirmSheet();
  
  const [user, setUser] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoSheet, setPhotoSheet] = useState(null); // Android options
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

      setStats(lifetimeStats(userPools, userPicks));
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

  // Profile photo (Michael, 2026-12-17): take one, choose one, or remove it.
  const savePhoto = async (source) => {
    let base64;
    try {
      base64 = await pickProfilePhoto(source);
    } catch (error) {
      toast.error('Couldn’t open your photos', { detail: error.message });
      return;
    }
    if (!base64) return; // cancelled
    setPhotoBusy(true);
    try {
      setUser(await apiService.uploadAvatar(base64));
      toast.success('Profile photo updated');
    } catch (error) {
      toast.error('Couldn’t save your photo', { error });
    } finally {
      setPhotoBusy(false);
    }
  };

  const removePhoto = async () => {
    setPhotoBusy(true);
    try {
      setUser(await apiService.removeAvatar());
      toast.success('Profile photo removed');
    } catch (error) {
      toast.error('Couldn’t remove your photo', { error });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handlePhoto = () => {
    if (photoBusy) return;
    const hasPhoto = Boolean(user?.avatar_url);
    const options = [
      { label: 'Take photo', run: () => savePhoto('camera') },
      { label: 'Choose photo', run: () => savePhoto('library') },
      ...(hasPhoto ? [{ label: 'Remove photo', run: removePhoto, destructive: true }] : []),
    ];
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [...options.map((o) => o.label), 'Cancel'],
          cancelButtonIndex: options.length,
          destructiveButtonIndex: hasPhoto ? options.length - 1 : undefined,
          title: 'Profile photo',
        },
        (index) => options[index]?.run()
      );
    } else {
      setPhotoSheet(options);
    }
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
      icon: 'notifications-outline',
      title: 'Notifications',
      value: notificationsEnabled,
      onChange: handleTogglePreference('notifications_enabled', setNotificationsEnabled),
    },
    {
      icon: 'alarm-outline',
      title: 'Deadline reminders',
      subtitle: 'Before each pick deadline',
      value: deadlineReminders,
      onChange: handleTogglePreference('deadline_reminders_enabled', setDeadlineReminders),
    },
    {
      icon: 'football-outline',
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
            leading={
              <Pressable
                onPress={handlePhoto}
                accessibilityRole="button"
                accessibilityLabel={user?.avatar_url ? 'Change profile photo' : 'Add profile photo'}
                hitSlop={6}
                style={({ pressed }) => pressed && styles.pressed}
              >
                <Avatar name={name || '?'} uri={apiService.avatarUri(user)} size="lg" />
                <View style={[styles.photoBadge, { borderColor: colors.surface }]}>
                  {photoBusy ? (
                    <ActivityIndicator size="small" color={colors.onBrand} style={styles.spinner} />
                  ) : (
                    <Ionicons name="camera" size={13} color={colors.onBrand} />
                  )}
                </View>
              </Pressable>
            }
            title={name}
            subtitle={user?.email}
            titleLines={1}
            subtitleLines={1}
          />
        </ListGroup>

        {/* Stats across every pool, ever */}
        <Text maxFontSizeMultiplier={fontScale.body} style={[styles.statsHeader, styles.gap]}>
          Lifetime stats
        </Text>
        <View style={styles.stats}>
          <StatBlock.Row>
            <StatBlock value={stats.totalPools} label="Pools" />
            <StatBlock value={stats.totalPicks} label="Picks" />
            <StatBlock value={`${stats.winRate}%`} valueLabel={`${stats.winRate} percent`} label="Win rate" />
          </StatBlock.Row>
        </View>

        <ListGroup header="Account" style={styles.gap}>
          <ListRow leading={<TintIcon ionicon="person-outline" />} title="Edit profile" chevron onPress={() => navigation.navigate('EditProfile', { userId })} />
          <ListRow leading={<TintIcon ionicon="lock-closed-outline" />} title="Change password" chevron onPress={() => navigation.navigate('ChangePassword', { userId })} />
          <ListRow
            leading={<TintIcon ionicon="archive-outline" />}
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
              leading={<TintIcon ionicon={row.icon} />}
              title={row.title}
              subtitle={row.subtitle}
              switchValue={row.value}
              onSwitchChange={row.onChange}
            />
          ))}
        </ListGroup>

        <ListGroup header="Appearance" style={styles.gap}>
          <ListRow leading={<TintIcon ionicon={isDark ? 'moon-outline' : 'sunny-outline'} />} title="Dark mode" switchValue={isDark} onSwitchChange={toggleTheme} />
        </ListGroup>

        <ListGroup header="Support" style={styles.gap}>
          <ListRow leading={<TintIcon ionicon="chatbubble-outline" />} title="Email support" chevron onPress={handleEmailSupport} />
          <ListRow leading={<TintIcon ionicon="help-circle-outline" />} title="Help" chevron onPress={() => openUrl(HELP_URL)} />
          {FEATURES.termsOfUse ? (
            <ListRow leading={<TintIcon ionicon="document-text-outline" />} title="Terms of use" chevron onPress={() => openUrl(TERMS_URL)} />
          ) : null}
          <ListRow leading={<TintIcon ionicon="shield-checkmark-outline" />} title="Privacy policy" chevron onPress={() => openUrl(PRIVACY_POLICY_URL)} />
        </ListGroup>

        <ListGroup style={styles.gap}>
          <ListRow leading={<TintIcon ionicon="log-out-outline" />} title="Sign out" onPress={handleLogout} />
          <ListRow leading={<TintIcon ionicon="trash-outline" tone="danger" />} title="Delete account" destructive onPress={handleDeleteAccount} />
        </ListGroup>

        <OptionsSheet
          visible={Boolean(photoSheet)}
          onClose={() => setPhotoSheet(null)}
          title="Profile photo"
          options={(photoSheet ?? []).map((o) => ({ label: o.label, onPress: o.run, destructive: o.destructive }))}
        />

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
  pressed: { opacity: 0.7 },
  photoBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 24,
    height: 24,
    borderRadius: radius.full,
    borderWidth: 2,
    backgroundColor: colors.brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  spinner: { transform: [{ scale: 0.6 }] },
  statsHeader: { ...type.footnoteStrong, color: colors.textSecondary, marginBottom: space.sm, marginLeft: space.lg },
  version: { ...type.footnote, color: colors.textTertiary, textAlign: 'center', marginTop: space.xxl },
}));
