// API Service Layer - Handles all backend communication
// Supports both real API calls and mock data for development

import API from './api';
import { storeTokens, storeUser, getAccessToken, clearAuth } from '../utils/tokenStorage';
import { currentPickTeams, pickedTone, pickTrail, rankMovement } from '../utils/poolPreview';
import { inviteLink } from '../utils/invites';
import {
  MOCK_USERS,
  MOCK_POOLS,
  MOCK_POOL_USER_STATS,
  MOCK_TEAMS,
  MOCK_FIXTURES,
  MOCK_PICKS,
  MOCK_LEADERBOARD,
  MOCK_COMPETITIONS,
  getFixturesByGameweek,
  getUserPickHistory,
  getTeamPickCount,
  getTeamById,
} from './mockData';

// Toggle this to switch between mock and real API
const USE_MOCK_DATA = false;

// Simulate network delay for realistic UX testing
const mockDelay = (ms = 500) => new Promise(resolve => setTimeout(resolve, ms));

// Helper to extract error message from axios error response
// Backend returns errors as { detail: "error message" }
const getErrorMessage = (error) => {
  if (error.response?.data?.detail) {
    return error.response.data.detail;
  }
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  return error.message || 'An unexpected error occurred';
};

// The Error every wrapped call throws. `message` is unchanged from before
// (older screens still show it); `status`, `detail` and `code` are added so
// describeError (src/api/errors.js) can map by status and known detail.
const toApiError = (error) => {
  const apiError = new Error(getErrorMessage(error));
  apiError.status = error.response?.status;
  apiError.detail = error.response?.data?.detail;
  apiError.code = error.code;
  return apiError;
};

// ==================== AUTH ====================

// Emails are case-insensitive - "Michael@email.com" and "michael@email.com"
// are the same account. The backend normalizes too; this just keeps stray
// whitespace/autocapitalization from ever leaving the device.
export const normalizeEmail = (email) => (email || '').trim().toLowerCase();

