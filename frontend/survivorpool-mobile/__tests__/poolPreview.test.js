import { greeting, homeLayout, movementLabel, orderPools, pickTrail, rankMovement, trailColumns, pickedTone } from '../src/utils/poolPreview';

const fixturesById = {
  1: { id: 1, gameweek: 1, kickoff_time: '2026-08-15T14:00:00Z' },
  2: { id: 2, gameweek: 2, kickoff_time: '2026-08-22T14:00:00Z' },
  3: { id: 3, gameweek: 3, kickoff_time: '2099-08-29T14:00:00Z' },
};
const teamsById = { 10: { id: 10, name: 'Arsenal', short_name: 'ARS' }, 11: { id: 11, name: 'Chelsea', short_name: 'CHE' } };

describe('pickTrail', () => {
  // Michael, 2026-12-18: the last 4 graded gameweeks, then this week's pick;
  // never picks made ahead for future weeks.
  const gw = (n, future = false) => ({ id: 100 + n, gameweek: n, kickoff_time: future ? '2099-01-01T15:00:00Z' : '2026-08-15T14:00:00Z' });
  const fixtures = Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => [100 + n, gw(n, n >= 7)]));
  const teams = { 10: { id: 10, short_name: 'ARS' }, 11: { id: 11, short_name: 'CHE' }, 12: { id: 12, short_name: 'LIV' } };
  const pick = (id, n, team, result, user = 7) => ({ id, user_id: user, team_id: team, fixture_id: 100 + n, result });

  it('shows the last 4 graded gameweeks and this week, not future weeks', () => {
    const poolPicks = [
      pick(1, 1, 10, 'WIN'),
      pick(2, 2, 11, 'LOSS'),
      pick(3, 3, 12, 'DRAW'),
      pick(4, 4, 10, 'WIN'),
      pick(5, 5, 11, 'WIN'),
      { id: 6, user_id: 7, team_id: null, fixture_id: 106, result: 'NP' }, // missed week
      pick(7, 7, 12, null), // this week
      pick(8, 8, 10, null), // picked ahead
      pick(9, 5, 12, 'WIN', 8), // someone else
    ];
    const trail = pickTrail({ poolPicks, fixturesById: fixtures, teamsById: teams, userId: 7, gameweek: 7, now: new Date('2026-09-01') });
    expect(trail.map((t) => [t.gameweek, t.team.short_name])).toEqual([
      [2, 'CHE'],
      [3, 'LIV'],
      [4, 'ARS'],
      [5, 'CHE'],
      [7, 'LIV'],
    ]);
  });

  it('keeps both picks of a double week together', () => {
    const poolPicks = [pick(1, 4, 10, 'WIN'), pick(2, 5, 11, 'WIN'), pick(3, 5, 12, 'LOSS'), pick(4, 7, 10, null), pick(5, 7, 11, null)];
    const trail = pickTrail({ poolPicks, fixturesById: fixtures, teamsById: teams, userId: 7, gameweek: 7, now: new Date('2026-09-01') });
    expect(trail.map((t) => [t.gameweek, t.team.short_name])).toEqual([
      [4, 'ARS'],
      [5, 'CHE'],
      [5, 'LIV'],
      [7, 'ARS'],
      [7, 'CHE'],
    ]);
  });

  it('shows just the graded weeks before this week is picked', () => {
    const poolPicks = [pick(1, 5, 10, 'WIN')];
    const trail = pickTrail({ poolPicks, fixturesById: fixtures, teamsById: teams, userId: 7, gameweek: 7 });
    expect(trail.map((t) => [t.gameweek, t.result])).toEqual([[5, 'win']]);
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

  // Michael, 2027-01-01: pinned pools always show on Home.
  it('shows every pinned pool, even past three', () => {
    expect(homeLayout(6, 2)).toEqual({ large: false, shown: 3, seeAll: true });
    expect(homeLayout(6, 4)).toEqual({ large: false, shown: 4, seeAll: true });
    expect(homeLayout(4, 4)).toEqual({ large: false, shown: 4, seeAll: false });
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

  // Michael, 2027-01-01: "so they always show on my screen without me
  // having to dig deeper".
  it('puts pinned pools first, in the order they were pinned, then the usual order', () => {
    const pools = [
      { id: 'a', status: 'picked' },
      { id: 'b', status: 'pickNeeded', earliestKickoff: '2026-12-20T15:00:00Z' },
      { id: 'c', status: 'picked', pinned_at: '2027-01-01T12:05:00Z' },
      { id: 'd', status: null, pinned_at: '2027-01-01T12:00:00Z' },
      { id: 'e', status: 'pickNeeded', earliestKickoff: '2026-12-19T15:00:00Z' },
    ];
    expect(orderPools(pools, (p) => p.status).map((p) => p.id)).toEqual(['d', 'c', 'e', 'b', 'a']);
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

describe('trailColumns', () => {
  // Michael, 2026-12-20: a double week stacks its two picks in one column,
  // so the home card's row is always one column per gameweek.
  const t = (key, gameweek) => ({ key, gameweek, team: { id: key }, result: 'win' });

  it('puts both picks of a double week in the same column', () => {
    const columns = trailColumns([t(1, 1), t(2, 2), t(3, 3), t(4, 3), t(5, 4), t(6, 5)]);
    expect(columns.map((c) => c.gameweek)).toEqual([1, 2, 3, 4, 5]);
    expect(columns[2].picks.map((p) => p.key)).toEqual([3, 4]);
  });

  it('gives one column per pick in normal weeks, and none for no picks', () => {
    expect(trailColumns([t(1, 1), t(2, 2)]).map((c) => c.picks.length)).toEqual([1, 1]);
    expect(trailColumns([])).toEqual([]);
  });
});

describe('pickedTone', () => {
  // Michael, 2026-12-20: the Picked pill looks like the result chips.
  it('is dashed waiting until every pick has finished', () => {
    expect(pickedTone(['waiting'])).toBe('waiting');
    expect(pickedTone(['live'])).toBe('waiting');
    expect(pickedTone(['win', 'waiting'])).toBe('waiting');
    expect(pickedTone([])).toBe('waiting');
  });
  it('is green, grey or red once played', () => {
    expect(pickedTone(['win'])).toBe('win');
    expect(pickedTone(['draw'])).toBe('draw');
    expect(pickedTone(['loss'])).toBe('loss');
  });
  it('is grey for a double week that split, and follows a matching pair', () => {
    expect(pickedTone(['win', 'loss'])).toBe('draw');
    expect(pickedTone(['win', 'win'])).toBe('win');
    expect(pickedTone(['loss', 'loss'])).toBe('loss');
  });
});
