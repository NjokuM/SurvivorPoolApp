import { gameweeksPhrase, movablePick, movablePicks, savedGameweeksLabel } from '../src/utils/pool';

const NOW = new Date('2026-12-29T12:00:00Z');
const future = (id, gameweek) => ({ id, gameweek, kickoff_time: '2027-03-01T15:00:00Z' });
const fixturesById = {
  10: future(10, 19),
  20: future(20, 25),
  30: future(30, 28),
  40: { id: 40, gameweek: 18, kickoff_time: '2026-12-29T11:00:00Z' }, // kicked off
};
const LIV = 7;

describe('movablePick', () => {
  it('finds the future pick a new pick can take over', () => {
    const picks = [{ id: 3, team_id: LIV, fixture_id: 30, gameweek: 28, result: null }];
    expect(movablePick({ picks, teamId: LIV, gameweek: 19, fixturesById, now: NOW })).toBe(picks[0]);
  });

  it('takes the furthest-ahead one, as the server does', () => {
    const picks = [
      { id: 2, team_id: LIV, fixture_id: 20, gameweek: 25, result: null },
      { id: 3, team_id: LIV, fixture_id: 30, gameweek: 28, result: null },
    ];
    expect(movablePick({ picks, teamId: LIV, gameweek: 19, fixturesById, now: NOW }).id).toBe(3);
  });

  it('never moves a graded or kicked-off pick, or one in the same gameweek', () => {
    const picks = [
      { id: 1, team_id: LIV, fixture_id: 40, gameweek: 18, result: null },
      { id: 2, team_id: LIV, fixture_id: 20, gameweek: 25, result: 'WIN' },
      { id: 4, team_id: LIV, fixture_id: 10, gameweek: 19, result: null },
    ];
    expect(movablePick({ picks, teamId: LIV, gameweek: 19, fixturesById, now: NOW })).toBeNull();
  });

  it('only looks at that team', () => {
    const picks = [{ id: 3, team_id: 8, fixture_id: 30, gameweek: 28, result: null }];
    expect(movablePick({ picks, teamId: LIV, gameweek: 19, fixturesById, now: NOW })).toBeNull();
  });
});

describe('showing every saved gameweek', () => {
  const picks = [
    { id: 3, team_id: LIV, fixture_id: 30, gameweek: 28, result: null },
    { id: 2, team_id: LIV, fixture_id: 20, gameweek: 25, result: null },
  ];

  it('lists them earliest first', () => {
    expect(movablePicks({ picks, teamId: LIV, gameweek: 19, fixturesById, now: NOW }).map((p) => p.gameweek)).toEqual([25, 28]);
  });

  it('labels the cell with each gameweek', () => {
    expect(savedGameweeksLabel([{ gameweek: 28 }])).toBe('GW28');
    expect(savedGameweeksLabel([{ gameweek: 25 }, { gameweek: 28 }])).toBe('GW25, GW28');
    expect(savedGameweeksLabel([{ gameweek: 24 }, { gameweek: 25 }, { gameweek: 28 }])).toBe('GW24, GW25 +1');
  });

  it('names them in a sentence', () => {
    expect(gameweeksPhrase([{ gameweek: 31 }])).toBe('Gameweek 31');
    expect(gameweeksPhrase([{ gameweek: 24 }, { gameweek: 31 }])).toBe('Gameweeks 24 and 31');
    expect(gameweeksPhrase([{ gameweek: 24 }, { gameweek: 28 }, { gameweek: 31 }])).toBe('Gameweeks 24, 28 and 31');
  });
});
