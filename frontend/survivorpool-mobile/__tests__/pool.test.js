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
