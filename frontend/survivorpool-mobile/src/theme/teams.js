// Team colours for the Summary card (Michael, 2026-12-16): with a pick
// made, the card takes the picked team's colour instead of the league's.
// Every league in the app (cups are not pool competitions).
//
// Each entry: [API-Football team id or null, name, colour].
//   - Matched by id first (teams.external_id), then by name, so a wrong or
//     missing id still finds the club. Names are compared without accents,
//     punctuation or "FC"/"AFC"/"CF", and a key also matches a longer name
//     that starts with it ("galway" matches "Galway United").
//   - The colour is the club's main colour, or its darker second colour
//     where the main one is too light for the card's white text (yellow,
//     sky blue, white clubs). Every value keeps white text at 4.5:1 or
//     better, so many reds share one safe red.
//   - Teams not listed keep the league colour.
// Ids for the five leagues on int were read from int (2026-12-16); the
// Portuguese, Dutch and Irish clubs (prod only) rely on the name match.
const RED = '#C8102E';
const BLACK = '#1A1A1A';
const GREEN = '#007A3D';

const TEAMS = [
  // Premier League (and recent Championship clubs)
  [42, 'Arsenal', RED],
  [66, 'Aston Villa', '#670E36'],
  [35, 'Bournemouth', '#B50E12'],
  [55, 'Brentford', RED],
  [51, 'Brighton', '#0057B8'],
  [44, 'Burnley', '#6C1D45'],
  [49, 'Chelsea', '#034694'],
  [1346, 'Coventry', '#0E5AA7'],
  [52, 'Crystal Palace', '#1B458F'],
  [45, 'Everton', '#003399'],
  [36, 'Fulham', BLACK],
  [64, 'Hull City', '#A35200'],
  [57, 'Ipswich', '#0044A9'],
  [63, 'Leeds', '#1D428A'],
  [40, 'Liverpool', RED],
  [50, 'Manchester City', '#1C5A8F'],
  [33, 'Manchester United', '#C70101'],
  [34, 'Newcastle', '#241F20'],
  [65, 'Nottingham Forest', '#B80E28'],
  [746, 'Sunderland', '#C21A23'],
  [47, 'Tottenham', '#132257'],
  [48, 'West Ham', '#7A263A'],
  [39, 'Wolves', '#231F20'],
  [46, 'Leicester', '#003090'],
  [41, 'Southampton', RED],
  [62, 'Sheffield Utd', '#BA0C2F'],
  [70, 'Middlesbrough', RED],
  [71, 'Norwich', GREEN],
  [60, 'West Brom', '#122F67'],

  // La Liga
  [542, 'Alaves', '#0761AF'],
  [531, 'Athletic Club', RED],
  [530, 'Atletico Madrid', '#CB3524'],
  [529, 'Barcelona', '#A50044'],
  [538, 'Celta Vigo', '#2A6CB0'],
  [544, 'Deportivo La Coruna', '#0047AB'],
  [797, 'Elche', '#05642C'],
  [540, 'Espanyol', '#0057A8'],
  [546, 'Getafe', '#005999'],
  [547, 'Girona', RED],
  [539, 'Levante', '#0A3A7E'],
  [535, 'Malaga', '#0060A8'],
  [798, 'Mallorca', '#B3000F'],
  [727, 'Osasuna', '#B5121B'],
  [718, 'Oviedo', '#0047AB'],
  [4665, 'Racing Santander', GREEN],
  [728, 'Rayo Vallecano', RED],
  [543, 'Real Betis', GREEN],
  [541, 'Real Madrid', '#00529F'],
  [548, 'Real Sociedad', '#0067B1'],
  [536, 'Sevilla', RED],
  [532, 'Valencia', BLACK],
  [533, 'Villarreal', '#005187'],

  // Ligue 1
  [77, 'Angers', BLACK],
  [108, 'Auxerre', '#0055A4'],
  [110, 'Estac Troyes', '#005CA9'],
  [111, 'Le Havre', '#1D3A6B'],
  [1298, 'Le Mans', RED],
  [116, 'Lens', RED],
  [79, 'Lille', RED],
  [97, 'Lorient', '#B84300'],
  [80, 'Lyon', '#1D3D8F'],
  [81, 'Marseille', '#0071A8'],
  [112, 'Metz', '#7A0E2B'],
  [91, 'Monaco', RED],
  [83, 'Nantes', GREEN],
  [84, 'Nice', '#B5121B'],
  [114, 'Paris FC', '#1B2A4A'],
  [85, 'Paris Saint Germain', '#004170'],
  [94, 'Rennes', RED],
  [106, 'Stade Brestois 29', RED],
  [95, 'Strasbourg', '#005DA4'],
  [96, 'Toulouse', '#5B2D8E'],

  // Bundesliga
  [180, '1. FC Heidenheim', RED],
  [192, '1. FC Köln', RED],
  [167, '1899 Hoffenheim', '#1961B5'],
  [168, 'Bayer Leverkusen', RED],
  [157, 'Bayern München', '#DC052D'],
  [165, 'Borussia Dortmund', BLACK],
  [163, 'Borussia Mönchengladbach', GREEN],
  [169, 'Eintracht Frankfurt', BLACK],
  [170, 'FC Augsburg', '#BA3733'],
  [174, 'FC Schalke 04', '#004D9D'],
  [186, 'FC St. Pauli', '#5C3A21'],
  [164, 'FSV Mainz 05', '#C3141E'],
  [175, 'Hamburger SV', '#005CA9'],
  [173, 'RB Leipzig', RED],
  [160, 'SC Freiburg', RED],
  [185, 'SC Paderborn 07', '#00427A'],
  [1660, 'SV Elversberg', BLACK],
  [182, 'Union Berlin', RED],
  [172, 'VfB Stuttgart', RED],
  [161, 'VfL Wolfsburg', '#1D7A33'],
  [162, 'Werder Bremen', '#137A44'],

  // Serie A
  [489, 'AC Milan', '#A50E15'],
  [497, 'AS Roma', '#8E1F2F'],
  [499, 'Atalanta', '#1A5C9E'],
  [500, 'Bologna', '#A21C26'],
  [490, 'Cagliari', '#0A2A5E'],
  [895, 'Como', '#005DAA'],
  [520, 'Cremonese', '#9E1B32'],
  [502, 'Fiorentina', '#482E92'],
  [512, 'Frosinone', '#003C82'],
  [495, 'Genoa', '#AD1F2C'],
  [505, 'Inter', '#010E80'],
  [496, 'Juventus', BLACK],
  [487, 'Lazio', '#2F6FA8'],
  [867, 'Lecce', '#B8001F'],
  [1579, 'Monza', RED],
  [492, 'Napoli', '#0067A8'],
  [523, 'Parma', '#003F87'],
  [801, 'Pisa', BLACK],
  [488, 'Sassuolo', GREEN],
  [503, 'Torino', '#8A1E03'],
  [494, 'Udinese', BLACK],
  [517, 'Venezia', BLACK],
  [504, 'Verona', '#00427F'],

  // Primeira Liga (prod only: matched by name)
  [null, 'Benfica', RED],
  [null, 'FC Porto', '#003D8F'],
  [null, 'Porto', '#003D8F'],
  [null, 'Sporting CP', GREEN],
  [null, 'Sporting', GREEN],
  [null, 'SC Braga', RED],
  [null, 'Braga', RED],
  [null, 'Vitoria Guimaraes', BLACK],
  [null, 'Guimaraes', BLACK],
  [null, 'Famalicao', '#0046AD'],
  [null, 'Gil Vicente', RED],
  [null, 'Rio Ave', GREEN],
  [null, 'Moreirense', GREEN],
  [null, 'Estoril', '#003B7E'],
  [null, 'Casa Pia', BLACK],
  [null, 'Arouca', '#003B7E'],
  [null, 'Santa Clara', RED],
  [null, 'Nacional', BLACK],
  [null, 'AVS', RED],
  [null, 'Estrela', RED],
  [null, 'Tondela', GREEN],
  [null, 'Alverca', RED],

  // Eredivisie (prod only: matched by name)
  [null, 'Ajax', RED],
  [null, 'PSV', RED],
  [null, 'Feyenoord', RED],
  [null, 'AZ Alkmaar', RED],
  [null, 'AZ', RED],
  [null, 'Twente', RED],
  [null, 'Utrecht', RED],
  [null, 'Heerenveen', '#00539F'],
  [null, 'Sparta Rotterdam', RED],
  [null, 'NEC', '#B5121B'],
  [null, 'GO Ahead Eagles', RED],
  [null, 'Heracles', BLACK],
  [null, 'Fortuna Sittard', GREEN],
  [null, 'PEC Zwolle', '#0059A8'],
  [null, 'Zwolle', '#0059A8'],
  [null, 'Groningen', GREEN],
  [null, 'Willem II', '#002F6C'],
  [null, 'NAC Breda', BLACK],
  [null, 'Excelsior', RED],
  [null, 'Telstar', BLACK],
  [null, 'Volendam', '#B84300'],
  [null, 'Almere City', RED],
  [null, 'RKC Waalwijk', '#0055A4'],

  // League of Ireland Premier Division and First Division (prod only)
  [null, 'Shamrock Rovers', GREEN],
  [null, 'Bohemians', RED],
  [null, 'Bohemian', RED],
  [null, 'Shelbourne', RED],
  [null, 'St Patricks', RED],
  [null, 'Derry City', RED],
  [null, 'Dundalk', BLACK],
  [null, 'Sligo Rovers', RED],
  [null, 'Waterford', '#0055A4'],
  [null, 'Galway', '#7A1F2B'],
  [null, 'Drogheda', '#7A1E3A'],
  [null, 'Cork City', GREEN],
  [null, 'UCD', '#002F6C'],
  [null, 'University College Dublin', '#002F6C'],
  [null, 'Athlone', '#00427A'],
  [null, 'Bray Wanderers', GREEN],
  [null, 'Cobh Ramblers', '#7A1E3A'],
  [null, 'Finn Harps', '#0055A4'],
  [null, 'Kerry', '#006B3F'],
  [null, 'Longford', RED],
  [null, 'Treaty United', '#0055A4'],
  [null, 'Wexford', '#5B2D8E'],
];

