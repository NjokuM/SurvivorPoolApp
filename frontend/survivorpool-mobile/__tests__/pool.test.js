import {
  hasKickedOff,
  fixtureState,
  pickResult,
  pickScore,
  versusText,
  versusSpoken,
  groupFixturesByDay,
  firstKickoff,
  recordFor,
  isSharedRank,
  isOut,
  toggleDoubleSelection,
  sharesMatch,
  playerWeeks,
  liveLabel,
  provisionalResult,
  liveStandings,
  gameweekInProgress,
  playerRanksAfter,
  teamPositionsAfter,
  placesMoved,
  withLiveRecord,
  liveTeamStandings,
} from '../src/utils/pool';

const now = new Date(2026, 11, 12, 13, 10); // Saturday 13:10
const iso = (day, h, m = 0) => new Date(2026, 11, day, h, m).toISOString();

const names = { 1: 'Manchester City', 2: 'Chelsea', 3: 'Ipswich', 4: 'Newcastle', 5: 'Fulham', 6: 'Brentford', 7: 'Arsenal', 8: 'Bournemouth' };
const nameOf = (id) => names[id];

const live = { id: 10, gameweek: 15, home_team_id: 1, away_team_id: 2, kickoff_time: iso(12, 12, 30), status: '1H', home_goals: 1, away_goals: 0 };
const ipsNew = { id: 11, gameweek: 15, home_team_id: 3, away_team_id: 4, kickoff_time: iso(12, 15), status: 'NS', home_goals: null, away_goals: null };
const fulBre = { id: 12, gameweek: 15, home_team_id: 5, away_team_id: 6, kickoff_time: iso(12, 15), status: 'NS' };
const arsBou = { id: 13, gameweek: 15, home_team_id: 7, away_team_id: 8, kickoff_time: iso(13, 14), status: 'NS' };
const nextWeek = { id: 14, gameweek: 16, home_team_id: 2, away_team_id: 3, kickoff_time: iso(19, 12, 30), status: 'NS' };
const fixtures = [arsBou, ipsNew, live, fulBre, nextWeek];

describe('fixture state', () => {
  it('uses kick-off time for whether a match has started (today\'s pick rule)', () => {
    expect(hasKickedOff(live, now)).toBe(true);
    expect(hasKickedOff(ipsNew, now)).toBe(false);
    expect(hasKickedOff(undefined, now)).toBe(false);
  });

  it('reads live, finished, postponed and upcoming', () => {
    expect(fixtureState(live, now)).toBe('live');
    expect(fixtureState({ ...live, status: 'FT' }, now)).toBe('finished');
    expect(fixtureState({ ...ipsNew, status: 'PST' }, now)).toBe('postponed');
    // A postponed match whose old kick-off has passed is still postponed, not live.
    expect(fixtureState({ ...live, status: 'PST' }, now)).toBe('postponed');
    expect(fixtureState(ipsNew, now)).toBe('upcoming');
  });
});

describe('pickResult', () => {
  it('maps scored results, with a missed week (NP) as missed', () => {
    expect(pickResult({ team_id: 4, result: 'WIN' }, ipsNew, now)).toBe('win');
    expect(pickResult({ team_id: 4, result: 'draw' }, ipsNew, now)).toBe('draw');
    expect(pickResult({ team_id: 4, result: 'LOSS' }, ipsNew, now)).toBe('loss');
    expect(pickResult({ team_id: null, result: 'NP' }, null, now)).toBe('missed');
  });

  it('is live while the match is on and waiting before kick-off', () => {
    expect(pickResult({ team_id: 1, result: null }, live, now)).toBe('live');
    expect(pickResult({ team_id: 4, result: null }, ipsNew, now)).toBe('waiting');
  });

  it('keeps waiting after full time until the result is scored', () => {
    expect(pickResult({ team_id: 1, result: null }, { ...live, status: 'FT' }, now)).toBe('waiting');
  });
});

