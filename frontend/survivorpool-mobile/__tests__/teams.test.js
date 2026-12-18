import { DOUBLE_WEEK_CARD, DOUBLE_WEEK_CARD_DARK, TEAM_COLOURS, heroColorFor, normalizeTeamName, teamColorFor } from '../src/theme/teams';

// WCAG relative luminance and contrast against white text.
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const lin = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};
const contrastWithWhite = (hex) => 1.05 / (luminance(hex) + 0.05);

describe('team colours', () => {
  it('keeps white text readable on every colour', () => {
    TEAM_COLOURS.forEach(([, name, colour]) => {
      if (contrastWithWhite(colour) < 4.5) throw new Error(`${name} ${colour} is ${contrastWithWhite(colour).toFixed(2)}:1`);
    });
  });

  it('matches by id first', () => {
    expect(teamColorFor({ external_id: 51, name: 'Something else' })).toBe('#0057B8');
  });

  it('falls back to the name, ignoring accents, punctuation and FC', () => {
    expect(teamColorFor({ external_id: 999999, name: 'Brighton' })).toBe('#0057B8');
    expect(teamColorFor({ external_id: null, name: "St. Patrick's Athl." })).toBe('#C8102E');
    expect(teamColorFor({ name: 'Galway United' })).toBe('#7A1F2B');
    expect(teamColorFor({ name: 'Shamrock Rovers' })).toBe('#007A3D');
    expect(teamColorFor({ name: 'FC Porto' })).toBe('#003D8F');
  });

  it('prefers the longer name', () => {
    expect(teamColorFor({ name: 'Sporting CP' })).toBe('#007A3D');
  });

  it('returns null for an unknown team', () => {
    expect(teamColorFor({ external_id: 1, name: 'Nowhere Town' })).toBeNull();
    expect(teamColorFor(null)).toBeNull();
  });

  it('normalizes names', () => {
    expect(normalizeTeamName('1. FC Köln')).toBe('1 koln');
    expect(normalizeTeamName("St. Patrick's Athl.")).toBe('st patricks athl');
  });
});

describe('heroColorFor', () => {
  const teamsById = { 1: { id: 1, name: 'Arsenal' }, 2: { id: 2, name: 'Everton' } };
  it('uses the team colour for one pick', () => {
    expect(heroColorFor([{ team_id: 1 }], teamsById)).toBe(teamColorFor(teamsById[1]));
  });
  it('uses neutral slate for a double week, not the first team', () => {
    expect(heroColorFor([{ team_id: 1 }, { team_id: 2 }], teamsById)).toBe(DOUBLE_WEEK_CARD);
    expect(contrastWithWhite(DOUBLE_WEEK_CARD)).toBeGreaterThanOrEqual(4.5);
    expect(heroColorFor([{ team_id: 1 }, { team_id: 2 }], teamsById, true)).toBe(DOUBLE_WEEK_CARD_DARK);
    expect(contrastWithWhite(DOUBLE_WEEK_CARD_DARK)).toBeGreaterThanOrEqual(4.5);
  });
  it('is null with no pick or only a missed week', () => {
    expect(heroColorFor([], teamsById)).toBeNull();
    expect(heroColorFor([{ team_id: null }], teamsById)).toBeNull();
  });
});
