// What a pool's row on My Pools says (Michael, 2026-12-17: the old cards
// rebuilt as list rows).
import { formatDayTime, formatRank, plural } from './format';

// status: 'out' (survivor, no lives left) | 'pickNeeded' (the next
// gameweek is open and there's no pick yet) | 'picked' | null (nothing to
// pick, e.g. between seasons).
export const poolStatus = (pool, now = new Date()) => {
  const survivor = pool.has_lives !== false;
  const lives = pool.user_stats?.lives_left;
  if (survivor && lives === 0) return 'out';
  if (pool.hasCurrentPick) return 'picked';
  const deadline = pool.earliestKickoff ? new Date(pool.earliestKickoff) : null;
  if (deadline && deadline > now) return 'pickNeeded';
  return null;
};

// "2 lives left, 3rd" / "12 points, 1st" / "Out, 5th"
export const poolSubtitle = (pool) => {
  const survivor = pool.has_lives !== false;
  const stats = pool.user_stats ?? {};
  const rank = formatRank(stats.rank);
  const lives = stats.lives_left ?? pool.total_lives ?? 0;
  const first = survivor
    ? lives === 0
      ? 'Out'
      : `${plural(lives, 'life', 'lives')} left`
    : plural(stats.total_points ?? 0, 'point', 'points');
  return rank ? `${first} · ${rank}` : first;
};

// "Starts Sat 15:00" while a pick is needed (the same wording as Summary)
export const pickDeadline = (pool) => (pool.earliestKickoff ? `Starts ${formatDayTime(pool.earliestKickoff)}` : null);

// A pick needed within 24 hours of the first kickoff is urgent (amber pill).
export const pickUrgent = (pool, now = new Date()) => {
  if (!pool.earliestKickoff) return false;
  const left = new Date(pool.earliestKickoff) - now;
  return left > 0 && left <= 24 * 60 * 60 * 1000;
};

// Finished pools: "Won, 12 points" / "Finished 2nd, 9 points" /
// "Out, finished 5th". The old screen called anyone not 1st with lives left
// "Runner-up", even in 5th.
export const finishedSubtitle = (pool) => {
  const stats = pool.user_stats ?? {};
  const rank = Number(stats.rank) || null;
  const place = rank === 1 ? 'Won' : rank ? `Finished ${formatRank(rank)}` : 'Finished';
  if (pool.has_lives === false) return `${place}, ${plural(stats.total_points ?? 0, 'point', 'points')}`;
  if ((stats.lives_left ?? 0) === 0 && rank !== 1) return rank ? `Out, finished ${formatRank(rank)}` : 'Out';
  return place;
};

// The home card's deadline cell (the original card's countdown, Michael
// 2026-12-17): "2d 4h", "5h 20m", "40m"; null when there's no upcoming
// kickoff. Urgent inside 24 hours.
export const deadlineCountdown = (pool, now = new Date()) => {
  if (!pool.earliestKickoff) return null;
  const ms = new Date(pool.earliestKickoff) - now;
  if (ms <= 0) return null;
  const mins = Math.floor(ms / 60000);
  const days = Math.floor(mins / 1440);
  const hours = Math.floor((mins % 1440) / 60);
  const minutes = mins % 60;
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${Math.max(minutes, 1)}m`;
};
