// Team colours for the Summary card (Michael, 2026-12-16): with a pick
// made, the card takes the picked team's colour instead of the league's.
//
// Keyed by API-Football team id (teams.external_id), with the name as a
// fallback in case an id is wrong. Each colour is the club's main colour,
// or its darker second colour where the main one is too light for the
// card's white text (Man City, Wolves, Leeds, Norwich): every value keeps
// white text at 4.5:1 or better. Teams not listed keep the league colour.
//
// Premier League and recent Championship clubs for now; the other top-5
// leagues can be added the same way.
const TEAMS = [
  [42, 'Arsenal', '#C8102E'],
  [66, 'Aston Villa', '#670E36'],
  [35, 'Bournemouth', '#B50E12'],
  [55, 'Brentford', '#C8102E'],
  [51, 'Brighton', '#0057B8'],
  [44, 'Burnley', '#6C1D45'],
  [49, 'Chelsea', '#034694'],
  [52, 'Crystal Palace', '#1B458F'],
  [45, 'Everton', '#003399'],
  [36, 'Fulham', '#1A1A1A'],
  [63, 'Leeds', '#1D428A'],
  [40, 'Liverpool', '#C8102E'],
  [50, 'Manchester City', '#1C5A8F'],
  [33, 'Manchester United', '#C70101'],
  [34, 'Newcastle', '#241F20'],
  [65, 'Nottingham Forest', '#B80E28'],
  [746, 'Sunderland', '#C21A23'],
  [47, 'Tottenham', '#132257'],
  [48, 'West Ham', '#7A263A'],
  [39, 'Wolves', '#231F20'],
  [57, 'Ipswich', '#0044A9'],
  [1346, 'Coventry', '#0E5AA7'],
  [64, 'Hull City', '#A35200'],
  [46, 'Leicester', '#003090'],
  [41, 'Southampton', '#C8102E'],
  [62, 'Sheffield Utd', '#BA0C2F'],
  [70, 'Middlesbrough', '#C8102E'],
  [71, 'Norwich', '#00703C'],
  [60, 'West Brom', '#122F67'],
];

const byId = new Map(TEAMS.map(([id, , colour]) => [id, colour]));
const byName = new Map(TEAMS.map(([, name, colour]) => [name.toLowerCase(), colour]));

// The card colour for a team ({ external_id, name }), or null.
export const teamColorFor = (team) => {
  if (!team) return null;
  return byId.get(team.external_id) ?? byName.get(String(team.name ?? '').toLowerCase()) ?? null;
};
