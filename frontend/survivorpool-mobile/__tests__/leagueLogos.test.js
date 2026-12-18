// Ligue 1's provider image is a wide picture with a small mark in it, so the
// app ships its own cropped copy (Michael, 2026-12-18).
jest.mock('react-native', () => ({
  Platform: { OS: 'ios', select: (o) => o.ios ?? o.default },
  StyleSheet: { hairlineWidth: 1, create: (s) => s },
}));
jest.mock('../assets/leagues/ligue1.png', () => 'bundled-ligue1');

const { leagueLogoSource } = require('../src/theme/leagueLogos');
const { LEAGUE_IDS } = require('../src/theme/leagues');

describe('leagueLogoSource', () => {
  it('uses the bundled Ligue 1 logo, not the provider’s wide image', () => {
    expect(leagueLogoSource(LEAGUE_IDS.ligue1, 'https://media.api-sports.io/football/leagues/61.png')).toBe('bundled-ligue1');
  });

  it('uses the provider’s image for other leagues, and nothing without one', () => {
    expect(leagueLogoSource(LEAGUE_IDS.premierLeague, 'https://x/39.png')).toEqual({ uri: 'https://x/39.png' });
    expect(leagueLogoSource(LEAGUE_IDS.laLiga, null)).toBeNull();
  });
});