describe('pickScore and versus text', () => {
  it('puts the picked team first', () => {
    expect(pickScore({ team_id: 4, home_score: 1, away_score: 2 }, ipsNew)).toEqual([2, 1]);
    expect(pickScore({ team_id: 3, home_score: 1, away_score: 2 }, ipsNew)).toEqual([1, 2]);
  });

  it('falls back to the live fixture score, and to null before kick-off', () => {
    expect(pickScore({ team_id: 2, home_score: null, away_score: null }, live)).toEqual([0, 1]);
    expect(pickScore({ team_id: 4 }, ipsNew)).toBeNull();
    expect(pickScore({ team_id: 4 }, undefined)).toBeNull();
  });

  it('writes the opponent and venue', () => {
    expect(versusText(ipsNew, 4, nameOf)).toBe('vs Ipswich (A)');
    expect(versusText(ipsNew, 3, nameOf)).toBe('vs Newcastle (H)');
    expect(versusSpoken(ipsNew, 4, nameOf)).toBe('away at Ipswich');
    expect(versusText(undefined, 4, nameOf)).toBe('');
  });
});

describe('groupFixturesByDay', () => {
  it('shows a fully kicked-off (past) gameweek by day, with no kicked-off group', () => {
    const later = new Date('2030-01-01T00:00:00Z');
    const { days, kickedOff } = groupFixturesByDay(fixtures, 15, later, nameOf);
    expect(kickedOff).toEqual([]);
    expect(days.flatMap((d) => d.fixtures.map((f) => f.id)).sort()).toEqual([10, 11, 12, 13]);
  });

  it('groups the gameweek by day, keeping kicked-off matches in their day', () => {
    const { days, kickedOff } = groupFixturesByDay(fixtures, 15, now, nameOf);
    expect(kickedOff).toEqual([]);
    expect(days.map((d) => d.fixtures.map((f) => f.id))).toEqual([[10, 12, 11], [13]]);
  });

  it('sorts same-time matches by home team name', () => {
    const { days } = groupFixturesByDay(fixtures, 15, now, nameOf);
    // Fulham before Ipswich at 15:00
    expect(days[0].fixtures.slice(1).map((f) => nameOf(f.home_team_id))).toEqual(['Fulham', 'Ipswich']);
  });

  it('is empty for a gameweek with no fixtures', () => {
    expect(groupFixturesByDay(fixtures, 17, now, nameOf)).toEqual({ days: [], kickedOff: [] });
  });

  it('finds the first kick-off', () => {
    expect(firstKickoff(fixtures, 15).toISOString()).toBe(live.kickoff_time);
    expect(firstKickoff(fixtures, 17)).toBeNull();
  });
});

describe('table helpers', () => {
  it('counts a missed week as a loss and ignores unscored picks', () => {
    const picks = [{ result: 'WIN' }, { result: 'DRAW' }, { result: 'LOSS' }, { result: 'NP' }, { result: null }];
    expect(recordFor(picks)).toEqual({ played: 4, won: 1, drawn: 1, lost: 2 });
  });

  it('marks shared backend ranks only', () => {
    const board = [{ user_id: 1, rank: 1 }, { user_id: 2, rank: 1 }, { user_id: 3, rank: 3 }];
    expect(isSharedRank(board, board[0])).toBe(true);
    expect(isSharedRank(board, board[1])).toBe(true);
    expect(isSharedRank(board, board[2])).toBe(false);
    expect(isSharedRank(board, undefined)).toBe(false);
  });

  it('only calls a player out in survivor pools', () => {
    expect(isOut({ lives_left: 0 }, true)).toBe(true);
    expect(isOut({ lives_left: 1 }, true)).toBe(false);
    expect(isOut({ lives_left: 0 }, false)).toBe(false);
  });
});

describe('toggleDoubleSelection', () => {
  it('adds teams until the week is full', () => {
    expect(toggleDoubleSelection([], 1, 2)).toEqual([1]);
    expect(toggleDoubleSelection([1], 2, 2)).toEqual([1, 2]);
  });
  it('clears a team that is tapped again', () => {
    expect(toggleDoubleSelection([1, 2], 1, 2)).toEqual([2]);
  });
  it('replaces the most recent choice when full', () => {
    expect(toggleDoubleSelection([1, 2], 3, 2)).toEqual([1, 3]);
  });
  it('needs one team when a pick was already made that week', () => {
    expect(toggleDoubleSelection([], 5, 1)).toEqual([5]);
    expect(toggleDoubleSelection([5], 6, 1)).toEqual([6]);
  });
  it('selects nothing when the week needs nothing', () => {
    expect(toggleDoubleSelection([], 5, 0)).toEqual([]);
  });
});

