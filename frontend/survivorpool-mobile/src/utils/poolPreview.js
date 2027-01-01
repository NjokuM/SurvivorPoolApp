// The larger pool cards on the home screen (Michael, 2026-12-17: with one or
// two pools, show more - where you are in the table and how you've moved,
// and the teams you've picked so far).
import { pickResult } from './pool';

const gameweekOf = (pick, fixturesById) => pick.gameweek ?? fixturesById[pick.fixture_id]?.gameweek ?? null;

// The member's recent picks for the home card's "Your picks" row, oldest
// first: their last `gradedWeeks` graded gameweeks, then this gameweek's
// pick(s) (Michael, 2026-12-18 - never picks made ahead for future weeks).
// [{ key, gameweek, team, result }]. A double week gives two entries for the
// same gameweek. Missed weeks (no team) are left out.
export const pickTrail = ({ poolPicks = [], fixturesById = {}, teamsById = {}, userId, gameweek, gradedWeeks = 4, now = new Date() }) => {
  const mine = poolPicks
    .filter((p) => p.user_id === userId && p.team_id)
    .map((p) => ({ pick: p, gameweek: gameweekOf(p, fixturesById) }))
    .filter((x) => x.gameweek != null)
    .sort((a, b) => a.gameweek - b.gameweek || a.pick.id - b.pick.id);
  const gradedGws = [...new Set(mine.filter((x) => x.pick.result && x.gameweek !== gameweek).map((x) => x.gameweek))].slice(-gradedWeeks);
  return mine
    .filter((x) => (gradedGws.includes(x.gameweek) && x.pick.result) || (gameweek != null && x.gameweek === gameweek))
    .map(({ pick, gameweek: gw }) => ({
      key: pick.id,
      gameweek: gw,
      team: teamsById[pick.team_id] ?? { id: pick.team_id, name: '' },
      result: pickResult(pick, fixturesById[pick.fixture_id], now),
    }));
};

// The trail as one column per gameweek, oldest first: a double week's two
// picks stack in the same column, so the row stays one chip per week
// (Michael, 2026-12-20). [{ gameweek, picks: [trail entries] }]
export const trailColumns = (trail = []) => {
  const columns = [];
  trail.forEach((t) => {
    const last = columns[columns.length - 1];
    if (last && last.gameweek === t.gameweek) last.picks.push(t);
    else columns.push({ gameweek: t.gameweek, picks: [t] });
  });
  return columns;
};

// The "Picked" pill's tone from this gameweek's pick results (Michael,
// 2026-12-20), like the result chips: dashed 'waiting' until every pick has
// finished, then 'win' / 'loss' when they all went that way, otherwise
// 'draw' (a draw, or a double week that split).
export const pickedTone = (results = []) => {
  if (!results.length || results.some((r) => r !== 'win' && r !== 'draw' && r !== 'loss')) return 'waiting';
  if (results.every((r) => r === 'win')) return 'win';
  if (results.every((r) => r === 'loss')) return 'loss';
  return 'draw';
};

// The teams the member has picked for this gameweek (two in a double
// week), for the home card's Pick cell (Michael, 2026-12-17).
export const currentPickTeams = ({ poolPicks = [], fixturesById = {}, teamsById = {}, userId, gameweek }) =>
  poolPicks
    .filter((p) => p.user_id === userId && p.team_id && gameweekOf(p, fixturesById) === gameweek)
    .sort((a, b) => a.id - b.id)
    .map((p) => teamsById[p.team_id] ?? { id: p.team_id, name: '' });

// Rank with ties sharing a place ("1, 2, 2, 4"), ordered by lives (lives
// pools) then points.
const ranks = (rows, hasLives) => {
  const key = (r) => (hasLives ? [r.lives, r.points] : [r.points]);
  const sorted = [...rows].sort((a, b) => {
    const ka = key(a);
    const kb = key(b);
    for (let i = 0; i < ka.length; i += 1) if (ka[i] !== kb[i]) return kb[i] - ka[i];
    return 0;
  });
  const out = {};
  sorted.forEach((r, i) => {
    const prev = sorted[i - 1];
    const same = prev && key(prev).every((v, j) => v === key(r)[j]);
    out[r.userId] = same ? out[prev.userId] : i + 1;
  });
  return out;
};

