import { DAY_MS, latestWinKey, shouldAskForReview } from '../src/utils/reviewPrompt';

const now = Date.UTC(2027, 0, 10);
const longAgo = now - 30 * DAY_MS;

describe('latestWinKey', () => {
  it('finds the newest win across pools', () => {
    const pools = [
      { id: 1, preview: { trail: [{ gameweek: 3, result: 'win' }, { gameweek: 4, result: 'loss' }] } },
      { id: 2, preview: { trail: [{ gameweek: 5, result: 'win' }, { gameweek: 6, result: 'waiting' }] } },
    ];
    expect(latestWinKey(pools)).toBe('2:5');
  });
  it('is null with no wins', () => {
    expect(latestWinKey([{ id: 1, preview: { trail: [{ gameweek: 2, result: 'draw' }] } }])).toBeNull();
    expect(latestWinKey([])).toBeNull();
  });
});

describe('shouldAskForReview', () => {
  // Michael, 2026-12-22: ask for a rating at a happy moment, rarely.
  it('asks after a new win from someone who has had the app a while', () => {
    expect(shouldAskForReview({ winKey: '2:5', state: { firstSeenAt: longAgo }, now })).toBe(true);
  });
  it('never asks someone who has just installed it', () => {
    expect(shouldAskForReview({ winKey: '2:5', state: { firstSeenAt: now - 2 * DAY_MS }, now })).toBe(false);
    expect(shouldAskForReview({ winKey: '2:5', state: {}, now })).toBe(false);
  });
  it('asks once per win and not again within 120 days', () => {
    expect(shouldAskForReview({ winKey: '2:5', state: { firstSeenAt: longAgo, lastWinKey: '2:5' }, now })).toBe(false);
    expect(
      shouldAskForReview({ winKey: '2:6', state: { firstSeenAt: longAgo, lastAskedAt: now - 60 * DAY_MS, lastWinKey: '2:5' }, now })
    ).toBe(false);
    expect(
      shouldAskForReview({ winKey: '2:9', state: { firstSeenAt: longAgo - 200 * DAY_MS, lastAskedAt: now - 130 * DAY_MS, lastWinKey: '2:5' }, now })
    ).toBe(true);
  });
  it('needs a win', () => {
    expect(shouldAskForReview({ winKey: null, state: { firstSeenAt: longAgo }, now })).toBe(false);
  });
});