describe('sharesMatch', () => {
  it('spots two picks from the same match', () => {
    expect(sharesMatch([100, 100])).toBe(true);
  });
  it('is false for different matches or a single pick', () => {
    expect(sharesMatch([100, 101])).toBe(false);
    expect(sharesMatch([100])).toBe(false);
    expect(sharesMatch([100, undefined])).toBe(false);
  });
});

describe('playerWeeks', () => {
  // Joined late: picks from GW5 only, GWs 1-6 finished, GW7 in progress.
  const picks = [
    { id: 1, gameweek: 5, team_id: 10 },
    { id: 2, gameweek: 6, team_id: 11 },
  ];
  const gameweeks = [7, 6, 5, 4, 3, 2, 1];
  const closedGameweeks = [6, 5, 4, 3, 2, 1];

  it('shows finished weeks without a pick as missed, newest first', () => {
    const weeks = playerWeeks({ gameweeks, closedGameweeks, picks });
    expect(weeks.map((w) => w.gw)).toEqual([6, 5, 4, 3, 2, 1]);
    expect(weeks.find((w) => w.gw === 3).picks).toEqual([
      { id: 'missed-3', gameweek: 3, missed: true, noRecord: true },
    ]);
  });

  it('leaves out a gameweek still being played', () => {
    expect(playerWeeks({ gameweeks, closedGameweeks, picks }).some((w) => w.gw === 7)).toBe(false);
  });

  it('keeps a saved missed pick (NP) as it is', () => {
    const np = { id: 9, gameweek: 4, team_id: null, missed: true };
    const week = playerWeeks({ gameweeks, closedGameweeks, picks: [...picks, np] }).find((w) => w.gw === 4);
    expect(week.picks).toEqual([np]);
  });

  it('stops at the week a survivor player went out', () => {
    expect(playerWeeks({ gameweeks, closedGameweeks, picks, lastGameweek: 3 }).map((w) => w.gw)).toEqual([3, 2, 1]);
  });
});

