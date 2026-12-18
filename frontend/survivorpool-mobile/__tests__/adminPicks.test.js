import { adminPicksFor, canUseDoubleWeek, picksNeeded, saveLabel } from '../src/utils/adminPicks';

const fixtures = [
  { id: 1, gameweek: 5, home_team_id: 10, away_team_id: 11 },
  { id: 2, gameweek: 5, home_team_id: 12, away_team_id: 13 },
  { id: 3, gameweek: 6, home_team_id: 10, away_team_id: 12 },
];

describe('adminPicksFor', () => {
  it('builds one pick from the team’s match that gameweek', () => {
    expect(adminPicksFor([12], fixtures, 5, false)).toEqual([{ fixture_id: 2, team_id: 12 }]);
    expect(adminPicksFor([12], fixtures, 6, false)).toEqual([{ fixture_id: 3, team_id: 12 }]);
  });

  it('builds a double week, including both teams from one match', () => {
    expect(adminPicksFor([10, 13], fixtures, 5, true)).toEqual([
      { fixture_id: 1, team_id: 10 },
      { fixture_id: 2, team_id: 13 },
    ]);
    expect(adminPicksFor([10, 11], fixtures, 5, true)).toEqual([
      { fixture_id: 1, team_id: 10 },
      { fixture_id: 1, team_id: 11 },
    ]);
  });

  it('is not ready until the double week has both teams', () => {
    expect(adminPicksFor([10], fixtures, 5, true)).toBeNull();
    expect(adminPicksFor([], fixtures, 5, false)).toBeNull();
  });

  it('refuses a team with no match that gameweek', () => {
    expect(adminPicksFor([11], fixtures, 6, false)).toBeNull();
  });
});

describe('canUseDoubleWeek', () => {
  const points = { hasLives: false };
  it('needs a double week left for a new one', () => {
    expect(canUseDoubleWeek({ ...points, memberDoubleWeeks: { allowance: 2, used: 1 } })).toBe(true);
    expect(canUseDoubleWeek({ ...points, memberDoubleWeeks: { allowance: 2, used: 2 } })).toBe(false);
  });

  it('keeps a week that is already a double week, even with none left', () => {
    expect(canUseDoubleWeek({ ...points, memberDoubleWeeks: { allowance: 1, used: 1 }, alreadyDouble: true })).toBe(true);
  });

  it('is never available in a survivor pool', () => {
    expect(canUseDoubleWeek({ hasLives: true, memberDoubleWeeks: { allowance: 2, used: 0 }, alreadyDouble: true })).toBe(false);
  });
});

describe('picksNeeded and saveLabel', () => {
  it('reads naturally for one or two teams', () => {
    expect(picksNeeded(false)).toBe(1);
    expect(picksNeeded(true)).toBe(2);
    expect(saveLabel(['Arsenal'])).toBe('Save pick: Arsenal');
    expect(saveLabel(['Arsenal', 'Chelsea'])).toBe('Save picks: Arsenal and Chelsea');
  });
});
