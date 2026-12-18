jest.mock('react-native', () => ({
  Platform: { OS: 'ios', select: (options) => options.ios ?? options.default },
  StyleSheet: { hairlineWidth: 1, create: (styles) => styles },
}));

import { LEAGUE_IDS, LEAGUE_THEMES, leagueThemeFor } from '../src/theme/leagues';
import { light, dark } from '../src/theme/tokens';

describe('league themes', () => {
  it('covers the top 5 leagues', () => {
    expect(Object.keys(LEAGUE_THEMES).map(Number).sort()).toEqual(Object.values(LEAGUE_IDS).sort());
  });

  it('only overrides brand and accent tokens that exist in both schemes', () => {
    Object.values(LEAGUE_THEMES).forEach(({ light: l, dark: d }) => {
      expect(Object.keys(l).sort()).toEqual(Object.keys(d).sort());
      Object.keys(l).forEach((key) => {
        expect(key).toMatch(/^(brand|onBrand|accent|onAccent)/);
        expect(light).toHaveProperty(key);
        expect(dark).toHaveProperty(key);
      });
    });
  });

  it('gives the Premier League its purple, and other leagues nothing', () => {
    expect(leagueThemeFor(39, false).brand).toBe('#37003C');
    expect(leagueThemeFor(39, true).brand).toBe('#37003C');
    expect(leagueThemeFor(357, false)).toBeNull(); // e.g. League of Ireland
    expect(leagueThemeFor(null, false)).toBeNull();
  });
});

describe('leagueLogoTint', () => {
  const { leagueLogoTint, LEAGUE_IDS: IDS } = require('../src/theme/leagues');

  // Michael, 2026-12-18: the Ligue 1 logo (all dark navy) vanished on the
  // dark Create pool list.
  it('draws the one-colour Ligue 1 logo in white in dark mode', () => {
    expect(leagueLogoTint(IDS.ligue1, true)).toBe('#FFFFFF');
  });

  it('draws the dark purple Premier League lion in white in dark mode too', () => {
    expect(leagueLogoTint(IDS.premierLeague, true)).toBe('#FFFFFF');
  });

  it('leaves it alone in light mode, and leaves multi-colour logos alone', () => {
    expect(leagueLogoTint(IDS.ligue1, false)).toBeUndefined();
    expect(leagueLogoTint(IDS.laLiga, true)).toBeUndefined();
    expect(leagueLogoTint(undefined, true)).toBeUndefined();
  });
});