export const login = async (email, password) => {
  email = normalizeEmail(email);
  if (USE_MOCK_DATA) {
    await mockDelay(800);
    const user = Object.values(MOCK_USERS).find(u => u.email === email);
    if (user && password === 'password123') {
      return { success: true, message: 'Logged in successfully', user: { id: user.id, email: user.email } };
    }
    return { success: false, message: 'Invalid credentials' };
  }

  const formData = new FormData();
  formData.append('email', email);
  formData.append('password', password);
  const res = await API.post('/login', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  if (res.data.success) {
    // Persist the access/refresh token pair so the user stays logged in
    // across app restarts (refresh token lasts the whole season).
    await storeTokens(res.data.access_token, res.data.refresh_token);
    await storeUser(res.data.user);
  }
  return res.data;
};

export const signup = async (userData) => {
  if (USE_MOCK_DATA) {
    await mockDelay(800);
    // Simulate successful signup
    const newId = Object.keys(MOCK_USERS).length + 1;
    return { message: 'User created successfully', user_id: newId };
  }

  const formData = new FormData();
  formData.append('userName', userData.userName);
  formData.append('email', normalizeEmail(userData.email));
  formData.append('password', userData.password);
  formData.append('firstName', userData.firstName);
  formData.append('lastName', userData.lastName);
  try {
    const res = await API.post('/signup', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    if (res.data.success) {
      await storeTokens(res.data.access_token, res.data.refresh_token);
      await storeUser(res.data.user);
    }
    return res.data;
  } catch (error) {
    // Show the server's reason ("Email already in use", "Use at least 8
    // characters...") rather than axios's "Request failed with status code 400".
    throw toApiError(error);
  }
};

// Exchange a Google ID token (from @react-native-google-signin/google-signin)
// for our own JWT pair. Creates an account on first sign-in, or links to an
// existing local account that shares the same email.
export const loginWithGoogle = async (idToken) => {
  if (USE_MOCK_DATA) {
    await mockDelay(500);
    return { success: true, message: 'Logged in successfully', user: { id: 1, email: 'demo@example.com' } };
  }
  const res = await API.post('/google', { id_token: idToken });
  if (res.data.success) {
    await storeTokens(res.data.access_token, res.data.refresh_token);
    await storeUser(res.data.user);
  }
  return res.data;
};

// Exchange an Apple identity token (from expo-apple-authentication) for our
// own JWT pair. email/givenName/familyName are only ever populated by Apple
// on the user's very first authorization - pass through whatever came back,
// which may be nothing on a repeat sign-in.
export const loginWithApple = async (identityToken, email, givenName, familyName) => {
  if (USE_MOCK_DATA) {
    await mockDelay(500);
    return { success: true, message: 'Logged in successfully', user: { id: 1, email: 'demo@example.com' } };
  }
  const res = await API.post('/apple', {
    identity_token: identityToken,
    email: email || undefined,
    given_name: givenName || undefined,
    family_name: familyName || undefined,
  });
  if (res.data.success) {
    await storeTokens(res.data.access_token, res.data.refresh_token);
    await storeUser(res.data.user);
  }
  return res.data;
};

export const logout = async () => {
  if (USE_MOCK_DATA) {
    await mockDelay(300);
    return { message: 'Logged out' };
  }
  try {
    const res = await API.post('/logout');
    return res.data;
  } finally {
    // Tokens are stateless, so logging out client-side is what actually
    // ends the session — do this even if the network call fails.
    await clearAuth();
  }
};

// Permanently deletes the current user's account and everything tied to
// it (App Store requires real deletion, not deactivation). Clears local
// tokens the same way logout does, since the account - and therefore any
// token for it - no longer exists either way.
export const deleteAccount = async () => {
  if (USE_MOCK_DATA) {
    await mockDelay(300);
    return { message: 'Account deleted' };
  }
  try {
    const res = await API.delete('/users/me');
    return res.data;
  } finally {
    await clearAuth();
  }
};

// Called once on app launch to silently resume a persisted session.
// Returns the current user if a stored access/refresh token pair is still
// valid (the API layer transparently refreshes an expired access token),
// or null if the user needs to log in again.
export const restoreSession = async () => {
  if (USE_MOCK_DATA) return null;
  const token = await getAccessToken();
  if (!token) return null;
  try {
    const res = await API.get('/me');
    await storeUser(res.data);
    return res.data;
  } catch (error) {
    return null;
  }
};

// Change the logged-in user's password. On success the backend rotates
// tokens for this device and invalidates every other device's session.
export const changePassword = async (currentPassword, newPassword) => {
  if (USE_MOCK_DATA) {
    await mockDelay(500);
    if (currentPassword !== 'password123') {
      throw new Error('Current password is incorrect');
    }
    return { message: 'Password changed successfully' };
  }
  try {
    const res = await API.post('/users/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
    await storeTokens(res.data.access_token, res.data.refresh_token);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Step 1 of forgot-password: emails a 6-digit code. The backend gives the
// same response whether or not the email has an account.
export const forgotPassword = async (email) => {
  try {
    const res = await API.post('/forgot-password', { email: normalizeEmail(email) });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Step 2 of forgot-password: sets the new password and logs the user in.
export const resetPassword = async (email, code, newPassword) => {
  try {
    const res = await API.post('/reset-password', {
      email: normalizeEmail(email),
      code: code.trim(),
      new_password: newPassword,
    });
    await storeTokens(res.data.access_token, res.data.refresh_token);
    await storeUser(res.data.user);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// ==================== NOTIFICATIONS ====================

export const registerPushToken = async (token, platform) => {
  if (USE_MOCK_DATA) {
    await mockDelay(200);
    return { message: 'Push token registered' };
  }
  try {
    const res = await API.post('/users/me/push-token', { token, platform });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const getNotificationPreferences = async () => {
  if (USE_MOCK_DATA) {
    await mockDelay(200);
    return { notifications_enabled: true, deadline_reminders_enabled: true, result_notifications_enabled: true };
  }
  const res = await API.get('/users/me/notification-preferences');
  return res.data;
};

export const updateNotificationPreferences = async (preferences) => {
  if (USE_MOCK_DATA) {
    await mockDelay(300);
    return { ...preferences };
  }
  try {
    const res = await API.put('/users/me/notification-preferences', preferences);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// ==================== USERS ====================

export const getUser = async (userId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(400);
    const user = MOCK_USERS[userId];
    if (!user) throw new Error('User not found');
    return user;
  }
  const res = await API.get(`/users/${userId}`);
  return res.data;
};

// Update the logged-in user's profile. Only the fields passed are changed:
// { userName, email, firstName, lastName }. Returns the updated user.
// ==================== PROFILE PHOTO ====================
// Michael, 2026-12-17. The photo is a small square JPEG the app makes (see
// utils/profilePhoto.js); the server returns the updated user with its
// signed avatar_url.
export const uploadAvatar = async (base64Jpeg) => {
  try {
    const res = await API.put('/users/me/avatar', { image: base64Jpeg });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const removeAvatar = async () => {
  try {
    const res = await API.delete('/users/me/avatar');
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Full URL for a signed image path from the server, or undefined.
const imageUri = (path) => {
  if (!path) return undefined;
  return /^https?:/.test(path) ? path : `${API.defaults.baseURL.replace(/\/$/, '')}${path}`;
};

// Full URL of a user's (or leaderboard row's) photo, or undefined. The URL
// is signed by the server and changes with every new photo, so it can be
// cached; it needs no auth header.
export const avatarUri = (userOrEntry) => imageUri(userOrEntry?.avatar_url);

// ==================== POOL PICTURE ====================
// Michael, 2027-01-01. The pool's admin sets a picture that replaces the
// format icon. Same square JPEG as profile photos; both calls resolve to
// { image_url } (null after removing).
export const uploadPoolImage = async (poolId, base64Jpeg) => {
  try {
    const res = await API.put(`/pools/${poolId}/image`, { image: base64Jpeg });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const removePoolImage = async (poolId) => {
  try {
    const res = await API.delete(`/pools/${poolId}/image`);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// ==================== PIN TO HOME ====================
// Michael, 2027-01-01. Pinned pools always show on Home, first. Both resolve
// to { pool_id, pinned_at } (null after unpinning).
export const pinPool = async (poolId) => {
  try {
    const res = await API.put(`/pools/${poolId}/pin`);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const unpinPool = async (poolId) => {
  try {
    const res = await API.delete(`/pools/${poolId}/pin`);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// ==================== REPORTS ====================
// Michael, 2027-01-01 (App Store guideline 1.2). kind 'pool_image' with
// poolId, or 'avatar' with userId (the player whose photo it is).
export const reportPicture = async ({ kind, poolId, userId, reason }) => {
  try {
    const body = { kind };
    if (poolId != null) body.pool_id = poolId;
    if (userId != null) body.user_id = userId;
    if (reason) body.reason = reason;
    const res = await API.post('/reports', body);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Full URL of a pool's (or invite preview's) picture, or undefined.
export const poolImageUri = (poolOrInvite) => imageUri(poolOrInvite?.image_url);

export const updateProfile = async (updates) => {
  try {
    const body = { ...updates };
    if (body.email !== undefined) body.email = normalizeEmail(body.email);
    const res = await API.patch('/users/me', body);
    await storeUser({ id: res.data.id, email: res.data.email });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// ==================== POOLS ====================

export const getAllPools = async () => {
  if (USE_MOCK_DATA) {
    await mockDelay(400);
    return MOCK_POOLS;
  }
  const res = await API.get('/pools');
  return res.data;
};

export const getPoolById = async (poolId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(400);
    const pool = MOCK_POOLS.find(p => p.id === poolId);
    if (!pool) throw new Error('Pool not found');
    const usersStats = MOCK_POOL_USER_STATS.filter(s => s.pool_id === poolId);
    return { ...pool, users_stats: usersStats };
  }
  const res = await API.get(`/pools/${poolId}`);
  return res.data;
};

export const getUserPools = async (userId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(400);
    // Mock returns same shape as backend: PoolUserStatsResponse[]
    const userStats = MOCK_POOL_USER_STATS.filter(s => s.user_id === userId);
    return userStats.map(stat => ({
      id: stat.id,
      pool_id: stat.pool_id,
      user_id: stat.user_id,
      lives_left: stat.lives_remaining, // Backend uses lives_left
      eliminated_gameweek: stat.eliminated_gameweek,
      created_at: stat.created_at,
      updated_at: stat.updated_at,
    }));
  }
  // Backend returns: List[PoolUserStatsResponse] with { id, pool_id, user_id, lives_left, eliminated_gameweek, created_at, updated_at }
  const res = await API.get(`/users/${userId}/pools`);
  return res.data;
};

// Helper: Get user pools with full pool details (makes additional calls)
const buildPoolPreview = ({ poolPicks, poolFixtures, poolTeams, leaderboard, userId, hasLives, gameweek }) => {
  try {
    const fixturesById = Object.fromEntries(poolFixtures.map((f) => [f.id, f]));
    const teamsById = Object.fromEntries((poolTeams || []).map((t) => [t.id, t]));
    const trail = pickTrail({ poolPicks, fixturesById, teamsById, userId, gameweek });
    return {
      trail,
      pickedTone: pickedTone(trail.filter((t) => t.gameweek === gameweek).map((t) => t.result)),
      movement: rankMovement({ poolPicks, fixturesById, leaderboard, userId, hasLives }),
      currentPicks: currentPickTeams({ poolPicks, fixturesById, teamsById, userId, gameweek }),
    };
  } catch (error) {
    return null; // the card just shows less
  }
};

export const getUserPoolsWithDetails = async (userId) => {
  const userPoolStats = await getUserPools(userId);
  
  // Fetch full pool details for each pool the user is in
  const poolsWithDetails = await Promise.all(
    userPoolStats.map(async (stats) => {
      try {
        // First get pool to know competition_id
        const pool = await getPoolById(stats.pool_id);
        
        // Then fetch remaining data in parallel
        const [leaderboard, poolPicks, poolFixtures, poolTeams] = await Promise.all([
          getPoolLeaderboard(stats.pool_id),
          getPoolPicks(stats.pool_id),
          pool?.competition_id ? getFixtures({ league: pool.competition_id }) : Promise.resolve([]),
          // Team names for the home screen's pick chips; optional.
          pool?.competition_id ? getTeams(pool.competition_id).catch(() => []) : Promise.resolve([]),
        ]);
        
        // Calculate current gameweek from fixtures
        const now = new Date();
        const upcomingFixtures = poolFixtures
          .filter(f => new Date(f.kickoff_time) > now)
          .sort((a, b) => new Date(a.kickoff_time) - new Date(b.kickoff_time));
        const currentGameweek = upcomingFixtures[0]?.gameweek || 1;
        
        // Find earliest kickoff for deadline
        const currentGwFixtures = poolFixtures.filter(f => f.gameweek === currentGameweek);
        const earliestKickoff = currentGwFixtures
          .map(f => new Date(f.kickoff_time))
          .sort((a, b) => a - b)[0] || null;
        
        // Calculate user rank from leaderboard
        const userRank = leaderboard.findIndex(e => e.user_id === userId) + 1 || null;
        
        // Check if user has pick for current gameweek
        const userCurrentPick = poolPicks.find(p => {
          const fixture = poolFixtures.find(f => f.id === p.fixture_id);
          return p.user_id === userId && fixture?.gameweek === currentGameweek;
        });
        
        return {
          ...pool,
          user_stats: {
            lives_left: stats.lives_left,
            total_points: stats.total_points,
            eliminated_gameweek: stats.eliminated_gameweek,
            rank: userRank,
          },
          // When you pinned it to Home, or null (Michael, 2027-01-01).
          pinned_at: stats.pinned_at ?? null,
          currentGameweek,
          earliestKickoff,
          hasCurrentPick: !!userCurrentPick,
          playerCount: leaderboard.length,
          // The large home-screen card's preview (Michael, 2026-12-17).
          preview: buildPoolPreview({ poolPicks, poolFixtures, poolTeams, leaderboard, userId, hasLives: pool?.has_lives !== false, gameweek: currentGameweek }),
        };
      } catch (error) {
        console.error(`Failed to fetch pool ${stats.pool_id}:`, error);
        return null;
      }
    })
  );
  
  return poolsWithDetails.filter(Boolean);
};

export const joinPool = async (poolId, userId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(600);
    const pool = MOCK_POOLS.find(p => p.id === poolId);
    if (!pool) throw new Error('Pool not found');
    return {
      id: MOCK_POOL_USER_STATS.length + 1,
      pool_id: poolId,
      user_id: userId,
      lives_left: pool.total_lives,
      eliminated_gameweek: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }
  const res = await API.post(`/pools/${poolId}/join`, { user_id: userId });
  return res.data;
};

// Join pool by session code
export const joinPoolByCode = async (sessionCode, userId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(600);
    const pool = MOCK_POOLS.find(p => p.session_code === sessionCode);
    if (!pool) throw new Error('Invalid session code');
    return {
      id: MOCK_POOL_USER_STATS.length + 1,
      pool_id: pool.id,
      user_id: userId,
      lives_left: pool.total_lives,
      eliminated_gameweek: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
  }
  try {
    const res = await API.post('/pools/join_by_code', { user_id: userId, session_code: sessionCode });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Public preview of a pool from its invite code, for the "Join <pool>?"
// screen: { code, name, format, competition, players }.
export const getInvite = async (code) => {
  try {
    const res = await API.get(`/invites/${encodeURIComponent(code)}`);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// The link a pool's QR code holds (https://<API host>/join/<CODE>).
export const poolInviteLink = (code) => inviteLink(code, API.defaults.baseURL);

export const createPool = async (poolData) => {
  if (USE_MOCK_DATA) {
    await mockDelay(600);
    const newPool = {
      id: MOCK_POOLS.length + 1,
      ...poolData,
    };
    return newPool;
  }
  // Backend PoolCreate schema expects: { name, description?, competition_id, start_gameweek?, max_picks_per_team?, total_lives?, created_by }
  // Rename creator_id to created_by for backend, remove session_code (backend generates it)
  const { session_code, creator_id, ...rest } = poolData;
  const backendPoolData = {
    ...rest,
    created_by: creator_id, // Backend expects created_by, not creator_id
  };
  try {
    const res = await API.post('/pools/create', backendPoolData);
    return res.data; // Backend returns pool with session_code
  } catch (error) {
    throw toApiError(error);
  }
};

// Leave a pool (user removes themselves from pool)
export const leavePool = async (poolId, userId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(500);
    return { message: 'Successfully left the pool' };
  }
  try {
    const res = await API.delete(`/pools/${poolId}/leave`, { params: { user_id: userId } });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Delete a pool (only creator can delete)
export const deletePool = async (poolId, userId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(500);
    return { message: 'Pool deleted successfully' };
  }
  try {
    const res = await API.delete(`/pools/${poolId}`, { params: { user_id: userId } });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const getPoolLeaderboard = async (poolId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(400);
    // Return mock data in backend's shape: LeaderboardEntry
    return MOCK_LEADERBOARD.map(entry => ({
      user_id: entry.user_id,
      username: entry.username,
      lives_left: entry.lives_remaining, // Backend uses lives_left
      total_points: entry.points,        // Backend uses total_points
      eliminated_gameweek: entry.eliminated_gameweek,
      is_eliminated: entry.is_eliminated,
      rank: entry.rank,
    }));
  }
  // Backend returns: List[LeaderboardEntry] with { user_id, username, lives_left, total_points, goal_difference, eliminated_gameweek, is_eliminated, rank }
  const res = await API.get(`/pools/${poolId}/leaderboard`);
  return res.data;
};

// Every team in the pool's league, ranked by points players in this pool
// have earned picking them. Returns: [{ team_id, team_name, short_name, logo,
// total_points, goal_difference, times_picked, wins, draws, losses, rank }]
export const getTeamLeaderboard = async (poolId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(400);
    return [];
  }
  try {
    const res = await API.get(`/pools/${poolId}/team-leaderboard`);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Every pick of one team in a pool. Returns: { team_id, team_name, logo,
// picks: [{ pick_id, user_id, username, gameweek, is_home, opponent_name,
// opponent_logo, team_goals, opponent_goals, result, points }] }
export const getTeamPicks = async (poolId, teamId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(400);
    return { team_id: teamId, team_name: '', logo: null, picks: [] };
  }
  try {
    const res = await API.get(`/pools/${poolId}/team-leaderboard/${teamId}`);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// ==================== DOUBLE WEEKS ====================
// Points-only pools: a member can switch on a gameweek with two picks.

const NO_DOUBLE_WEEKS = { allowance: 0, used: 0, remaining: 0, active_gameweeks: [] };

// Returns { allowance, used, remaining, active_gameweeks: [gw, ...] }
export const getDoubleWeeks = async (poolId) => {
  if (USE_MOCK_DATA) return NO_DOUBLE_WEEKS;
  try {
    const res = await API.get(`/pools/${poolId}/double-weeks/me`);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const activateDoubleWeek = async (poolId, gameweek) => {
  try {
    const res = await API.post(`/pools/${poolId}/double-weeks`, { gameweek });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Switch on a double week and save its picks in one request, so a double
// week is never used up without both teams. `picks` is
// [{ team_id, fixture_id }]: both teams, or just the second if a pick was
// already made that gameweek. Returns the new double-week status.
export const playDoubleWeek = async (poolId, gameweek, picks) => {
  try {
    const res = await API.post(`/pools/${poolId}/double-weeks/picks`, { gameweek, picks });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Also removes the second pick for that week if it hasn't kicked off.
export const deactivateDoubleWeek = async (poolId, gameweek) => {
  try {
    const res = await API.delete(`/pools/${poolId}/double-weeks/${gameweek}`);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Pool admin only: how many double weeks each member gets (0 = off).
export const setDoubleWeekAllowance = async (poolId, doubleWeeks) => {
  try {
    const res = await API.put(`/pools/${poolId}/double-weeks/allowance`, { double_weeks: doubleWeeks });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Pool admin: every member's double week allowance and usage
export const getMemberDoubleWeeks = async (poolId) => {
  try {
    const res = await API.get(`/pools/${poolId}/double-weeks/members`);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// Pool admin: give one member their own number (null = back to the pool's)
export const setMemberDoubleWeeks = async (poolId, memberId, doubleWeeks) => {
  try {
    const res = await API.put(`/pools/${poolId}/double-weeks/members/${memberId}`, { double_weeks: doubleWeeks });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// ==================== COMPETITIONS ====================

export const getCompetitions = async () => {
  if (USE_MOCK_DATA) {
    await mockDelay(300);
    return MOCK_COMPETITIONS;
  }
  const res = await API.get('/competitions/leagues');
  return res.data;
};

// A competition's API-Football league id (competitions.external_id), which
// picks the pool's league theme. Cached for the session: it never changes.
const leagueIdCache = new Map();
export const getLeagueId = async (competitionId) => {
  if (!competitionId) return null;
  if (leagueIdCache.has(competitionId)) return leagueIdCache.get(competitionId);
  if (USE_MOCK_DATA) return null;
  const res = await API.get(`/competitions/leagues/${competitionId}`);
  const leagueId = res.data?.external_id ?? null;
  leagueIdCache.set(competitionId, leagueId);
  return leagueId;
};
// Synchronous read of the cache, so a pool opened before can theme its
// first frame.
export const cachedLeagueId = (competitionId) => leagueIdCache.get(competitionId);

// Valid range/default for max_picks_per_team in a league, given how many
// gameweeks remain and how many teams exist - so a pool can't be set up
// with a limit too low to reach the end of the season.
export const getPickLimits = async (leagueId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(200);
    return { min_max_picks_per_team: 1, default_max_picks_per_team: 2 };
  }
  const res = await API.get(`/competitions/leagues/${leagueId}/pick-limits`);
  return res.data;
};

// ==================== TEAMS ====================

export const getTeams = async (competitionId = null) => {
  if (USE_MOCK_DATA) {
    await mockDelay(400);
    if (competitionId) {
      return MOCK_TEAMS.filter(t => t.competition_id === competitionId);
    }
    return MOCK_TEAMS;
  }
  const params = competitionId ? { league: competitionId } : {};
  const res = await API.get('/competitions/teams', { params });
  return res.data;
};

// ==================== FIXTURES ====================

export const getFixtures = async (filters = {}) => {
  if (USE_MOCK_DATA) {
    await mockDelay(400);
    let fixtures = [...MOCK_FIXTURES];
    if (filters.gameweek) {
      fixtures = getFixturesByGameweek(filters.gameweek);
    }
    if (filters.league) {
      fixtures = fixtures.filter(f => f.competition_id === filters.league);
    }
    return fixtures;
  }
  const res = await API.get('/competitions/fixtures', { params: filters });
  return res.data;
};

export const getFixtureById = async (fixtureId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(300);
    const fixture = MOCK_FIXTURES.find(f => f.id === fixtureId);
    if (!fixture) throw new Error('Fixture not found');
    return fixture;
  }
  const res = await API.get(`/competitions/fixtures/${fixtureId}`);
  return res.data;
};

// ==================== PICKS ====================

export const createPick = async (pickData) => {
  if (USE_MOCK_DATA) {
    await mockDelay(600);
    // Validate pick
    const pool = MOCK_POOLS.find(p => p.id === pickData.pool_id);
    if (!pool) throw new Error('Pool not found');

    const teamPickCount = getTeamPickCount(pickData.user_id, pickData.pool_id, pickData.team_id);
    if (teamPickCount >= pool.max_picks_per_team) {
      throw new Error(`You've already picked this team the maximum of ${pool.max_picks_per_team} times`);
    }

    const newPick = {
      id: MOCK_PICKS.length + 1,
      ...pickData,
      competition_id: pool.competition_id,
      result: null,
      points: null,
      created_at: new Date().toISOString(),
    };
    return newPick;
  }
  try {
    const res = await API.post('/picks/', pickData);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const getUserPicks = async (userId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(400);
    return MOCK_PICKS.filter(p => p.user_id === userId).map(pick => ({
      ...pick,
      team: getTeamById(pick.team_id),
    }));
  }
  const res = await API.get(`/picks/user/${userId}`);
  return res.data;
};

export const getPoolPicks = async (poolId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(400);
    return MOCK_PICKS.filter(p => p.pool_id === poolId);
  }
  const res = await API.get(`/picks/pool/${poolId}`);
  return res.data;
};

// Clear your picks for a gameweek that haven't kicked off (Michael,
// 2026-12-29). Returns { removed: [ids], double_week_off }.
export const removeGameweekPicks = async (poolId, gameweek) => {
  try {
    const res = await API.delete(`/picks/pool/${poolId}/gameweek/${gameweek}`);
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const updatePick = async (pickId, updateData) => {
  if (USE_MOCK_DATA) {
    await mockDelay(500);
    const pick = MOCK_PICKS.find(p => p.id === pickId);
    if (!pick) throw new Error('Pick not found');
    return { ...pick, ...updateData };
  }
  const res = await API.put(`/picks/${pickId}`, updateData);
  return res.data;
};

// ==================== ADMIN ====================

// Add or correct another user's picks in a pool. Only the pool's creator
// can call this (enforced server-side via JWT, not anything sent here).
// picks: [{ fixture_id, team_id }, ...] - gameweeks not included are left
// untouched. Backend replays the user's full pick history afterward, so
// the response reflects fully recomputed lives/points, not just a delta.
export const adminSetUserPicks = async (poolId, userId, picks) => {
  if (USE_MOCK_DATA) {
    await mockDelay(600);
    return {
      pool_id: poolId, user_id: userId, picks_applied: picks.length,
      lives_left: 3, total_points: 0, eliminated_gameweek: null, gameweeks_replayed: [],
    };
  }
  try {
    const res = await API.put(`/admin/pools/${poolId}/users/${userId}/picks`, { picks });
    return res.data;
  } catch (error) {
    throw toApiError(error);
  }
};

// ==================== HELPER FUNCTIONS ====================

// Get enriched data for the pool detail screen
export const getHomeScreenData = async (userId, poolId) => {
  if (USE_MOCK_DATA) {
    await mockDelay(600);
    
    const user = MOCK_USERS[userId];
    const userPoolStats = MOCK_POOL_USER_STATS.find(
      s => s.user_id === userId && s.pool_id === poolId
    );
    const pool = MOCK_POOLS.find(p => p.id === poolId);
    // Transform leaderboard to backend shape
    const leaderboard = MOCK_LEADERBOARD.map(entry => ({
      user_id: entry.user_id,
      username: entry.username,
      lives_left: entry.lives_remaining,
      total_points: entry.points,
      eliminated_gameweek: entry.eliminated_gameweek,
      is_eliminated: entry.is_eliminated,
      rank: entry.rank,
    }));
    const currentGameweek = 18;
    const fixtures = getFixturesByGameweek(currentGameweek);
    const userPicks = getUserPickHistory(userId, poolId);
    const teams = MOCK_TEAMS.filter(t => t.competition_id === pool?.competition_id);

    // Add pick count to teams
    const teamsWithPickCount = teams.map(team => ({
      ...team,
      usedCount: getTeamPickCount(userId, poolId, team.id),
      nextMatch: fixtures.find(
        f => f.home_team_id === team.id || f.away_team_id === team.id
      )?.displayName || 'No upcoming match',
    }));

    // Return userStats in backend shape (lives_left not lives_remaining)
    return {
      user: {
        ...user,
        livesLeft: userPoolStats?.lives_remaining || pool?.total_lives || 3,
        isEliminated: userPoolStats?.lives_remaining === 0,
      },
      pool,
      userStats: userPoolStats ? {
        ...userPoolStats,
        lives_left: userPoolStats.lives_remaining, // Map to backend field name
      } : null,
      leaderboard,
      currentGameweek,
      fixtures,
      userPicks,
      teams: teamsWithPickCount,
    };
  }

  // Real API calls - fetch pool first to get competition_id
  const pool = await getPoolById(poolId);
  
  const [user, leaderboard, teamsRaw, fixturesRaw, allPoolPicks, doubleWeeks] = await Promise.all([
    getUser(userId),
    getPoolLeaderboard(poolId),
    getTeams(pool?.competition_id),
    getFixtures({ league: pool?.competition_id }),
    getPoolPicks(poolId),
    pool?.has_lives === false
      ? getDoubleWeeks(poolId).catch(() => NO_DOUBLE_WEEKS)
      : Promise.resolve(NO_DOUBLE_WEEKS),
  ]);

  // Find user's stats from pool data
  const userStats = pool?.users_stats?.find(s => s.user_id === userId) || null;
  
  // Get user's picks for this pool to calculate used counts
  const userPoolPicks = allPoolPicks.filter(p => p.user_id === userId);
  
  // Enrich all picks with gameweek from their fixture
  const allPicksWithGameweek = allPoolPicks.map(pick => {
    const fixture = fixturesRaw.find(f => f.id === pick.fixture_id);
    return {
      ...pick,
      gameweek: fixture?.gameweek || null,
    };
  });
  
  // Calculate current gameweek from fixtures (first fixture that hasn't started yet)
  const now = new Date();
  const upcomingFixtures = fixturesRaw
    .filter(f => new Date(f.kickoff_time) > now)
    .sort((a, b) => new Date(a.kickoff_time) - new Date(b.kickoff_time));
  const currentGameweek = upcomingFixtures[0]?.gameweek || 1;
  
  // Find earliest kickoff in current gameweek for deadline
  const currentGwFixtures = fixturesRaw.filter(f => f.gameweek === currentGameweek);
  const earliestKickoff = currentGwFixtures
    .map(f => new Date(f.kickoff_time))
    .sort((a, b) => a - b)[0] || null;
  
  // Helper to get team name by ID
  const getTeamName = (teamId) => {
    const team = teamsRaw.find(t => t.id === teamId);
    return team?.short_name || team?.name || 'TBD';
  };
  
  // Enrich teams with next match info and used count
  const teams = teamsRaw.map(team => {
    // Find fixture where this team plays (home or away)
    const nextFixture = fixturesRaw.find(
      f => f.home_team_id === team.id || f.away_team_id === team.id
    );
    
    // Calculate how many times user has picked this team
    const usedCount = userPoolPicks.filter(p => p.team_id === team.id).length;
    
    // Build display name for next match
    let nextMatch = 'No upcoming match';
    if (nextFixture) {
      const homeTeamName = getTeamName(nextFixture.home_team_id);
      const awayTeamName = getTeamName(nextFixture.away_team_id);
      nextMatch = `${homeTeamName} vs ${awayTeamName}`;
    }
    
    return {
      ...team,
      usedCount,
      nextMatch,
    };
  });

  // Check if user has made pick for current gameweek
  const userCurrentGwPick = allPicksWithGameweek.find(
    p => p.user_id === userId && p.gameweek === currentGameweek
  );

  return {
    user,
    pool,
    userStats,
    leaderboard,
    currentGameweek,
    earliestKickoff, // For deadline display
    fixtures: fixturesRaw,
    userPicks: userPoolPicks.map(p => {
      const fixture = fixturesRaw.find(f => f.id === p.fixture_id);
      return { ...p, gameweek: fixture?.gameweek || null };
    }),
    allPoolPicks: allPicksWithGameweek, // All picks for history
    hasCurrentPick: !!userCurrentGwPick, // Whether user has made pick for current GW
    teams,
    doubleWeeks,
  };
};

// Latest and minimum app versions per platform, for the "Update
// available" prompt (Michael, 2026-12-22). Null on any failure: the prompt
// just doesn't show.
export const getAppVersion = async () => {
  try {
    const res = await API.get('/app-version');
    return res.data;
  } catch (e) {
    return null;
  }
};

export default {
  getAppVersion,
  login,
  signup,
  loginWithGoogle,
  loginWithApple,
  logout,
  deleteAccount,
  restoreSession,
  changePassword,
  forgotPassword,
  resetPassword,
  getUser,
  updateProfile,
  getAllPools,
  getPoolById,
  getUserPools,
  getUserPoolsWithDetails,
  uploadAvatar,
  removeAvatar,
  avatarUri,
  uploadPoolImage,
  removePoolImage,
  poolImageUri,
  pinPool,
  unpinPool,
  reportPicture,
  joinPool,
  joinPoolByCode,
  getInvite,
  poolInviteLink,
  createPool,
  leavePool,
  deletePool,
  getPoolLeaderboard,
  getTeamLeaderboard,
  getTeamPicks,
  getDoubleWeeks,
  activateDoubleWeek,
  playDoubleWeek,
  deactivateDoubleWeek,
  setDoubleWeekAllowance,
  getMemberDoubleWeeks,
  setMemberDoubleWeeks,
  getCompetitions,
  getLeagueId,
  cachedLeagueId,
  getPickLimits,
  getTeams,
  getFixtures,
  getFixtureById,
  createPick,
  getUserPicks,
  getPoolPicks,
  updatePick,
  removeGameweekPicks,
  getHomeScreenData,
  registerPushToken,
  getNotificationPreferences,
  updateNotificationPreferences,
  adminSetUserPicks,
};