describe('live matchday', () => {
  const kickoff = '2026-12-19T12:30:00Z';
  const at = new Date('2026-12-19T13:15:00Z');
  const fixture = (o = {}) => ({ id: 1, gameweek: 16, home_team_id: 1, away_team_id: 2, kickoff_time: kickoff, status: '1H', home_goals: 1, away_goals: 0, ...o });

  it('labels the minute, half time, or just Live', () => {
    expect(liveLabel(fixture({ live_status: 'IN_PLAY', live_minute: 67 }))).toBe('67’');
    expect(liveLabel(fixture({ live_status: 'PAUSED' }))).toBe('HT');
    expect(liveLabel(fixture({ status: 'NS' }))).toBe('Live');
  });

  it("doesn't show a stale HT once the live feed says the second half is on", () => {
    expect(liveLabel(fixture({ status: 'HT', live_status: 'IN_PLAY', live_minute: 58 }))).toBe('58’');
    expect(liveLabel(fixture({ status: '2H', live_status: 'IN_PLAY' }))).toBe('2nd half');
    expect(liveLabel(fixture({ status: 'HT' }))).toBe('HT');
  });

  it('says which half it is when there is no real minute', () => {
    expect(liveLabel(fixture({ status: '1H', live_status: 'IN_PLAY' }))).toBe('1st half');
    expect(liveLabel(fixture({ status: '2H', live_status: 'IN_PLAY' }))).toBe('2nd half');
    expect(liveLabel(fixture({ status: 'NS', live_status: 'IN_PLAY' }))).toBe('Live');
  });

  it('shows full time as soon as the live feed says so', () => {
    expect(fixtureState(fixture({ live_status: 'FINISHED' }), at)).toBe('finished');
  });

  it('reads how a pick stands from either side', () => {
    expect(provisionalResult({ team_id: 1 }, fixture(), at)).toBe('win');
    expect(provisionalResult({ team_id: 2 }, fixture(), at)).toBe('loss');
    expect(provisionalResult({ team_id: 2 }, fixture({ away_goals: 1 }), at)).toBe('draw');
  });

  it('ignores scored picks, matches not started and matches without a score', () => {
    expect(provisionalResult({ team_id: 1, result: 'WIN' }, fixture(), at)).toBeNull();
    expect(provisionalResult({ team_id: 1 }, fixture(), new Date('2026-12-19T12:00:00Z'))).toBeNull();
    expect(provisionalResult({ team_id: 1 }, fixture({ home_goals: null, away_goals: null }), at)).toBeNull();
  });

  const board = [
    { user_id: 1, username: 'a', rank: 1, total_points: 10, goal_difference: 5, goals_scored: 8, lives_left: 0 },
    { user_id: 2, username: 'b', rank: 2, total_points: 9, goal_difference: 4, goals_scored: 7, lives_left: 0 },
    { user_id: 3, username: 'c', rank: 3, total_points: 5, goal_difference: 0, goals_scored: 2, lives_left: 0 },
  ];
  const fixturesById = { 1: fixture() };

  it('moves a player up when their pick is winning', () => {
    const picks = [
      { user_id: 2, team_id: 1, fixture_id: 1 }, // b winning: 9 + 3 = 12
      { user_id: 1, team_id: 2, fixture_id: 1 }, // a losing: stays 10
    ];
    const { entries, live } = liveStandings({ leaderboard: board, picks, fixturesById, hasLives: false, now: at });
    expect(live).toBe(true);
    expect(entries.map((e) => [e.username, e.total_points, e.rank, e.movement])).toEqual([
      ['b', 12, 1, 1],
      ['a', 10, 2, -1],
      ['c', 5, 3, 0],
    ]);
    expect(entries[0].goal_difference).toBe(5); // 4 + 1
  });

  it('takes a life for a losing pick in survivor pools', () => {
    const lives = board.map((e) => ({ ...e, lives_left: 2 }));
    const { entries } = liveStandings({
      leaderboard: lives,
      picks: [{ user_id: 1, team_id: 2, fixture_id: 1 }],
      fixturesById,
      hasLives: true,
      now: at,
    });
    expect(entries.find((e) => e.user_id === 1).lives_left).toBe(1);
    expect(entries[entries.length - 1].user_id).toBe(1);
  });

  it('is not live, and changes nothing, with no matches being played', () => {
    const { entries, live } = liveStandings({ leaderboard: board, picks: [], fixturesById, hasLives: false, now: at });
    expect(live).toBe(false);
    expect(entries.map((e) => [e.rank, e.movement])).toEqual([[1, 0], [2, 0], [3, 0]]);
  });

  it('shares a rank only when everything is level', () => {
    const level = [
      { user_id: 1, rank: 1, total_points: 3, goal_difference: 1, goals_scored: 1, lives_left: 0 },
      { user_id: 2, rank: 2, total_points: 0, goal_difference: 0, goals_scored: 0, lives_left: 0 },
    ];
    const picks = [{ user_id: 2, team_id: 1, fixture_id: 1 }]; // 1-0 win: 3 pts, +1, 1 scored
    const { entries } = liveStandings({ leaderboard: level, picks, fixturesById, hasLives: false, now: at });
    expect(entries.map((e) => e.rank)).toEqual([1, 1]);
  });
});

