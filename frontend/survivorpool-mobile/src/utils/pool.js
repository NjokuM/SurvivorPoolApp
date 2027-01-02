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
// live_status comes from the live-score feed (football-data.org): its
// FINISHED shows full time a few minutes before API-Football's FT arrives.
export const fixtureState = (fixture, now = new Date()) => {
  if (!fixture) return 'unknown';
  if (NOT_PLAYED.includes(fixture.status)) return 'postponed';
  if (FINISHED.includes(fixture.status) || fixture.live_status === 'FINISHED') return 'finished';
  return hasKickedOff(fixture, now) ? 'live' : 'upcoming';
};

// Short live label: "HT", "1st half", "2nd half", or "Live" when we don't
// know. A minute only if the feed sends a real one (the free plan doesn't;
// a worked-out minute was misleading, Michael 2026-12-19). The live feed
// wins over API-Football's status, which can still say HT well into the
// second half.
export const liveLabel = (fixture) => {
  if (fixture?.live_status === 'PAUSED') return 'HT';
  if (fixture?.status === 'HT' && fixture?.live_status !== 'IN_PLAY') return 'HT';
  if (Number.isInteger(fixture?.live_minute)) return `${fixture.live_minute}’`;
  if (fixture?.status === '1H') return '1st half';
  if (fixture?.status === '2H') return '2nd half';
  return 'Live';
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
  // Kicked-off matches stay in their day, greyed out, rather than moving to
  // a separate group (Michael, 2026-12-16). `kickedOff` stays in the return
  // shape, always empty.
  const kickedOff = [];
  sorted.forEach((f) => {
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
// Before any results (a new pool, or one that started mid-season) the tables
// still list everyone at 0, alphabetically, with no rank yet - not an empty
// message (Michael, 2026-12-18).
const byName = (name) => (a, b) => String(name(a) ?? '').localeCompare(String(name(b) ?? ''), undefined, { sensitivity: 'base' });
export const startingTable = (leaderboard = []) =>
  [...leaderboard].sort(byName((e) => e.username)).map((e) => ({ ...e, rank: null }));
export const startingTeamTable = (teams = []) => [...teams].sort(byName((t) => t.team_name));

// The Players table's rows. Ranked once a pick has been scored, or while the
// live table counts matches being played: a new pool's first matches have
// no results yet, but the live table still has an order.
export const playersTable = ({ leaderboard, picks, live = false }) => {
  const ranked = live || picks.some((p) => p.result);
  return { ranked, rows: ranked ? leaderboard : startingTable(leaderboard) };
};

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

// ---- Live matchday (Michael, 2026-12-16) ----

const POINTS = { win: 3, draw: 1, loss: 0 };
const RECORD_KEY = { win: 'won', draw: 'drawn', loss: 'lost' };

// A player's played / won / drawn / lost, plus their picks being played
// when `liveRecord` (from liveStandings) is given.
export const withLiveRecord = (record, liveRecord) =>
  liveRecord
    ? {
        played: record.played + liveRecord.played,
        won: record.won + liveRecord.won,
        drawn: record.drawn + liveRecord.drawn,
        lost: record.lost + liveRecord.lost,
      }
    : record;

// How an unscored pick stands right now: 'win' | 'draw' | 'loss' from the
// live (or just-finished) score, or null when it isn't being played or has
// no score yet. Display only: results still come from the server at FT.
export const provisionalResult = (pick, fixture, now = new Date()) => {
  if (!pick?.team_id || pick.result) return null;
  const state = fixtureState(fixture, now);
  if (state !== 'live' && state !== 'finished') return null;
  const score = pickScore(pick, fixture);
  if (!score) return null;
  return score[0] > score[1] ? 'win' : score[0] < score[1] ? 'loss' : 'draw';
};

// The table as it would be if every match being played ended now. Each
// entry gains provisional total_points, lives_left, goal_difference and
// goals_scored, a provisional rank, `movement` (places up, + / down, -)
// against the official rank, and `live` when one of their picks is
// playing. Sorted and ranked like the server's table: lives, points, goal
// difference, goals scored; a rank is shared only when all four are equal.
export const liveStandings = ({ leaderboard, picks, fixturesById, hasLives, now = new Date() }) => {
  let anyLive = false;
  const entries = leaderboard.map((entry) => {
    let points = entry.total_points || 0;
    let lives = entry.lives_left ?? 0;
    let gd = entry.goal_difference || 0;
    let gs = entry.goals_scored || 0;
    let live = false;
    const liveRecord = { played: 0, won: 0, drawn: 0, lost: 0 };
    picks
      .filter((p) => p.user_id === entry.user_id)
      .forEach((p) => {
        const fixture = fixturesById[p.fixture_id];
        const result = provisionalResult(p, fixture, now);
        if (!result) return;
        live = true;
        liveRecord.played += 1;
        liveRecord[RECORD_KEY[result]] += 1;
        const [mine, theirs] = pickScore(p, fixture);
        points += POINTS[result];
        gd += mine - theirs;
        gs += mine;
        if (hasLives && result === 'loss') lives = Math.max(0, lives - 1);
      });
    if (live) anyLive = true;
    return { ...entry, total_points: points, lives_left: lives, goal_difference: gd, goals_scored: gs, live, liveRecord, officialRank: entry.rank };
  });

  const key = (e) => [-(e.lives_left ?? 0), -e.total_points, -e.goal_difference, -e.goals_scored];
  const compare = (a, b) => {
    const ka = key(a);
    const kb = key(b);
    for (let i = 0; i < ka.length; i += 1) if (ka[i] !== kb[i]) return ka[i] - kb[i];
    return (a.officialRank ?? 0) - (b.officialRank ?? 0) || a.user_id - b.user_id;
  };
  const sorted = [...entries].sort(compare);
  sorted.forEach((e, i) => {
    const prev = sorted[i - 1];
    const level = prev && key(prev).every((v, j) => v === key(e)[j]);
    e.rank = level ? prev.rank : i + 1;
    e.movement = e.officialRank ? e.officialRank - e.rank : 0;
  });
  return { entries: sorted, live: anyLive };
};

// ---- Weekly movement (Michael, 2026-12-16) ----
// Like the Premier League table: an up or down arrow for anyone whose
// place has changed since the end of last gameweek. Shown only while the
// current gameweek is being played, so the table stays clean the rest of
// the week.

// The gameweek has kicked off and still has matches to finish.
export const gameweekInProgress = (fixtures, gameweek, now = new Date()) => {
  const week = fixtures.filter((f) => f.gameweek === gameweek);
  if (!week.some((f) => hasKickedOff(f, now))) return false;
  return week.some((f) => !['finished', 'postponed'].includes(fixtureState(f, now)));
};

const LOSSES = new Set(['LOSS', 'NP']);
const upper = (r) => (r ? String(r).toUpperCase() : null);

// Rank of every player at the end of `upTo`, from their scored picks, with
// the table's order and tie rule (lives, points, goal difference, goals
// scored; equal on all four shares a rank). Map user_id -> rank.
export const playerRanksAfter = ({ members, picks, fixturesById, upTo, hasLives, totalLives = 3 }) => {
  const rows = members.map((m) => {
    let points = 0;
    let losses = 0;
    let gd = 0;
    let gs = 0;
    picks
      .filter((p) => p.user_id === m.user_id && p.gameweek <= upTo && upper(p.result))
      .forEach((p) => {
        points += p.points || 0;
        if (LOSSES.has(upper(p.result))) losses += 1;
        const score = p.team_id ? pickScore(p, fixturesById[p.fixture_id]) : null;
        if (score) {
          gd += score[0] - score[1];
          gs += score[0];
        }
      });
    return { id: m.user_id, key: [-(hasLives ? Math.max(0, totalLives - losses) : 0), -points, -gd, -gs] };
  });
  return rankByKey(rows);
};

// Position of every team at the end of `upTo` in the Teams table, built
// the way the server builds it: every team in the competition (unpicked
// ones at zero), ordered by points players earned with it, then goal
// difference, then times picked (pending picks count), then name.
// Map team_id -> position.
export const teamPositionsAfter = ({ teams, picks, fixturesById, upTo }) => {
  const rows = new Map(teams.map((t) => [t.id, { id: t.id, name: t.name ?? '', points: 0, gd: 0, times: 0 }]));
  picks
    .filter((p) => p.team_id && p.gameweek <= upTo && rows.has(p.team_id))
    .forEach((p) => {
      const t = rows.get(p.team_id);
      t.times += 1;
      if (!upper(p.result)) return;
      t.points += p.points || 0;
      const score = pickScore(p, fixturesById[p.fixture_id]);
      if (score) t.gd += score[0] - score[1];
    });
  const sorted = [...rows.values()].sort(
    (a, b) => b.points - a.points || b.gd - a.gd || b.times - a.times || a.name.localeCompare(b.name)
  );
  return new Map(sorted.map((t, i) => [t.id, i + 1]));
};

function rankByKey(rows) {
  const sorted = [...rows].sort((a, b) => {
    for (let i = 0; i < a.key.length; i += 1) if (a.key[i] !== b.key[i]) return a.key[i] - b.key[i];
    return 0;
  });
  const ranks = new Map();
  sorted.forEach((r, i) => {
    const prev = sorted[i - 1];
    ranks.set(r.id, prev && prev.key.every((v, j) => v === r.key[j]) ? ranks.get(prev.id) : i + 1);
  });
  return ranks;
}

// Places moved since `before` (+ up, - down; 0 when unknown or level).
export const placesMoved = (before, now) => (before && now ? before - now : 0);

// The Teams table as it would be if every match being played ended now:
// points, goal difference and W/D/L of each team's live picks added, then
// re-ordered the way the server orders it (points, goal difference, times
// picked, name). `live` is false when nothing is being played.
export const liveTeamStandings = ({ teamLeaderboard, picks, fixturesById, now = new Date() }) => {
  let anyLive = false;
  const rows = teamLeaderboard.map((team) => {
    const row = { ...team };
    picks
      .filter((p) => p.team_id === team.team_id)
      .forEach((p) => {
        const fixture = fixturesById[p.fixture_id];
        const result = provisionalResult(p, fixture, now);
        if (!result) return;
        anyLive = true;
        const [mine, theirs] = pickScore(p, fixture);
        row.total_points += POINTS[result];
        row.goal_difference += mine - theirs;
        if (result === 'win') row.wins += 1;
        else if (result === 'draw') row.draws += 1;
        else row.losses += 1;
      });
    return row;
  });
  rows.sort(
    (a, b) =>
      b.total_points - a.total_points ||
      b.goal_difference - a.goal_difference ||
      b.times_picked - a.times_picked ||
      String(a.team_name).localeCompare(String(b.team_name))
  );
  return { rows, live: anyLive };
};

// ---- Picks left (Michael, 2026-12-20) ----

// How many more times a player can pick each team: {teamId: left}. A pick
// only counts once its gameweek has come round, so a team saved for
// Gameweek 37 still shows 2/2 in Gameweek 20.
export const picksLeftByTeam = ({ teams, picks, limit, currentGameweek = null }) => {
  const used = {};
  picks.forEach((p) => {
    if (!p.teamId) return;
    if (currentGameweek && p.gameweek > currentGameweek) return;
    used[p.teamId] = (used[p.teamId] ?? 0) + 1;
  });
  const left = {};
  teams.forEach((t) => {
    left[t.id] = Math.max(0, limit - (used[t.id] ?? 0));
  });
  return left;
};


// ---- Moving a pick (Michael, 2026-12-29) ----

// With no picks of a team left, a pick in `gameweek` can take over one of
// that team's picks in another gameweek, if it isn't graded and hasn't
// kicked off. movablePicks lists them all, earliest first (the cell shows
// every one, Michael 2026-12-29); movablePick is the one that moves - the
// furthest ahead, as the server chooses.
export const movablePicks = ({ picks, teamId, gameweek, fixturesById, now = new Date() }) =>
  picks
    .filter(
      (p) =>
        p.team_id === teamId &&
        !p.result &&
        p.gameweek !== gameweek &&
        fixturesById[p.fixture_id] &&
        !hasKickedOff(fixturesById[p.fixture_id], now)
    )
    .sort((a, b) => a.gameweek - b.gameweek || a.id - b.id);

export const movablePick = (args) => movablePicks(args).at(-1) ?? null;

// "GW24, GW31" for a team cell; more than two: "GW24, GW28 +1".
export const savedGameweeksLabel = (picks) => {
  const shown = picks.slice(0, 2).map((p) => `GW${p.gameweek}`).join(', ');
  return picks.length > 2 ? `${shown} +${picks.length - 2}` : shown;
};

// "Gameweek 31" or "Gameweeks 24 and 31" (or "24, 28 and 31").
export const gameweeksPhrase = (picks) => {
  const gws = picks.map((p) => p.gameweek);
  if (gws.length === 1) return `Gameweek ${gws[0]}`;
  return `Gameweeks ${gws.slice(0, -1).join(', ')} and ${gws.at(-1)}`;
};
