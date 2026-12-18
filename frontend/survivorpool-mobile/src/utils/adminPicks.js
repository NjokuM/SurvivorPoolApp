// Rules for the admin "Edit picks" screen. The backend replaces a
// gameweek's picks wholesale with what is sent (admin_routes.py): one pick,
// or two for a double week (points pools only, two different teams, the
// same match allowed). Deadlines and the times-per-team limit don't apply.

// How many teams the admin picks for the week: two with the double-week
// switch on, otherwise one.
export const picksNeeded = (double) => (double ? 2 : 1);

// Whether the double-week switch can be turned on for this week. A week
// that is already a double week can always stay one; otherwise the member
// needs one left. Survivor pools never have double weeks.
export const canUseDoubleWeek = ({ hasLives, memberDoubleWeeks, alreadyDouble }) => {
  if (hasLives !== false) return false;
  if (alreadyDouble) return true;
  if (!memberDoubleWeeks) return false;
  return memberDoubleWeeks.allowance - memberDoubleWeeks.used > 0;
};

// The request body's picks for the selected teams, or null when a team has
// no match that gameweek or the selection is not complete.
export const adminPicksFor = (selection, fixtures, gameweek, double) => {
  if (selection.length !== picksNeeded(double)) return null;
  const picks = selection.map((teamId) => {
    const fixture = fixtures.find(
      (f) => f.gameweek === gameweek && (f.home_team_id === teamId || f.away_team_id === teamId)
    );
    return fixture ? { fixture_id: fixture.id, team_id: teamId } : null;
  });
  return picks.every(Boolean) ? picks : null;
};

// The save button's label: "Save pick: Arsenal" / "Save picks: Arsenal and
// Chelsea".
export const saveLabel = (names) =>
  names.length > 1 ? `Save picks: ${names.join(' and ')}` : `Save pick: ${names[0] ?? ''}`;
