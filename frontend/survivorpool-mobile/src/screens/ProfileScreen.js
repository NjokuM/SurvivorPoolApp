import { View, Text, TouchableOpacity, ScrollView, StatusBar, Switch, Linking, Platform } from 'react-native';
import { useState, useEffect, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { useTheme } from '../theme/colors';
import apiService from '../api/apiService';
import { createStyles } from './styles/ProfileScreen.styles';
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
  const { colors, isDark, toggleTheme } = useTheme();
  const styles = createStyles(colors);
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
      toast.error("Couldn't update notifications", { error });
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
      toast.error("Couldn't load your account", { detail: 'Check your connection and try again.' });
      loadUserAndStats();
      return;
    }
    confirm({
      title: 'Delete your account?',
      body: "This deletes your account, every pool you're admin of, and all your picks and stats. It can't be undone.",
      requireText: username,
      requireTextLabel: `Type ${username} to confirm`,
      confirmLabel: 'Delete account',
      errorTitle: "Couldn't delete your account.",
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
      toast.error("Couldn't open the page", { detail: 'Check your connection and try again.' });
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
      toast.error("Couldn't open your email app", {
        detail: `Email us at ${SUPPORT_EMAIL}.`,
        actionLabel: 'Copy',
        onAction: async () => {
          await Clipboard.setStringAsync(SUPPORT_EMAIL);
          toast.success('Email address copied');
        },
      });
    });
  };

  const menuItems = [
    {
      title: 'Account',
      items: [
        { 
          icon: 'person-outline', 
          label: 'Edit Profile', 
          onPress: () => navigation.navigate('EditProfile', { userId }),
        },
        {
          icon: 'lock-closed-outline',
          label: 'Change Password',
          onPress: () => navigation.navigate('ChangePassword', { userId }),
        },
        {
          icon: 'archive-outline',
          label: 'Archived Pools',
          subtitle: 'Pools whose season has ended',
          onPress: () => navigation.navigate('ArchivedPools', { userId }),
        },
      ],
    },
    {
      title: 'Notifications',
      items: [
        {
          icon: 'notifications-outline',
          label: 'Push Notifications',
          toggle: true,
          value: notificationsEnabled,
          onToggle: handleTogglePreference('notifications_enabled', setNotificationsEnabled),
        },
        {
          icon: 'alarm-outline',
          label: 'Deadline Reminders',
          toggle: true,
          value: deadlineReminders,
          onToggle: handleTogglePreference('deadline_reminders_enabled', setDeadlineReminders),
          subtitle: 'Get reminded before pick deadlines',
        },
        {
          icon: 'football-outline',
          label: 'Match Results',
          toggle: true,
          value: resultNotifications,
          onToggle: handleTogglePreference('result_notifications_enabled', setResultNotifications),
          subtitle: 'Notifications when your picks resolve',
        },
      ],
    },
    {
      title: 'Appearance',
      items: [
        { 
          icon: isDark ? 'moon' : 'sunny', 
          label: 'Dark Mode', 
          toggle: true,
          value: isDark,
          onToggle: toggleTheme,
        },
      ],
    },
    {
      title: 'Support',
      items: [
        { 
          icon: 'chatbubble-outline', 
          label: 'Email support', 
          onPress: handleEmailSupport,
        },
        { 
          icon: 'help-circle-outline', 
          label: 'Help', 
          onPress: () => openUrl(HELP_URL),
        },
        ...(FEATURES.termsOfUse
          ? [{
              icon: 'document-text-outline',
              label: 'Terms of use',
              onPress: () => openUrl(TERMS_URL),
            }]
          : []),
        {
          icon: 'shield-checkmark-outline',
          label: 'Privacy Policy',
          onPress: () => openUrl(PRIVACY_POLICY_URL),
        },
      ],
    },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.background} />
      
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
      </View>

      <ScrollView style={styles.content} contentContainerStyle={styles.contentContainer}>
        {/* User Card */}
        <View style={styles.userCard}>
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarLargeText}>
              {(user?.firstName || user?.userName || 'U')[0].toUpperCase()}
            </Text>
          </View>
          <View style={styles.userInfo}>
            <Text style={styles.userName}>{user?.firstName || user?.userName || 'Player'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'email@example.com'}</Text>
          </View>
        </View>

        {/* Stats Summary */}
        <View style={styles.statsCard}>
          <Text style={styles.statsTitle}>Season Stats</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.totalPools}</Text>
              <Text style={styles.statLabel}>Pools</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.totalPicks}</Text>
              <Text style={styles.statLabel}>Picks</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{stats.winRate}%</Text>
              <Text style={styles.statLabel}>Win Rate</Text>
            </View>
          </View>
        </View>

        {/* Menu Sections */}
        {menuItems.map((section, sectionIndex) => (
          <View key={sectionIndex} style={styles.menuSection}>
            <Text style={styles.menuSectionTitle}>{section.title}</Text>
            <View style={styles.menuCard}>
              {section.items.map((item, itemIndex) => (
                <TouchableOpacity
                  key={itemIndex}
                  style={[
                    styles.menuItem,
                    itemIndex < section.items.length - 1 && styles.menuItemBorder,
                  ]}
                  onPress={item.toggle ? undefined : item.onPress}
                  activeOpacity={item.toggle ? 1 : 0.7}
                >
                  <View style={styles.menuItemLeft}>
                    <View style={styles.menuIconContainer}>
                      <Ionicons name={item.icon} size={20} color={colors.accent} />
                    </View>
                    <View style={styles.menuItemContent}>
                      <Text style={styles.menuItemLabel}>{item.label}</Text>
                      {item.subtitle && (
                        <Text style={styles.menuItemSubtitle}>{item.subtitle}</Text>
                      )}
                    </View>
                  </View>
                  {item.toggle ? (
                    <Switch
                      value={item.value}
                      onValueChange={item.onToggle}
                      trackColor={{ false: colors.border, true: colors.accent + '60' }}
                      thumbColor={item.value ? colors.accent : colors.textMuted}
                    />
                  ) : (
                    <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        ))}

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.logoutText}>Log Out</Text>
        </TouchableOpacity>

        {/* Delete Account Button */}
        <TouchableOpacity style={styles.deleteAccountButton} onPress={handleDeleteAccount}>
          <Ionicons name="trash-outline" size={18} color={colors.error} />
          <Text style={styles.deleteAccountText}>Delete Account</Text>
        </TouchableOpacity>

        {/* App Version */}
        <Text style={styles.versionText}>Survivor Pool v1.0.2</Text>

        {/* Bottom spacing */}
        <View style={{ height: 100 }} />
      </ScrollView>
    </View>
  );
}
