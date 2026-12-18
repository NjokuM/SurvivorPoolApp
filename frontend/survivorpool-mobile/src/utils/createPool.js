// Pure helpers for the Create Pool flow (create-pool.md). The rules logic is
// the same as the old JoinCreatePoolScreen; only the presentation moved.

export const LIVES_MIN = 1;
export const LIVES_MAX = 5;
export const LIVES_DEFAULT = 3;
export const TIMES_PER_TEAM_MAX = 5;
export const TIMES_PER_TEAM_FALLBACK = 2;
export const DOUBLE_WEEKS_MAX = 5;
export const SEARCH_THRESHOLD = 8; // search shows above this many competitions

// The backend keeps one row per (league, season) so history stays intact.
// Pool creation only offers the current season: the newest row per league.
// Cups (API-Football type "Cup", e.g. the FAI Cup) aren't pool
// competitions: they have no gameweek-by-gameweek season to survive
// (Michael, 2026-12-16).
export const isCup = (competition) => String(competition?.type ?? '').toLowerCase() === 'cup';

export function latestSeasonPerLeague(competitions = []) {
  const latest = new Map();
  for (const league of competitions) {
    if (isCup(league)) continue;
    const existing = latest.get(league.external_id);
    if (!existing || league.season > existing.season) latest.set(league.external_id, league);
  }
  return Array.from(latest.values());
}

// Between seasons (Michael, 2026-12-16): the season is over and next
// season's fixtures aren't out yet, so the league can't start a pool. The
// backend sends next_kickoff (null when there's nothing to come); an older
// backend without the field counts as open.
export const isBetweenSeasons = (competition) => competition?.next_kickoff === null;
export const BETWEEN_SEASONS_NOTE = 'Season finished. Next season’s fixtures aren’t out yet.';

// Open leagues first, then those between seasons; otherwise the API order.
export const sortForCreatePool = (competitions = []) =>
  [...competitions].sort((a, b) => Number(isBetweenSeasons(a)) - Number(isBetweenSeasons(b)));

export function filterCompetitions(competitions, query) {
  const q = (query || '').trim().toLowerCase();
  if (!q) return competitions;
  return competitions.filter(
    (c) => c.name.toLowerCase().includes(q) || (c.country && c.country.toLowerCase().includes(q))
  );
}

// A pool created now covers the whole season.
export function isFullSeason(limits) {
  if (!limits) return true;
  return limits.remaining_gameweeks >= limits.total_gameweeks;
}

export const seasonStarted = (limits) => Boolean(limits) && !isFullSeason(limits);

// Double weeks that let every team be picked exactly `maxPicks` times; only
// for a pool covering the whole season, and only a gap of 1 to 5 (mirrors
// the backend's suggested_double_weeks).
export function suggestedDoubleWeeks(limits, maxPicks) {
  if (!limits) return 0;
  const { team_count, remaining_gameweeks } = limits;
  const gap = (team_count || 0) * (parseInt(maxPicks, 10) || 0) - remaining_gameweeks;
  return isFullSeason(limits) && gap > 0 && gap <= DOUBLE_WEEKS_MAX ? gap : 0;
}

// Smallest and default times-per-team for a competition.
export function timesPerTeamRange(limits) {
  const min = limits?.min_max_picks_per_team || 1;
  const initial = limits
    ? limits.default_max_picks_per_team || limits.min_max_picks_per_team || TIMES_PER_TEAM_FALLBACK
    : TIMES_PER_TEAM_FALLBACK;
  // Never offer a ceiling below the minimum the competition needs.
  return { min, max: Math.max(TIMES_PER_TEAM_MAX, min), initial };
}

// Copy (create-pool.md 9), pluralised.
export const livesSummary = (n) => (n === 1 ? '1 life each' : `${n} lives each`);
export const timesPerTeamSummary = (n) => (n === 1 ? '1 pick per team' : `${n} picks per team`);
export const doubleWeeksSummary = (n) =>
  n === 0 ? 'No double weeks' : n === 1 ? '1 double week each' : `${n} double weeks each`;

export const timesPerTeamHelper = (min) => (min > 1 ? `This competition needs at least ${min}.` : null);

// Explainers behind the "i" buttons (InfoButton). Shared with the pool's
// Pick tab so a double week is described the same way everywhere.
export const DOUBLE_WEEKS_INFO =
  'In a double week you pick two teams instead of one, and both results count towards your points. ' +
  'Each player gets the same number of double weeks and chooses when to use them. ' +
  'Turn one on from the Pick tab before the week’s matches start.';
export const LIVES_INFO =
  'Each loss, or a week without a pick, costs a life. Lose them all and you’re out. The last player standing wins.';
export const TIMES_PER_TEAM_INFO =
  'How many times each player can pick the same team over the season. ' +
  'A low number stops everyone backing the favourites every week.';

// With the invite link (Michael, 2026-12-18) friends tap straight in; the
// code stays for anyone typing it.
export const shareMessage = (poolName, code, link) =>
  link
    ? `Join my pool “${poolName}” on Survivor Pool: ${link}\nInvite code: ${code}`
    : `Join my pool “${poolName}” on Survivor Pool. Invite code: ${code}`;

// The fields POST /pools/create gets. Description is no longer sent
// (create-pool.md, C16); the rest is unchanged from the old screen.
export function buildCreatePoolRequest({ name, competitionId, hasLives, totalLives, maxPicks, doubleWeeks, userId }) {
  return {
    name,
    competition_id: competitionId,
    has_lives: hasLives,
    total_lives: hasLives ? parseInt(totalLives, 10) || LIVES_DEFAULT : 0,
    max_picks_per_team: parseInt(maxPicks, 10) || TIMES_PER_TEAM_FALLBACK,
    double_weeks: hasLives ? 0 : doubleWeeks,
    creator_id: userId,
  };
}
