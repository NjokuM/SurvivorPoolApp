// Lifetime stats on Profile (Michael, 2026-12-17: "Lifetime stats", and a
// pick only counts once it has been graded - picks made ahead for future
// gameweeks don't raise the number, and missed weeks (NP) aren't picks).
//
// Win rate is mode-aware, per pick's own pool: in a lives pool a draw keeps
// you safe like a win; in a points pool only a win counts.
export const lifetimeStats = (userPools = [], userPicks = []) => {
  const hasLivesByPool = new Map(userPools.map((p) => [p.pool_id, p.has_lives]));
  const graded = userPicks.filter((p) => p.result && p.result !== 'NP');
  const good = graded.filter((p) => {
    const livesMode = hasLivesByPool.get(p.pool_id) ?? true;
    return livesMode ? p.result !== 'LOSS' : p.result === 'WIN';
  });
  return {
    totalPools: userPools.length,
    totalPicks: graded.length,
    winRate: graded.length > 0 ? Math.round((good.length / graded.length) * 100) : 0,
  };
};
