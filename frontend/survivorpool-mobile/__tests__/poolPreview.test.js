import { greeting, homeLayout, movementLabel, orderPools, pickTrail, rankMovement } from '../src/utils/poolPreview';

const fixturesById = {
  1: { id: 1, gameweek: 1, kickoff_time: '2026-08-15T14:00:00Z' },
  2: { id: 2, gameweek: 2, kickoff_time: '2026-08-22T14:00:00Z' },
  3: { id: 3, gameweek: 3, kickoff_time: '2099-08-29T14:00:00Z' },
};
const teamsById = { 10: { id: 10, name: 'Arsenal', short_name: 'ARS' }, 11: { id: 11, name: 'Chelsea', short_name: 'CHE' } };

describe('pickTrail', () => {
  it('lists the member’s picks oldest first, skipping missed weeks, up to the limit', () => {
    const poolPicks = [
      { id: 3, user_id: 7, team_id: 11, fixture_id: 3, result: null },
      { id: 1, user_id: 7, team_id: 10, fixture_id: 1, result: 'WIN' },
      { id: 2, user_id: 7, team_id: null, fixture_id: 2, result: 'NP' },
      { id: 4, user_id: 8, team_id: 10, fixture_id: 1, result: 'LOSS' },
    ];
    const trail = pickTrail({ poolPicks, fixturesById, teamsById, userId: 7, now: new Date('2026-09-01') });
    expect(trail.map((t) => [t.gameweek, t.team.short_name, t.result])).toEqual([
      [1, 'ARS', 'win'],
      [3, 'CHE', 'waiting'],
    ]);
    expect(pickTrail({ poolPicks, fixturesById, teamsById, userId: 7, limit: 1 })).toHaveLength(1);
  });
});

describe('rankMovement', () => {
  const picks = [
    // Gameweek 1: A won, B lost
    { user_id: 1, fixture_id: 1, result: 'WIN', points: 3 },
    { user_id: 2, fixture_id: 1, result: 'LOSS', points: 0 },
    // Gameweek 2: B won big week, A lost
    { user_id: 1, fixture_id: 2, result: 'LOSS', points: 0 },
    { user_id: 2, fixture_id: 2, result: 'WIN', points: 6 },
  ];
  const leaderboard = [
    { user_id: 2, total_points: 6, lives_left: 2 },
    { user_id: 1, total_points: 3, lives_left: 2 },
  ];

  it('reports moving up and down in a points pool', () => {
    expect(rankMovement({ poolPicks: picks, fixturesById, leaderboard, userId: 2, hasLives: false })).toEqual({ gameweek: 2, change: 1 });
    expect(rankMovement({ poolPicks: picks, fixturesById, leaderboard, userId: 1, hasLives: false })).toEqual({ gameweek: 2, change: -1 });
  });

  it('gives back the lives the last gameweek cost in a lives pool', () => {
    // Before gameweek 2: A 3 lives 3 pts, B 2 lives 0 pts. After: both 2 lives, B ahead on points.
    expect(rankMovement({ poolPicks: picks, fixturesById, leaderboard, userId: 2, hasLives: true })).toEqual({ gameweek: 2, change: 1 });
  });

  it('is null until there are two graded gameweeks', () => {
    expect(rankMovement({ poolPicks: picks.slice(0, 2), fixturesById, leaderboard, userId: 1, hasLives: false })).toBeNull();
  });
});

describe('movementLabel', () => {
  it('words each direction', () => {
    expect(movementLabel({ gameweek: 14, change: 2 })).toBe('Up 2 since Gameweek 14');
    expect(movementLabel({ gameweek: 14, change: -1 })).toBe('Down 1 since Gameweek 14');
    expect(movementLabel({ gameweek: 14, change: 0 })).toBe('No change since Gameweek 14');
    expect(movementLabel(null)).toBeNull();
  });
});

describe('greeting', () => {
  it('follows the clock', () => {
    expect(greeting(new Date(2026, 0, 1, 8))).toBe('Good morning');
    expect(greeting(new Date(2026, 0, 1, 14))).toBe('Good afternoon');
    expect(greeting(new Date(2026, 0, 1, 21))).toBe('Good evening');
  });
});

describe('homeLayout', () => {
  it('uses large cards for one or two pools, regular for three, and a See all button beyond', () => {
    expect(homeLayout(1)).toEqual({ large: true, shown: 1, seeAll: false });
    expect(homeLayout(2)).toEqual({ large: true, shown: 2, seeAll: false });
    expect(homeLayout(3)).toEqual({ large: false, shown: 3, seeAll: false });
    expect(homeLayout(5)).toEqual({ large: false, shown: 3, seeAll: true });
  });
});

describe('orderPools', () => {
  it('puts pools needing a pick first, soonest deadline first', () => {
    const pools = [
      { id: 'a', status: 'picked' },
      { id: 'b', status: 'pickNeeded', earliestKickoff: '2026-12-20T15:00:00Z' },
      { id: 'c', status: 'pickNeeded', earliestKickoff: '2026-12-19T15:00:00Z' },
      { id: 'd', status: null },
    ];
    expect(orderPools(pools, (p) => p.status).map((p) => p.id)).toEqual(['c', 'b', 'a', 'd']);
  });
});

describe('currentPickTeams', () => {
  const { currentPickTeams } = require('../src/utils/poolPreview');
  it('returns this gameweek’s picked teams, both in a double week', () => {
    const poolPicks = [
      { id: 5, user_id: 7, team_id: 11, fixture_id: 3 },
      { id: 4, user_id: 7, team_id: 10, fixture_id: 3 },
      { id: 1, user_id: 7, team_id: 10, fixture_id: 1 },
      { id: 6, user_id: 8, team_id: 10, fixture_id: 3 },
    ];
    const teams = currentPickTeams({ poolPicks, fixturesById, teamsById, userId: 7, gameweek: 3 });
    expect(teams.map((t) => t.short_name)).toEqual(['ARS', 'CHE']);
    expect(currentPickTeams({ poolPicks, fixturesById, teamsById, userId: 7, gameweek: 2 })).toEqual([]);
  });
});
