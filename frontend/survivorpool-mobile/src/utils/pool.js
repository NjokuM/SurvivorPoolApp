// Pure helpers for the pool screens (Summary, Pick, Table, Player picks).
// Everything here works on the shapes the API already returns:
//   fixture  { id, gameweek, home_team_id, away_team_id, kickoff_time,
//              status ('NS', '1H', 'FT', 'PST', ...), home_goals, away_goals }
//   pick     { id, user_id, team_id (null for a missed week), fixture_id,
//              gameweek, result ('WIN' | 'DRAW' | 'LOSS' | 'NP' | null),
//              points, home_score, away_score }
//   leaderboard entry { user_id, username, rank, lives_left, total_points,
//              goal_difference, goals_scored, eliminated_gameweek }
import { dayKey } from './format';

// API-Football short statuses for matches that won't be played as listed.
const NOT_PLAYED = ['PST', 'CANC', 'ABD'];
const FINISHED = ['FT', 'AET', 'PEN'];

const time = (fixture) => new Date(fixture.kickoff_time).getTime();

// Today's rule for picking: a team can't be picked or changed once its
// match's kick-off time has passed, whatever the status says.
export const hasKickedOff = (fixture, now = new Date()) => !!fixture && time(fixture) <= now.getTime();

// For display: 'upcoming' | 'live' | 'finished' | 'postponed' | 'unknown'.
export const fixtureState = (fixture, now = new Date()) => {
  if (!fixture) return 'unknown';
  if (NOT_PLAYED.includes(fixture.status)) return 'postponed';
  if (FINISHED.includes(fixture.status)) return 'finished';
  return hasKickedOff(fixture, now) ? 'live' : 'upcoming';
};

const RESULTS = { WIN: 'win', DRAW: 'draw', LOSS: 'loss', NP: 'missed' };

// The result kind used by ResultBadge and TeamResultChip:
// 'win' | 'draw' | 'loss' | 'missed' | 'live' | 'waiting'.
export const pickResult = (pick, fixture, now = new Date()) => {
  const scored = pick?.result ? RESULTS[String(pick.result).toUpperCase()] : undefined;
  if (scored) return scored;
  if (!pick?.team_id) return 'missed';
  return fixtureState(fixture, now) === 'live' ? 'live' : 'waiting';
};

export const isHomePick = (pick, fixture) => (fixture ? fixture.home_team_id === pick?.team_id : null);

// The score with the picked team first: [teamGoals, opponentGoals], or null
// when there is no score yet. Scored picks carry the final score; live
// matches use the fixture's running score.
export const pickScore = (pick, fixture) => {
  const isHome = isHomePick(pick, fixture);
  if (isHome === null) return null;
  let home = pick?.home_score;
  let away = pick?.away_score;
  if (home === null || home === undefined || away === null || away === undefined) {
    home = fixture?.home_goals;
    away = fixture?.away_goals;
  }
  if (home === null || home === undefined || away === null || away === undefined) return null;
  return isHome ? [home, away] : [away, home];
};

// "vs Ipswich (A)" from the picked team's side. nameOf(teamId) -> name.
export const versusText = (fixture, teamId, nameOf) => {
  if (!fixture) return '';
  const isHome = fixture.home_team_id === teamId;
  return `vs ${nameOf(isHome ? fixture.away_team_id : fixture.home_team_id)} (${isHome ? 'H' : 'A'})`;
};

// Spoken form of versusText: "away at Ipswich" / "at home to Ipswich".
export const versusSpoken = (fixture, teamId, nameOf) => {
  if (!fixture) return '';
  const isHome = fixture.home_team_id === teamId;
  const opponent = nameOf(isHome ? fixture.away_team_id : fixture.home_team_id);
  return isHome ? `at home to ${opponent}` : `away at ${opponent}`;
};

export const RESULT_WORD = { win: 'Won', draw: 'Drew', loss: 'Lost' };

