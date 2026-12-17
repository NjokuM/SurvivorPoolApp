import { lifetimeStats } from '../src/utils/profileStats';

const pools = [
  { pool_id: 1, has_lives: true },
  { pool_id: 2, has_lives: false },
];

describe('lifetimeStats', () => {
  it('counts only graded picks, not picks made ahead or missed weeks', () => {
    const picks = [
      { pool_id: 1, result: 'WIN' },
      { pool_id: 1, result: null }, // made ahead, not played yet
      { pool_id: 2, result: null },
      { pool_id: 2, result: 'NP' }, // missed week
      { pool_id: 2, result: 'LOSS' },
    ];
    expect(lifetimeStats(pools, picks).totalPicks).toBe(2);
  });

  it('counts a draw as good in a lives pool but not in a points pool', () => {
    const picks = [
      { pool_id: 1, result: 'DRAW' },
      { pool_id: 2, result: 'DRAW' },
      { pool_id: 2, result: 'WIN' },
      { pool_id: 1, result: 'LOSS' },
    ];
    expect(lifetimeStats(pools, picks)).toEqual({ totalPools: 2, totalPicks: 4, winRate: 50 });
  });

  it('is zero with no graded picks', () => {
    expect(lifetimeStats(pools, [{ pool_id: 1, result: null }])).toEqual({ totalPools: 2, totalPicks: 0, winRate: 0 });
  });
});
