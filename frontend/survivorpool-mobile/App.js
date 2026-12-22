import { useEffect, useState } from 'react';
import { View, ActivityIndicator, Platform, StyleSheet } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Icon from './src/components/Icon';

// Bottom tabs, from the app's icon set (filled when selected).
const TAB_ICONS = { MyPools: 'tabPools', JoinCreate: 'tabNewPool', Profile: 'tabProfile' };
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { AppProvider } from './src/context/AppContext';
import { ThemeProvider } from './src/theme';
import { useTheme } from './src/theme/colors';
import { useTheme as useAppTheme, weight } from './src/theme';
import AppToast from './src/components/feedback/AppToast';
import { ConfirmSheetProvider } from './src/components/feedback/ConfirmSheetProvider';
import AppUpdatePrompt from './src/components/AppUpdatePrompt';
import apiService from './src/api/apiService';
import { authEvents } from './src/api/api';
import { GOOGLE_WEB_CLIENT_ID } from './src/config/google';
import { registerForPushNotificationsAsync } from './src/utils/pushNotifications';
import LoginScreen from './src/screens/LoginScreen';
import SignupScreen from './src/screens/SignupScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import MyPoolsScreen from './src/screens/MyPoolsScreen';
import AllPoolsScreen from './src/screens/AllPoolsScreen';
import PoolDetailScreen from './src/screens/PoolDetailScreen';
import NewPoolScreen from './src/screens/NewPoolScreen';
import JoinPoolScreen from './src/screens/JoinPoolScreen';
import CreatePoolCompetitionScreen from './src/screens/CreatePoolCompetitionScreen';
import CreatePoolFormatScreen from './src/screens/CreatePoolFormatScreen';
import CreatePoolNameScreen from './src/screens/CreatePoolNameScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import EditProfileScreen from './src/screens/EditProfileScreen';
import ChangePasswordScreen from './src/screens/ChangePasswordScreen';
import AdminEditPicksScreen from './src/screens/AdminEditPicksScreen';
import ArchivedPoolsScreen from './src/screens/ArchivedPoolsScreen';
import TeamPicksScreen from './src/screens/TeamPicksScreen';
import PlayerPicksScreen from './src/screens/PlayerPicksScreen';
import JoinInviteScreen from './src/screens/JoinInviteScreen';
import { onPendingInvite, startInviteListeners, takePendingInvite } from './src/utils/pendingInvite';
import { FEATURES } from './src/config/features';

// Dev-only component gallery, loaded only when its flag is on.
const ComponentGalleryScreen = FEATURES.componentGallery
  ? require('./src/screens/ComponentGalleryScreen').default
  : null;

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const navigationRef = createNavigationContainerRef();

GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });

// If a refresh attempt fails (refresh token expired/invalid), bounce the
// user back to Login from wherever they are in the app.
authEvents.onSessionExpired = () => {
  if (navigationRef.isReady()) {
    navigationRef.reset({ index: 0, routes: [{ name: 'Login' }] });
  }
};

