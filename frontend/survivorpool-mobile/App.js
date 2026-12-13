import { useEffect, useState } from 'react';
import { View, ActivityIndicator, Platform } from 'react-native';
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { AppProvider } from './src/context/AppContext';
import { ThemeProvider } from './src/theme';
import { useTheme } from './src/theme/colors';
import AppToast from './src/components/feedback/AppToast';
import { ConfirmSheetProvider } from './src/components/feedback/ConfirmSheetProvider';
import apiService from './src/api/apiService';
import { authEvents } from './src/api/api';
import { GOOGLE_WEB_CLIENT_ID } from './src/config/google';
import { registerForPushNotificationsAsync } from './src/utils/pushNotifications';
import LoginScreen from './src/screens/LoginScreen';
import SignupScreen from './src/screens/SignupScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import MyPoolsScreen from './src/screens/MyPoolsScreen';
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
function MainTabs({ route }) {
  const { userId } = route.params;
  const { colors } = useTheme();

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
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingTop: 8,
          paddingBottom: 28,
          height: 80,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 4,
        },
        tabBarIcon: ({ focused, color, size }) => {
          let iconName;
          if (route.name === 'MyPools') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'JoinCreate') {
            iconName = focused ? 'add-circle' : 'add-circle-outline';
          } else if (route.name === 'Profile') {
            iconName = focused ? 'person' : 'person-outline';
          }
          return <Ionicons name={iconName} size={24} color={color} />;
        },
      })}
    >
      <Tab.Screen 
        name="MyPools" 
        component={MyPoolsScreen}
        initialParams={{ userId }}
        options={{ tabBarLabel: 'My Pools' }}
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
  const showGallery = Boolean(ComponentGalleryScreen);

  return (
    <NavigationContainer ref={navigationRef}>
      <Stack.Navigator
        initialRouteName={showGallery ? 'ComponentGallery' : initialRouteName}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Screen name="Login" component={LoginScreen} />
        <Stack.Screen name="Signup" component={SignupScreen} />
        <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
        <Stack.Screen name="Main" component={MainTabs} initialParams={initialMainParams} />
        <Stack.Screen name="PoolDetail" component={PoolDetailScreen} />
        <Stack.Screen name="EditProfile" component={EditProfileScreen} />
        <Stack.Screen name="ChangePassword" component={ChangePasswordScreen} />
        <Stack.Screen name="AdminEditPicks" component={AdminEditPicksScreen} />
        <Stack.Screen name="ArchivedPools" component={ArchivedPoolsScreen} />
        <Stack.Screen name="TeamPicks" component={TeamPicksScreen} />
        <Stack.Screen name="PlayerPicks" component={PlayerPicksScreen} />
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
          </ConfirmSheetProvider>
          <AppToast />
        </AppProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}