// "St. Patrick's Athl." -> "st patricks athl"; "1. FC Köln" -> "1 koln"
export const normalizeTeamName = (name) =>
  String(name ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, '')
    .split(/\s+/)
    .filter((w) => w && !['fc', 'afc', 'cf', 'sc', 'ac'].includes(w))
    .join(' ');

const byId = new Map(TEAMS.filter(([id]) => id).map(([id, , colour]) => [id, colour]));
// Longest keys first so "sporting cp" wins over "sporting".
const byName = TEAMS.map(([, name, colour]) => [normalizeTeamName(name), colour])
  .filter(([key]) => key)
  .sort((a, b) => b[0].length - a[0].length);

// The card colour for a team ({ external_id, name }), or null.
export const teamColorFor = (team) => {
  if (!team) return null;
  const fromId = byId.get(team.external_id);
  if (fromId) return fromId;
  const name = normalizeTeamName(team.name);
  if (!name) return null;
  const hit = byName.find(([key]) => name === key || name.startsWith(`${key} `));
  return hit ? hit[1] : null;
};

// A double week's card is a neutral slate, not the first team's colour
// (Michael, 2026-12-17: Everton shouldn't sit on Arsenal red). White text
// on it is 6.3:1. Dark mode uses a deeper slate so the card doesn't look
// washed out against the dark background.
export const DOUBLE_WEEK_CARD = '#53605A';
export const DOUBLE_WEEK_CARD_DARK = '#3B4740';

// The Summary card's colour for this gameweek's team picks (in pick
// order): the team's colour for one pick, slate for a double week, null
// (the league colour) for none or an unlisted team.
export const heroColorFor = (teamPicks, teamsById, isDark = false) => {
  const picks = (teamPicks ?? []).filter((p) => p.team_id);
  if (picks.length > 1) return isDark ? DOUBLE_WEEK_CARD_DARK : DOUBLE_WEEK_CARD;
  return picks.length ? teamColorFor(teamsById[picks[0].team_id]) : null;
};

export const TEAM_COLOURS = TEAMS;