// How the member's place changed with the last graded gameweek:
// { gameweek, change } where change > 0 means moved up. null until there
// are two graded gameweeks to compare.
//
// The previous table is the current one with the last gameweek taken off
// (its points, and in a lives pool the lives its losses and missed weeks
// cost). Both tables are ranked the same way here, so a goal-difference
// tie break that only exists in the full table can't show as movement.
export const rankMovement = ({ poolPicks = [], fixturesById = {}, leaderboard = [], userId, hasLives = true }) => {
  const graded = poolPicks
    .filter((p) => p.result)
    .map((p) => ({ ...p, gameweek: gameweekOf(p, fixturesById) }))
    .filter((p) => p.gameweek != null);
  if (graded.length === 0 || !leaderboard.some((e) => e.user_id === userId)) return null;
  const last = Math.max(...graded.map((p) => p.gameweek));
  if (!graded.some((p) => p.gameweek < last)) return null;

  const now = [];
  const before = [];
  leaderboard.forEach((entry) => {
    const inLast = graded.filter((p) => p.user_id === entry.user_id && p.gameweek === last);
    const points = entry.total_points ?? 0;
    const lives = entry.lives_left ?? 0;
    const lost = hasLives ? inLast.filter((p) => p.result === 'LOSS' || p.result === 'NP').length : 0;
    now.push({ userId: entry.user_id, points, lives });
    before.push({
      userId: entry.user_id,
      points: points - inLast.reduce((sum, p) => sum + (p.points ?? 0), 0),
      lives: lives + lost,
    });
  });
  const change = ranks(before, hasLives)[userId] - ranks(now, hasLives)[userId];
  return { gameweek: last, change };
};

// "Up 2 since Gameweek 14" / "Down 1 since Gameweek 14" / "No change since
// Gameweek 14"
export const movementLabel = (movement) => {
  if (!movement) return null;
  const { change, gameweek } = movement;
  const since = `since Gameweek ${gameweek}`;
  if (change > 0) return `Up ${change} ${since}`;
  if (change < 0) return `Down ${-change} ${since}`;
  return `No change ${since}`;
};

// "Good morning" / "Good afternoon" / "Good evening" by the phone's clock.
export const greeting = (date = new Date()) => {
  const h = date.getHours();
  if (h < 5) return 'Good evening';
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
};

// Pinned pools come first, in the order they were pinned (Michael,
// 2027-01-01: "they always show on my screen without me having to dig
// deeper"). Then pools needing a pick, soonest deadline first; then the
// rest in the order the server sent them.
const pinTime = (pool) => (pool.pinned_at ? new Date(pool.pinned_at).getTime() : null);

export const orderPools = (pools, statusOf) => {
  const indexed = pools.map((pool, i) => ({ pool, i, status: statusOf(pool), pin: pinTime(pool) }));
  const t = (p) => (p.earliestKickoff ? new Date(p.earliestKickoff).getTime() : Infinity);
  return indexed
    .sort((a, b) => {
      if ((a.pin != null) !== (b.pin != null)) return a.pin != null ? -1 : 1;
      if (a.pin != null) return a.pin - b.pin || a.i - b.i;
      const na = a.status === 'pickNeeded' ? 0 : 1;
      const nb = b.status === 'pickNeeded' ? 0 : 1;
      if (na !== nb) return na - nb;
      if (na === 0) return t(a.pool) - t(b.pool);
      return a.i - b.i;
    })
    .map((x) => x.pool);
};

// How the home screen lays out the pools (Michael, 2026-12-17): one or two
// get the large card with the preview; three get the regular cards; more
// than three show the first three and a button to the full list. Pinned
// pools always show, even past three (2027-01-01).
export const HOME_LIMIT = 3;
export const homeLayout = (count, pinned = 0) => {
  const shown = Math.min(count, Math.max(HOME_LIMIT, pinned));
  return {
    large: count > 0 && count <= 2,
    shown,
    seeAll: count > shown,
  };
};