describe('weekly movement', () => {
  const f = (id, gw, kickoff, o = {}) => ({ id, gameweek: gw, home_team_id: 1, away_team_id: 2, kickoff_time: kickoff, status: 'NS', ...o });
  const week = [f(1, 16, '2026-12-19T12:30:00Z'), f(2, 16, '2026-12-20T16:00:00Z')];

  it('shows only once the gameweek has kicked off and until its last match ends', () => {
    expect(gameweekInProgress(week, 16, new Date('2026-12-19T10:00:00Z'))).toBe(false);
    expect(gameweekInProgress(week, 16, new Date('2026-12-19T13:00:00Z'))).toBe(true);
    const done = week.map((x) => ({ ...x, status: 'FT' }));
    expect(gameweekInProgress(done, 16, new Date('2026-12-21T10:00:00Z'))).toBe(false);
  });

  // GW15: a beat b's pick (a 3 pts, b 0). GW16: b wins (3), a loses.
  const fixturesById = {
    10: { id: 10, home_team_id: 1, away_team_id: 2 },
    11: { id: 11, home_team_id: 3, away_team_id: 4 },
  };
  const picks = [
    { user_id: 1, team_id: 1, fixture_id: 10, gameweek: 15, result: 'WIN', points: 3, home_score: 2, away_score: 0 },
    { user_id: 2, team_id: 2, fixture_id: 10, gameweek: 15, result: 'LOSS', points: 0, home_score: 2, away_score: 0 },
    { user_id: 2, team_id: 3, fixture_id: 11, gameweek: 16, result: 'WIN', points: 3, home_score: 3, away_score: 0 },
  ];
  const members = [{ user_id: 1 }, { user_id: 2 }];

  it('ranks players as they stood at the end of last gameweek', () => {
    const after15 = playerRanksAfter({ members, picks, fixturesById, upTo: 15, hasLives: false });
    expect([after15.get(1), after15.get(2)]).toEqual([1, 2]);
    const after16 = playerRanksAfter({ members, picks, fixturesById, upTo: 16, hasLives: false });
    // Both on 3 points; b's goal difference is +1 (-2 then +3), a's +2.
    expect([after16.get(1), after16.get(2)]).toEqual([1, 2]);
  });

  it('counts lives first in survivor pools', () => {
    const ranks = playerRanksAfter({ members, picks, fixturesById, upTo: 15, hasLives: true, totalLives: 2 });
    expect([ranks.get(1), ranks.get(2)]).toEqual([1, 2]);
  });

  it('places every team, unpicked ones at zero, like the server', () => {
    const teams = [{ id: 1, name: 'Arsenal' }, { id: 2, name: 'Brentford' }, { id: 3, name: 'Chelsea' }, { id: 4, name: 'Derby' }];
    const positions = teamPositionsAfter({ teams, picks, fixturesById, upTo: 15 });
    // Arsenal 3 pts; Chelsea and Derby unpicked (0, 0); Brentford 0 pts, -2.
    expect([1, 3, 4, 2].map((id) => positions.get(id))).toEqual([1, 2, 3, 4]);
  });

  it('turns two places into a signed movement', () => {
    expect(placesMoved(3, 5)).toBe(-2);
    expect(placesMoved(5, 3)).toBe(2);
    expect(placesMoved(undefined, 3)).toBe(0);
  });
});

describe('live table view', () => {
  const at = new Date('2026-12-19T13:15:00Z');
  const fixturesById = {
    1: { id: 1, gameweek: 16, home_team_id: 1, away_team_id: 2, kickoff_time: '2026-12-19T12:30:00Z', status: '1H', home_goals: 2, away_goals: 0 },
  };

  it('counts picks being played in played / won / drawn / lost', () => {
    const board = [{ user_id: 1, rank: 1, total_points: 9, goal_difference: 4, goals_scored: 6, lives_left: 0 }];
    const { entries } = liveStandings({ leaderboard: board, picks: [{ user_id: 1, team_id: 1, fixture_id: 1 }], fixturesById, hasLives: false, now: at });
    expect(entries[0].liveRecord).toEqual({ played: 1, won: 1, drawn: 0, lost: 0 });
    expect(withLiveRecord({ played: 3, won: 3, drawn: 0, lost: 0 }, entries[0].liveRecord)).toEqual({ played: 4, won: 4, drawn: 0, lost: 0 });
    expect(withLiveRecord({ played: 3, won: 3, drawn: 0, lost: 0 }, null)).toEqual({ played: 3, won: 3, drawn: 0, lost: 0 });
  });

  it('adds live picks to the Teams table and re-orders it', () => {
    const teamLeaderboard = [
      { team_id: 3, team_name: 'Chelsea', total_points: 3, goal_difference: 1, times_picked: 1, wins: 1, draws: 0, losses: 0 },
      { team_id: 1, team_name: 'Arsenal', total_points: 0, goal_difference: 0, times_picked: 1, wins: 0, draws: 0, losses: 0 },
      { team_id: 2, team_name: 'Brentford', total_points: 0, goal_difference: 0, times_picked: 1, wins: 0, draws: 0, losses: 0 },
    ];
    const picks = [
      { user_id: 1, team_id: 1, fixture_id: 1 }, // Arsenal winning 2-0
      { user_id: 2, team_id: 2, fixture_id: 1 }, // Brentford losing 0-2
    ];
    const { rows, live } = liveTeamStandings({ teamLeaderboard, picks, fixturesById, now: at });
    expect(live).toBe(true);
    expect(rows.map((r) => [r.team_name, r.total_points, r.goal_difference, r.wins, r.losses])).toEqual([
      ['Arsenal', 3, 2, 1, 0],
      ['Chelsea', 3, 1, 1, 0],
      ['Brentford', 0, -2, 0, 1],
    ]);
  });

  it('is not live with nothing being played', () => {
    const { live } = liveTeamStandings({ teamLeaderboard: [], picks: [], fixturesById, now: at });
    expect(live).toBe(false);
  });
});

