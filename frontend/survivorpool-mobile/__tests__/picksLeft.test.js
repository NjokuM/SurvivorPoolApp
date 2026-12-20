import { picksLeftByTeam } from '../src/utils/pool';

const teams = [{ id: 1 }, { id: 2 }, { id: 3 }];

describe('picksLeftByTeam', () => {
  it('counts picks from this gameweek and earlier', () => {
    const picks = [
      { teamId: 1, gameweek: 3 },
      { teamId: 1, gameweek: 20 },
      { teamId: 2, gameweek: 10 },
    ];
    expect(picksLeftByTeam({ teams, picks, limit: 2, currentGameweek: 20 })).toEqual({ 1: 0, 2: 1, 3: 2 });
  });

  it('ignores picks saved for a later gameweek', () => {
    // Crystal Palace picked for Gameweek 37 while it's Gameweek 20: still 2/2.
    const picks = [{ teamId: 3, gameweek: 37 }];
    expect(picksLeftByTeam({ teams, picks, limit: 2, currentGameweek: 20 })[3]).toBe(2);
  });

  it('ignores missed weeks and never goes below zero', () => {
    const picks = [{ teamId: null, gameweek: 1 }, ...[1, 2, 3].map((gw) => ({ teamId: 1, gameweek: gw }))];
    expect(picksLeftByTeam({ teams, picks, limit: 2, currentGameweek: 5 })).toEqual({ 1: 0, 2: 2, 3: 2 });
  });
});
