import { picksLeftByTeam, isTabSwipe, swipedTab } from '../src/utils/pool';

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

describe('isTabSwipe', () => {
  it('takes a long sideways drag', () => {
    expect(isTabSwipe({ dx: -80, dy: 10 })).toBe(true);
  });
  it('takes a short, quick flick', () => {
    expect(isTabSwipe({ dx: 30, dy: 5, vx: 0.8 })).toBe(true);
  });
  it('leaves scrolling and diagonal drags alone', () => {
    expect(isTabSwipe({ dx: 10, dy: 200 })).toBe(false);
    expect(isTabSwipe({ dx: 80, dy: 60 })).toBe(false);
    expect(isTabSwipe({ dx: 30, dy: 0, vx: 0.1 })).toBe(false);
  });
});

describe('swipedTab', () => {
  const tabs = [{ key: 'summary' }, { key: 'pick' }, { key: 'table' }, { key: 'info' }];
  it('swiping left shows the tab to the right, and right the one to the left', () => {
    expect(swipedTab(tabs, 'pick', -100)).toBe('table');
    expect(swipedTab(tabs, 'pick', 100)).toBe('summary');
  });
  it("doesn't wrap round at either end", () => {
    expect(swipedTab(tabs, 'info', -100)).toBeNull();
    expect(swipedTab(tabs, 'summary', 100)).toBeNull();
  });
});
