// Mock the API module before importing apiService
jest.mock('../src/api/api', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  },
}));

import API from '../src/api/api';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  login,
  signup,
  logout,
  getUser,
  getAllPools,
  getPoolById,
  getUserPools,
  joinPool,
  joinPoolByCode,
  createPool,
  leavePool,
  deletePool,
  getPoolLeaderboard,
  getTeamLeaderboard,
  getTeamPicks,
  getDoubleWeeks,
  activateDoubleWeek,
  playDoubleWeek,
  getLeagueId,
  cachedLeagueId,
  deactivateDoubleWeek,
  setDoubleWeekAllowance,
  getMemberDoubleWeeks,
  setMemberDoubleWeeks,
  normalizeEmail,
  forgotPassword,
  resetPassword,
  updateProfile,
  getCompetitions,
  getTeams,
  getFixtures,
  getFixtureById,
  createPick,
  getUserPicks,
  getPoolPicks,
  updatePick,
} from '../src/api/apiService';

beforeEach(() => {
  jest.clearAllMocks();
  AsyncStorage.clear();
});

// ==================== AUTH ====================
describe('Auth API', () => {
  describe('login', () => {
    it('sends form data and stores tokens on success', async () => {
      API.post.mockResolvedValueOnce({
        data: {
          success: true,
          access_token: 'at_123',
          refresh_token: 'rt_456',
          user: { id: 1, email: 'test@test.com' },
        },
      });

      const result = await login('test@test.com', 'password');

      expect(API.post).toHaveBeenCalledWith('/login', expect.any(FormData), {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      expect(result.success).toBe(true);
      expect(result.access_token).toBe('at_123');
      // Tokens should be stored
      expect(AsyncStorage.multiSet).toHaveBeenCalled();
    });

    it('does not store tokens on failed login', async () => {
      API.post.mockResolvedValueOnce({
        data: { success: false, message: 'Invalid credentials' },
      });

      const result = await login('bad@test.com', 'wrong');

      expect(result.success).toBe(false);
      expect(AsyncStorage.multiSet).not.toHaveBeenCalled();
    });

    it('propagates network errors', async () => {
      API.post.mockRejectedValueOnce(new Error('Network Error'));
      await expect(login('test@test.com', 'pass')).rejects.toThrow('Network Error');
    });

    it('sends the email trimmed and lowercased', async () => {
      API.post.mockResolvedValueOnce({ data: { success: false } });

      await login('  Michael@Email.com ', 'pass');

      const formData = API.post.mock.calls[0][1];
      expect(formData.get('email')).toBe('michael@email.com');
    });
  });

  describe('forgotPassword', () => {
    it('posts the normalized email', async () => {
      API.post.mockResolvedValueOnce({ data: { message: 'sent' } });

      await forgotPassword(' Michael@Email.com ');

      expect(API.post).toHaveBeenCalledWith('/forgot-password', { email: 'michael@email.com' });
    });

    it('surfaces the backend error detail', async () => {
      API.post.mockRejectedValueOnce({ response: { data: { detail: 'Password reset is temporarily unavailable' } } });
      await expect(forgotPassword('a@b.com')).rejects.toThrow('Password reset is temporarily unavailable');
    });
  });

  describe('resetPassword', () => {
    it('posts the code and new password, then stores tokens', async () => {
      API.post.mockResolvedValueOnce({
        data: { success: true, access_token: 'at', refresh_token: 'rt', user: { id: 1, email: 'a@b.com' } },
      });

      await resetPassword('A@B.com', ' 123456 ', 'newpassword1');

      expect(API.post).toHaveBeenCalledWith('/reset-password', {
        email: 'a@b.com', code: '123456', new_password: 'newpassword1',
      });
      expect(AsyncStorage.multiSet).toHaveBeenCalled();
    });
  });

  describe('updateProfile', () => {
    it('patches /users/me with a normalized email', async () => {
      API.patch.mockResolvedValueOnce({ data: { id: 1, userName: 'mike', email: 'new@b.com' } });

      const user = await updateProfile({ userName: 'mike', email: 'New@B.com' });

      expect(API.patch).toHaveBeenCalledWith('/users/me', { userName: 'mike', email: 'new@b.com' });
      expect(user.userName).toBe('mike');
    });
  });

  describe('normalizeEmail', () => {
    it('trims and lowercases', () => {
      expect(normalizeEmail(' Michael@Email.COM ')).toBe('michael@email.com');
    });

    it('tolerates empty input', () => {
      expect(normalizeEmail(undefined)).toBe('');
    });
  });

  describe('signup', () => {
    it('sends user data as form data', async () => {
      API.post.mockResolvedValueOnce({
        data: { message: 'User created', user_id: 5 },
      });

      const result = await signup({
        userName: 'testuser',
        email: 'test@test.com',
        password: 'pass1234',
        firstName: 'Test',
        lastName: 'User',
      });

      expect(API.post).toHaveBeenCalledWith('/signup', expect.any(FormData), {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      expect(result.user_id).toBe(5);
    });

    it('throws the server\'s reason instead of the generic axios message', async () => {
      API.post.mockRejectedValueOnce({
        message: 'Request failed with status code 400',
        response: { status: 400, data: { detail: 'Use at least 8 characters for your password.' } },
      });

      await expect(signup({
        userName: 'shorty',
        email: 'short@test.com',
        password: 'short',
        firstName: 'S',
        lastName: 'P',
      })).rejects.toThrow('Use at least 8 characters for your password.');
    });
  });

  describe('thrown errors', () => {
    it('keep the old message and add status, detail and code for describeError', async () => {
      API.post.mockRejectedValueOnce({
        message: 'Request failed with status code 404',
        code: 'ERR_BAD_REQUEST',
        response: { status: 404, data: { detail: 'Invalid session code' } },
      });

      const error = await joinPoolByCode('ABC123', 1).catch((e) => e);

      expect(error).toBeInstanceOf(Error);
      expect(error.message).toBe('Invalid session code');
      expect(error.status).toBe(404);
      expect(error.detail).toBe('Invalid session code');
      expect(error.code).toBe('ERR_BAD_REQUEST');
    });

    it('leave status undefined when there was no response (offline)', async () => {
      API.delete.mockRejectedValueOnce({ message: 'Network Error', code: 'ERR_NETWORK' });

      const error = await leavePool(1, 1).catch((e) => e);

      expect(error.message).toBe('Network Error');
      expect(error.status).toBeUndefined();
      expect(error.code).toBe('ERR_NETWORK');
    });
  });

  describe('logout', () => {
    it('calls /logout and clears auth', async () => {
      API.post.mockResolvedValueOnce({ data: { message: 'Logged out' } });

      await logout();

      expect(API.post).toHaveBeenCalledWith('/logout');
      expect(AsyncStorage.multiRemove).toHaveBeenCalled();
    });

    it('clears auth even if /logout request fails', async () => {
      API.post.mockRejectedValueOnce(new Error('Server error'));

      // Error propagates (no catch, only finally), but clearAuth still runs
      await expect(logout()).rejects.toThrow('Server error');
      expect(AsyncStorage.multiRemove).toHaveBeenCalled();
    });
  });
});

// ==================== USERS ====================
describe('Users API', () => {
  it('getUser fetches user by ID', async () => {
    API.get.mockResolvedValueOnce({ data: { id: 1, email: 'test@test.com' } });

    const user = await getUser(1);

    expect(API.get).toHaveBeenCalledWith('/users/1');
    expect(user.id).toBe(1);
  });
});

// ==================== POOLS ====================
describe('Pools API', () => {
  it('getAllPools fetches all pools', async () => {
    API.get.mockResolvedValueOnce({ data: [{ id: 1, name: 'Pool A' }] });

    const pools = await getAllPools();

    expect(API.get).toHaveBeenCalledWith('/pools');
    expect(pools).toHaveLength(1);
  });

  it('getPoolById fetches a specific pool', async () => {
    API.get.mockResolvedValueOnce({
      data: { id: 1, name: 'Pool A', users_stats: [] },
    });

    const pool = await getPoolById(1);

    expect(API.get).toHaveBeenCalledWith('/pools/1');
    expect(pool.name).toBe('Pool A');
  });

  it('getUserPools fetches pools for a user', async () => {
    API.get.mockResolvedValueOnce({
      data: [{ pool_id: 1, user_id: 5, lives_left: 3 }],
    });

    const pools = await getUserPools(5);

    expect(API.get).toHaveBeenCalledWith('/users/5/pools');
    expect(pools[0].lives_left).toBe(3);
  });

  it('joinPool sends POST with user_id', async () => {
    API.post.mockResolvedValueOnce({
      data: { pool_id: 1, user_id: 5, lives_left: 3 },
    });

    const result = await joinPool(1, 5);

    expect(API.post).toHaveBeenCalledWith('/pools/1/join', { user_id: 5 });
    expect(result.lives_left).toBe(3);
  });

  it('joinPoolByCode sends session code', async () => {
    API.post.mockResolvedValueOnce({
      data: { pool_id: 1, user_id: 5 },
    });

    const result = await joinPoolByCode('ABC123', 5);

    expect(API.post).toHaveBeenCalledWith('/pools/join_by_code', {
      user_id: 5,
      session_code: 'ABC123',
    });
  });

  it('joinPoolByCode throws readable error on failure', async () => {
    API.post.mockRejectedValueOnce({
      response: { data: { detail: 'Invalid session code' } },
    });

    await expect(joinPoolByCode('BAD', 5)).rejects.toThrow('Invalid session code');
  });

  it('createPool maps creator_id to created_by', async () => {
    API.post.mockResolvedValueOnce({
      data: { id: 1, name: 'New Pool', session_code: 'XYZ' },
    });

    const result = await createPool({
      name: 'New Pool',
      competition_id: 1,
      creator_id: 5,
      total_lives: 3,
    });

    // Should send created_by, not creator_id
    expect(API.post).toHaveBeenCalledWith('/pools/create', {
      name: 'New Pool',
      competition_id: 1,
      created_by: 5,
      total_lives: 3,
    });
    expect(result.session_code).toBe('XYZ');
  });

  it('leavePool sends DELETE with user_id param', async () => {
    API.delete.mockResolvedValueOnce({ data: { message: 'Left pool' } });

    await leavePool(1, 5);

    expect(API.delete).toHaveBeenCalledWith('/pools/1/leave', { params: { user_id: 5 } });
  });

  it('deletePool sends DELETE with user_id param', async () => {
    API.delete.mockResolvedValueOnce({ data: { message: 'Deleted' } });

    await deletePool(1, 5);

    expect(API.delete).toHaveBeenCalledWith('/pools/1', { params: { user_id: 5 } });
  });

  it('getPoolLeaderboard returns leaderboard data', async () => {
    API.get.mockResolvedValueOnce({
      data: [{ user_id: 1, lives_left: 3, total_points: 10, rank: 1 }],
    });

    const lb = await getPoolLeaderboard(1);

    expect(API.get).toHaveBeenCalledWith('/pools/1/leaderboard');
    expect(lb[0].rank).toBe(1);
  });

  it('getTeamLeaderboard calls the team leaderboard endpoint', async () => {
    API.get.mockResolvedValueOnce({
      data: [{ team_id: 7, team_name: 'Arsenal', total_points: 6, rank: 1 }],
    });

    const board = await getTeamLeaderboard(1);

    expect(API.get).toHaveBeenCalledWith('/pools/1/team-leaderboard');
    expect(board[0].team_name).toBe('Arsenal');
  });

  it('getDoubleWeeks fetches the caller\'s status', async () => {
    API.get.mockResolvedValueOnce({ data: { allowance: 2, used: 0, remaining: 2, active_gameweeks: [] } });
    const status = await getDoubleWeeks(1);
    expect(API.get).toHaveBeenCalledWith('/pools/1/double-weeks/me');
    expect(status.remaining).toBe(2);
  });

  it('activateDoubleWeek posts the gameweek', async () => {
    API.post.mockResolvedValueOnce({ data: { allowance: 2, used: 1, remaining: 1, active_gameweeks: [5] } });
    await activateDoubleWeek(1, 5);
    expect(API.post).toHaveBeenCalledWith('/pools/1/double-weeks', { gameweek: 5 });
  });

  it('playDoubleWeek posts the gameweek and both picks together', async () => {
    API.post.mockResolvedValueOnce({ data: { allowance: 2, used: 1, remaining: 1, active_gameweeks: [5] } });
    const picks = [
      { team_id: 10, fixture_id: 100 },
      { team_id: 11, fixture_id: 100 },
    ];
    const status = await playDoubleWeek(1, 5, picks);
    expect(API.post).toHaveBeenCalledWith('/pools/1/double-weeks/picks', { gameweek: 5, picks });
    expect(status.active_gameweeks).toEqual([5]);
  });

  it('playDoubleWeek turns a 400 into the server message', async () => {
    API.post.mockRejectedValueOnce({ response: { status: 400, data: { detail: 'You have no double weeks left in this pool' } } });
    await expect(playDoubleWeek(1, 5, [{ team_id: 10, fixture_id: 100 }])).rejects.toThrow(
      'You have no double weeks left in this pool'
    );
  });

  it('deactivateDoubleWeek deletes the gameweek', async () => {
    API.delete.mockResolvedValueOnce({ data: { allowance: 2, used: 0, remaining: 2, active_gameweeks: [] } });
    await deactivateDoubleWeek(1, 5);
    expect(API.delete).toHaveBeenCalledWith('/pools/1/double-weeks/5');
  });

  it('setDoubleWeekAllowance puts the new amount', async () => {
    API.put.mockResolvedValueOnce({ data: { pool_id: 1, double_weeks: 3 } });
    await setDoubleWeekAllowance(1, 3);
    expect(API.put).toHaveBeenCalledWith('/pools/1/double-weeks/allowance', { double_weeks: 3 });
  });

  it('getMemberDoubleWeeks lists members', async () => {
    API.get.mockResolvedValueOnce({ data: [{ user_id: 2, username: 'bob', allowance: 6, used: 0, is_custom: true }] });
    const res = await getMemberDoubleWeeks(1);
    expect(API.get).toHaveBeenCalledWith('/pools/1/double-weeks/members');
    expect(res[0].allowance).toBe(6);
  });

  it('setMemberDoubleWeeks puts the number, or null to reset', async () => {
    API.put.mockResolvedValue({ data: {} });
    await setMemberDoubleWeeks(1, 2, 6);
    expect(API.put).toHaveBeenCalledWith('/pools/1/double-weeks/members/2', { double_weeks: 6 });
    await setMemberDoubleWeeks(1, 2, null);
    expect(API.put).toHaveBeenCalledWith('/pools/1/double-weeks/members/2', { double_weeks: null });
  });

  it('activateDoubleWeek surfaces the backend error', async () => {
    API.post.mockRejectedValueOnce({ response: { data: { detail: 'You have no double weeks left in this pool' } } });
    await expect(activateDoubleWeek(1, 5)).rejects.toThrow('You have no double weeks left in this pool');
  });

  it('getTeamPicks calls the per-team endpoint', async () => {
    API.get.mockResolvedValueOnce({
      data: { team_id: 7, team_name: 'Arsenal', picks: [{ pick_id: 1, gameweek: 3, points: 3 }] },
    });

    const data = await getTeamPicks(1, 7);

    expect(API.get).toHaveBeenCalledWith('/pools/1/team-leaderboard/7');
    expect(data.picks).toHaveLength(1);
  });
});

// ==================== COMPETITIONS ====================
describe('Competitions API', () => {
  it('getCompetitions fetches leagues', async () => {
    API.get.mockResolvedValueOnce({
      data: [{ id: 1, name: 'Premier League' }],
    });

    const comps = await getCompetitions();

    expect(API.get).toHaveBeenCalledWith('/competitions/leagues');
    expect(comps[0].name).toBe('Premier League');
  });
});

// ==================== TEAMS ====================
describe('Teams API', () => {
  it('getTeams fetches all teams', async () => {
    API.get.mockResolvedValueOnce({
      data: [{ id: 1, name: 'Arsenal' }],
    });

    const teams = await getTeams();

    expect(API.get).toHaveBeenCalledWith('/competitions/teams', { params: {} });
    expect(teams[0].name).toBe('Arsenal');
  });

  it('getTeams filters by competition', async () => {
    API.get.mockResolvedValueOnce({ data: [] });

    await getTeams(1);

    expect(API.get).toHaveBeenCalledWith('/competitions/teams', { params: { league: 1 } });
  });
});

// ==================== FIXTURES ====================
describe('Fixtures API', () => {
  it('getFixtures sends filters as query params', async () => {
    API.get.mockResolvedValueOnce({
      data: [{ id: 1, gameweek: 27, status: 'NS' }],
    });

    const fixtures = await getFixtures({ league: 1, gameweek: 27 });

    expect(API.get).toHaveBeenCalledWith('/competitions/fixtures', {
      params: { league: 1, gameweek: 27 },
    });
    expect(fixtures[0].gameweek).toBe(27);
  });

  it('getFixtures works with no filters', async () => {
    API.get.mockResolvedValueOnce({ data: [] });

    await getFixtures();

    expect(API.get).toHaveBeenCalledWith('/competitions/fixtures', { params: {} });
  });

  it('getFixtures can filter by status', async () => {
    API.get.mockResolvedValueOnce({ data: [] });

    await getFixtures({ league: 1, status: 'FT' });

    expect(API.get).toHaveBeenCalledWith('/competitions/fixtures', {
      params: { league: 1, status: 'FT' },
    });
  });

  it('getFixtureById fetches single fixture', async () => {
    API.get.mockResolvedValueOnce({
      data: { id: 42, home_team_id: 1, away_team_id: 2 },
    });

    const fixture = await getFixtureById(42);

    expect(API.get).toHaveBeenCalledWith('/competitions/fixtures/42');
    expect(fixture.id).toBe(42);
  });
});

// ==================== PICKS ====================
describe('Picks API', () => {
  it('createPick sends pick data', async () => {
    API.post.mockResolvedValueOnce({
      data: { id: 1, pool_id: 1, user_id: 5, team_id: 3, fixture_id: 10 },
    });

    const pick = await createPick({
      pool_id: 1,
      user_id: 5,
      team_id: 3,
      fixture_id: 10,
    });

    expect(API.post).toHaveBeenCalledWith('/picks/', {
      pool_id: 1,
      user_id: 5,
      team_id: 3,
      fixture_id: 10,
    });
    expect(pick.team_id).toBe(3);
  });

  it('createPick throws readable error on failure', async () => {
    API.post.mockRejectedValueOnce({
      response: { data: { detail: "You've already made a pick for gameweek 27." } },
    });

    await expect(
      createPick({ pool_id: 1, user_id: 5, team_id: 3, fixture_id: 10 })
    ).rejects.toThrow("You've already made a pick for gameweek 27.");
  });

  it('getUserPicks fetches picks for a user', async () => {
    API.get.mockResolvedValueOnce({
      data: [{ id: 1, team_id: 3, result: 'WIN' }],
    });

    const picks = await getUserPicks(5);

    expect(API.get).toHaveBeenCalledWith('/picks/user/5');
    expect(picks[0].result).toBe('WIN');
  });

  it('getPoolPicks fetches picks for a pool', async () => {
    API.get.mockResolvedValueOnce({
      data: [{ id: 1, user_id: 5, team_id: 3 }],
    });

    const picks = await getPoolPicks(1);

    expect(API.get).toHaveBeenCalledWith('/picks/pool/1');
    expect(picks).toHaveLength(1);
  });

  it('updatePick sends PUT with update data', async () => {
    API.put.mockResolvedValueOnce({
      data: { id: 1, team_id: 7 },
    });

    const updated = await updatePick(1, { team_id: 7 });

    expect(API.put).toHaveBeenCalledWith('/picks/1', { team_id: 7 });
    expect(updated.team_id).toBe(7);
  });
});

describe('getLeagueId', () => {
  it('reads the league id once and caches it', async () => {
    API.get.mockResolvedValueOnce({ data: { id: 7, external_id: 39, name: 'Premier League' } });
    expect(cachedLeagueId(7)).toBeUndefined();
    expect(await getLeagueId(7)).toBe(39);
    expect(API.get).toHaveBeenCalledWith('/competitions/leagues/7');
    API.get.mockClear();
    expect(await getLeagueId(7)).toBe(39);
    expect(API.get).not.toHaveBeenCalled();
    expect(cachedLeagueId(7)).toBe(39);
  });

  it('returns null without a competition', async () => {
    expect(await getLeagueId(null)).toBeNull();
  });
});