describe('players table in a new pool', () => {
  const { playersTable } = require('../src/utils/pool');
  const at = new Date('2026-12-19T13:15:00Z');
  const fixturesById = {
    1: { id: 1, gameweek: 16, home_team_id: 1, away_team_id: 2, kickoff_time: '2026-12-19T12:30:00Z', status: '1H', home_goals: 2, away_goals: 0 },
  };
  const level = { rank: 1, total_points: 0, goal_difference: 0, goals_scored: 0, lives_left: 3 };
  const leaderboard = [
    { ...level, user_id: 1, username: 'amy' },
    { ...level, user_id: 2, username: 'zoe' },
  ];
  // amy's team is losing 0-2, zoe's is winning; nothing is scored yet.
  const picks = [
    { user_id: 1, team_id: 2, fixture_id: 1, result: null },
    { user_id: 2, team_id: 1, fixture_id: 1, result: null },
  ];
  const places = (rows) => rows.map((e) => [e.username, e.rank]);

  it.each([true, false])('ranks players live before the first result (lives: %s)', (hasLives) => {
    const standings = liveStandings({ leaderboard, picks, fixturesById, hasLives, now: at });
    const { ranked, rows } = playersTable({ leaderboard: standings.entries, picks, live: standings.live });
    expect(ranked).toBe(true);
    expect(places(rows)).toEqual([['zoe', 1], ['amy', 2]]);
  });

  it('has no ranks with the live table off and nothing scored', () => {
    const { ranked, rows } = playersTable({ leaderboard, picks, live: false });
    expect(ranked).toBe(false);
    expect(places(rows)).toEqual([['amy', null], ['zoe', null]]);
  });

  it('keeps the official ranks once a pick is scored', () => {
    const board = [{ ...leaderboard[1], rank: 1 }, { ...leaderboard[0], rank: 2 }];
    const { rows } = playersTable({ leaderboard: board, picks: [{ ...picks[0], result: 'LOSS' }] });
    expect(places(rows)).toEqual([['zoe', 1], ['amy', 2]]);
  });
});

describe('starting tables', () => {
  const { startingTable, startingTeamTable } = require('../src/utils/pool');
  // Michael, 2026-12-18: before any results the tables list everyone at 0,
  // alphabetically, instead of an empty message.
  it('lists every player alphabetically with no rank yet', () => {
    const rows = startingTable([
      { user_id: 1, username: 'zoe', rank: 1 },
      { user_id: 2, username: 'Alex', rank: 1 },
      { user_id: 3, username: 'ben', rank: 1 },
    ]);
    expect(rows.map((r) => [r.username, r.rank])).toEqual([
      ['Alex', null],
      ['ben', null],
      ['zoe', null],
    ]);
  });

  it('lists every team alphabetically', () => {
    const rows = startingTeamTable([{ team_name: 'Wolves' }, { team_name: 'Arsenal' }, { team_name: 'brentford' }]);
    expect(rows.map((r) => r.team_name)).toEqual(['Arsenal', 'brentford', 'Wolves']);
  });
});