// Bottom Tab Navigator (Main App after login)
function MainTabs({ route, navigation }) {
  const { userId } = route.params;
  const theme = useAppTheme();

  // A pool invite (QR link, or one carried through installing the app) waits
  // until someone is signed in; this is the first screen after sign-in, so
  // show "Join <pool>?" from here (Michael, 2026-12-18).
  useEffect(() => {
    const show = async () => {
      const code = await takePendingInvite();
      if (code) navigation.navigate('JoinInvite', { code, userId });
    };
    show();
    return onPendingInvite(() => show());
  }, [navigation, userId]);

  // Every path into the authenticated app (login, signup, Google, Apple,
  // or a silently-restored session) lands here, so this is the one place
  // that needs to register the device's push token - re-registering on
  // every mount is harmless, the backend just upserts the same row.
  useEffect(() => {
    (async () => {
      const token = await registerForPushNotificationsAsync();
      if (token) {
        try {
          await apiService.registerPushToken(token, Platform.OS);
        } catch (error) {
          console.error('Failed to register push token with backend:', error);
        }
      }
    })();
  }, []);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        // Height and bottom padding come from react-navigation, so the bar
        // follows the safe area (no fixed 28pt on phones without a home
        // indicator). Same colours as the pool tab bar (design review,
        // 2026-12-17).
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
        },
        tabBarActiveTintColor: theme.colors.brandText,
        tabBarInactiveTintColor: theme.colors.textSecondary,
        tabBarLabelStyle: { ...theme.type.caption, fontWeight: weight.semibold },
        tabBarIcon: ({ focused, color }) => (
          <Icon name={TAB_ICONS[route.name]} size="md" weight={focused ? 'fill' : 'regular'} color={color} />
        ),
      })}
    >
      <Tab.Screen 
        name="MyPools" 
        component={MyPoolsScreen}
        initialParams={{ userId }}
        options={{ tabBarLabel: 'My pools' }}
      />
      <Tab.Screen 
        name="JoinCreate" 
        component={NewPoolScreen}
        initialParams={{ userId }}
        options={{ tabBarLabel: 'New pool' }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        initialParams={{ userId }}
        options={{ tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}

function AppNavigator({ initialRouteName, initialMainParams }) {
  const { colors } = useTheme();
  const { isDark } = useAppTheme();
  const showGallery = Boolean(ComponentGalleryScreen);

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        initialRouteName={showGallery ? 'ComponentGallery' : initialRouteName}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
          // iOS takes the status bar (time, Wi-Fi, battery) colour from the
          // navigator, so set it here from the app's Dark mode switch - the
          // per-screen <StatusBar> calls were ignored, leaving dark text on
          // a dark background (Michael, 2026-12-18).
          statusBarStyle: isDark ? 'light' : 'dark',
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="Main" component={MainTabs} initialParams={initialMainParams} />
        {/* Swiping sideways changes the pool's tab, so iOS 26's "swipe
            anywhere to go back" is limited to the left edge here
            (Michael, 2026-12-20). */}
        <Stack.Screen name="PoolDetail" component={PoolDetailScreen} options={{ fullScreenGestureEnabled: false }} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
        <Stack.Screen name="AdminEditPicks" component={AdminEditPicksScreen} />
        <Stack.Screen name="ArchivedPools" component={ArchivedPoolsScreen} />
        <Stack.Screen name="AllPools" component={AllPoolsScreen} />
        <Stack.Screen name="TeamPicks" component={TeamPicksScreen} />
        <Stack.Screen name="PlayerPicks" component={PlayerPicksScreen} />
        <Stack.Screen name="JoinInvite" component={JoinInviteScreen} />
        <Stack.Screen name="JoinPool" component={JoinPoolScreen} />
        <Stack.Screen name="CreatePoolCompetition" component={CreatePoolCompetitionScreen} />
        <Stack.Screen name="CreatePoolFormat" component={CreatePoolFormatScreen} />
        <Stack.Screen name="CreatePoolName" component={CreatePoolNameScreen} />
        {showGallery && (
          <Stack.Screen
            name="ComponentGallery"
            component={ComponentGalleryScreen}
            initialParams={{ next: initialRouteName, nextParams: initialMainParams }}
          />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}

// Simple full-screen spinner shown while we check for a persisted session.
function SplashLoader() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
      <ActivityIndicator size="large" color={colors.accent} />
    </View>
  );
}

export default function App() {
  const [isReady, setIsReady] = useState(false);
  const [initialRouteName, setInitialRouteName] = useState('Login');
  const [initialMainParams, setInitialMainParams] = useState(undefined);

  useEffect(() => {
    let isMounted = true;
    (async () => {
      // Silently resume a persisted session (season-long refresh token) so
      // users land straight in the app instead of re-entering credentials.
      const user = await apiService.restoreSession();
      startInviteListeners({ signedIn: Boolean(user) });
      if (isMounted && user) {
        setInitialRouteName('Main');
        setInitialMainParams({ userId: user.id });
      }
      if (isMounted) setIsReady(true);
    })();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AppProvider>
          <ConfirmSheetProvider>
            {isReady ? (
              <AppNavigator initialRouteName={initialRouteName} initialMainParams={initialMainParams} />
            ) : (
              <SplashLoader />
            )}
            <AppUpdatePrompt />
          </ConfirmSheetProvider>
          <AppToast />
        </AppProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}