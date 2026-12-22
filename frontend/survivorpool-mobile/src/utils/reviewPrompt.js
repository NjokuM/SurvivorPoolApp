// When to ask for an App Store / Google Play rating (Michael, 2026-12-22).
// Only at a happy moment - Home after one of your picks has won - and never
// for someone who's just installed the app, or more than once in a while.
// Apple also caps the system prompt at three times a year and may not show
// it at all; Google has its own quota. No React Native imports (tested).

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MIN_DAYS_INSTALLED = 7;
export const MIN_DAYS_BETWEEN_ASKS = 120;

// The newest won pick across the user's pools: "poolId:gameweek", or null.
export const latestWinKey = (pools = []) => {
  let best = null;
  pools.forEach((pool) => {
    (pool.preview?.trail ?? []).forEach((t) => {
      if (t.result !== 'win') return;
      if (!best || t.gameweek > best.gameweek) best = { key: `${pool.id}:${t.gameweek}`, gameweek: t.gameweek };
    });
  });
  return best?.key ?? null;
};

// state: { firstSeenAt, lastAskedAt, lastWinKey } (ms timestamps / string)
export const shouldAskForReview = ({ winKey, state = {}, now = Date.now() }) => {
  if (!winKey || winKey === state.lastWinKey) return false;
  if (!state.firstSeenAt || now - state.firstSeenAt < MIN_DAYS_INSTALLED * DAY_MS) return false;
  if (state.lastAskedAt && now - state.lastAskedAt < MIN_DAYS_BETWEEN_ASKS * DAY_MS) return false;
  return true;
};
