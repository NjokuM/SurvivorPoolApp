import {
  latestSeasonPerLeague,
  filterCompetitions,
  isFullSeason,
  seasonStarted,
  suggestedDoubleWeeks,
  timesPerTeamRange,
  livesSummary,
  timesPerTeamSummary,
  doubleWeeksSummary,
  timesPerTeamHelper,
  shareMessage,
  buildCreatePoolRequest,
  isBetweenSeasons,
  sortForCreatePool,
} from '../src/utils/createPool';

// League of Ireland Premier Division before the season: 10 teams, 36 gameweeks.
const fullSeason = {
  team_count: 10,
  total_gameweeks: 36,
  remaining_gameweeks: 36,
  min_max_picks_per_team: 4,
  default_max_picks_per_team: 4,
};
// Premier League at Gameweek 15.
const started = {
  team_count: 20,
  total_gameweeks: 38,
  remaining_gameweeks: 24,
  min_max_picks_per_team: 2,
  default_max_picks_per_team: 2,
};

describe('latestSeasonPerLeague', () => {
  it('keeps only the newest season of each league', () => {
    const list = [
      { id: 1, external_id: 39, season: 2025, name: 'Premier League' },
      { id: 2, external_id: 39, season: 2026, name: 'Premier League' },
      { id: 3, external_id: 357, season: 2026, name: 'Premier Division' },
    ];
    expect(latestSeasonPerLeague(list).map((c) => c.id)).toEqual([2, 3]);
  });

  it('leaves out cups', () => {
    const list = [
      { id: 3, external_id: 357, season: 2026, name: 'Premier Division', type: 'League' },
      { id: 4, external_id: 359, season: 2026, name: 'FAI Cup', type: 'Cup' },
    ];
    expect(latestSeasonPerLeague(list).map((c) => c.id)).toEqual([3]);
  });

  it('handles an empty or missing list', () => {
    expect(latestSeasonPerLeague([])).toEqual([]);
    expect(latestSeasonPerLeague()).toEqual([]);
  });
});

describe('filterCompetitions', () => {
  const list = [
    { name: 'Premier League', country: 'England' },
    { name: 'Premier Division', country: 'Ireland' },
  ];
  it('matches name or country, ignoring case and spaces', () => {
    expect(filterCompetitions(list, ' ireland ')).toHaveLength(1);
    expect(filterCompetitions(list, 'premier')).toHaveLength(2);
    expect(filterCompetitions(list, '')).toBe(list);
  });
});

describe('season state', () => {
  it('treats unknown limits as a full season', () => {
    expect(isFullSeason(null)).toBe(true);
    expect(seasonStarted(null)).toBe(false);
  });
  it('knows a season has started', () => {
    expect(seasonStarted(started)).toBe(true);
    expect(seasonStarted(fullSeason)).toBe(false);
  });
});

describe('suggestedDoubleWeeks', () => {
  it('fills the gap for a full season (10 x 4 - 36 = 4)', () => {
    expect(suggestedDoubleWeeks(fullSeason, 4)).toBe(4);
  });
  it('follows the times-per-team value', () => {
    // 10 x 5 - 36 = 14: more than 5, so none suggested
    expect(suggestedDoubleWeeks(fullSeason, 5)).toBe(0);
  });
  it('is 0 once the season has started', () => {
    expect(suggestedDoubleWeeks(started, 2)).toBe(0);
  });
  it('is 0 without limits', () => {
    expect(suggestedDoubleWeeks(null, 2)).toBe(0);
  });
});

describe('timesPerTeamRange', () => {
  it('uses the competition minimum and default', () => {
    expect(timesPerTeamRange(fullSeason)).toEqual({ min: 4, max: 5, initial: 4 });
  });
  it('falls back to 1 to 5, default 2, without limits', () => {
    expect(timesPerTeamRange(null)).toEqual({ min: 1, max: 5, initial: 2 });
  });
  it('never puts the ceiling under the minimum', () => {
    expect(timesPerTeamRange({ ...fullSeason, min_max_picks_per_team: 7, default_max_picks_per_team: 7 }).max).toBe(7);
  });
});

describe('copy', () => {
  it('pluralises the rules summary', () => {
    expect(livesSummary(1)).toBe('1 life each');
    expect(livesSummary(3)).toBe('3 lives each');
    expect(timesPerTeamSummary(1)).toBe('1 pick per team');
    expect(timesPerTeamSummary(2)).toBe('2 picks per team');
    expect(doubleWeeksSummary(0)).toBe('No double weeks');
    expect(doubleWeeksSummary(1)).toBe('1 double week each');
    expect(doubleWeeksSummary(2)).toBe('2 double weeks each');
  });
  it('mentions the minimum only when it is above 1', () => {
    expect(timesPerTeamHelper(2)).toMatch(/needs at least 2\.$/);
    expect(timesPerTeamHelper(1)).toBeNull();
  });
  it('writes the share message with typographic quotes', () => {
    expect(shareMessage('Five-a-side lads', 'K7Q2MX')).toBe(
      'Join my pool “Five-a-side lads” on Survivor Pool. Invite code: K7Q2MX'
    );
  });
  it('adds the invite link so friends can tap straight in', () => {
    expect(shareMessage('Five-a-side lads', 'K7Q2MX', 'https://host/join/K7Q2MX')).toBe(
      'Join my pool “Five-a-side lads” on Survivor Pool: https://host/join/K7Q2MX\nInvite code: K7Q2MX'
    );
  });
});

describe('buildCreatePoolRequest', () => {
  const base = { name: 'Five-a-side lads', competitionId: 7, totalLives: 3, maxPicks: 2, userId: 42 };

  it('sends a points pool with its double weeks and no lives', () => {
    expect(buildCreatePoolRequest({ ...base, hasLives: false, doubleWeeks: 2 })).toEqual({
      name: 'Five-a-side lads',
      competition_id: 7,
      has_lives: false,
      total_lives: 0,
      max_picks_per_team: 2,
      double_weeks: 2,
      creator_id: 42,
    });
  });

  it('never sends double weeks for a survivor pool', () => {
    const body = buildCreatePoolRequest({ ...base, hasLives: true, doubleWeeks: 3 });
    expect(body.double_weeks).toBe(0);
    expect(body.total_lives).toBe(3);
  });

  it('no longer sends a description', () => {
    expect(buildCreatePoolRequest({ ...base, hasLives: false, doubleWeeks: 0 })).not.toHaveProperty('description');
  });
});

describe('between seasons', () => {
  it('is between seasons only when the server says nothing is to come', () => {
    expect(isBetweenSeasons({ next_kickoff: null })).toBe(true);
    expect(isBetweenSeasons({ next_kickoff: '2027-02-06T19:45:00Z' })).toBe(false);
    // An older server without the field: treat the league as open.
    expect(isBetweenSeasons({})).toBe(false);
  });

  it('lists open leagues first', () => {
    const list = [
      { id: 1, next_kickoff: null },
      { id: 2, next_kickoff: '2026-12-19T12:30:00Z' },
      { id: 3 },
    ];
    expect(sortForCreatePool(list).map((c) => c.id)).toEqual([2, 3, 1]);
  });
});