// Make Pick (make-pick.md 2.3.D): a gameweek's matches grouped by local
// day, sorted by kick-off then home team name. Matches whose kick-off has
// passed move to `kickedOff`, in the same order.
export const groupFixturesByDay = (fixtures, gameweek, now = new Date(), nameOf = () => '') => {
  const sorted = fixtures
    .filter((f) => f.gameweek === gameweek)
    .sort((a, b) => time(a) - time(b) || String(nameOf(a.home_team_id)).localeCompare(String(nameOf(b.home_team_id))));
  const days = [];
  const kickedOff = [];
  // Once every match has kicked off (a past gameweek, or late in this one)
  // there's nothing left to pick, so the whole week shows by day.
  const allKickedOff = sorted.length > 0 && sorted.every((f) => hasKickedOff(f, now));
  sorted.forEach((f) => {
    if (!allKickedOff && hasKickedOff(f, now)) {
      kickedOff.push(f);
      return;
    }
    const key = dayKey(f.kickoff_time);
    let day = days.find((d) => d.key === key);
    if (!day) {
      day = { key, date: new Date(f.kickoff_time), fixtures: [] };
      days.push(day);
    }
    day.fixtures.push(f);
  });
  return { days, kickedOff };
};

// The gameweek's first kick-off as a Date, or null without fixtures.
export const firstKickoff = (fixtures, gameweek) => {
  const times = fixtures.filter((f) => f.gameweek === gameweek).map(time);
  return times.length ? new Date(Math.min(...times)) : null;
};

// Played / won / drawn / lost from a player's scored picks. A missed week
// (NP) counts as a loss, as the table has always done.
export const recordFor = (picks) => {
  const results = picks.filter((p) => p.result).map((p) => String(p.result).toUpperCase());
  return {
    played: results.length,
    won: results.filter((r) => r === 'WIN').length,
    drawn: results.filter((r) => r === 'DRAW').length,
    lost: results.filter((r) => r === 'LOSS' || r === 'NP').length,
  };
};

// True when another player has the same backend rank ("=1").
export const isSharedRank = (entries, entry) =>
  !!entry && entries.filter((e) => e.rank === entry.rank).length > 1;

// Survivor pools only: a player with no lives left is out.
export const isOut = (entry, hasLives) => !!hasLives && !!entry && (entry.lives_left ?? 1) <= 0;

// ---- Double weeks (Michael, 2026-12-16) ----

// Tapping a team while the double-week toggle is on. `selected` is the
// team ids chosen so far, `needed` how many this week still needs (2, or 1
// if a pick was already made). Tapping a selected team clears it; tapping a
// new one when the week is full replaces the most recent choice.
export const toggleDoubleSelection = (selected, teamId, needed) => {
  if (selected.includes(teamId)) return selected.filter((id) => id !== teamId);
  if (needed <= 0) return selected;
  if (selected.length < needed) return [...selected, teamId];
  return [...selected.slice(0, needed - 1), teamId];
};

// True when two of a week's picks are in the same match. Allowed (it's the
// player's strategy) but the app checks it was meant (Michael, 2026-12-16).
export const sharesMatch = (fixtureIds) => {
  const ids = fixtureIds.filter((id) => id !== null && id !== undefined);
  return new Set(ids).size < ids.length;
};

// Player picks rows, newest first: one per gameweek with a pick. A closed
// gameweek (every match kicked off) with no pick at all becomes a missed
// row, marked noRecord because nothing was saved or scored for it, e.g.
// the weeks before the player joined (Michael, 2026-12-16). lastGameweek
// stops a survivor player's rows at the week they went out.
export const playerWeeks = ({ gameweeks, closedGameweeks = [], picks, lastGameweek = null }) =>
  gameweeks
    .filter((gw) => !(lastGameweek && gw > lastGameweek))
    .map((gw) => {
      const weekPicks = picks.filter((p) => p.gameweek === gw).sort((a, b) => (a.id > b.id ? 1 : -1));
      if (weekPicks.length || !closedGameweeks.includes(gw)) return { gw, picks: weekPicks };
      return { gw, picks: [{ id: `missed-${gw}`, gameweek: gw, missed: true, noRecord: true }] };
    })
    .filter((w) => w.picks.length > 0);
