// League themes (Michael, 2026-12-16): inside a pool, the brand colours
// follow its league, for the top 5 leagues. Everywhere else (and any other
// league) uses the app's own pitch-green brand.
//
// Keyed by API-Football league id (competitions.external_id). Only the
// brand and accent tokens change: surfaces, text, results, lives and double
// weeks keep their meaning in every league.
//
//   brand            hero card and selected-state fill (white text on it)
//   onBrandSecondary secondary text on the hero
//   brandText        selection outlines, links, stepper text on the page
//   brandSubtle      selected team cell, "You" row
//   accent           primary buttons; onAccent is the label on them
//   accentText       "Live" and other accent text on the page
//   accentSubtle     accent-tinted backgrounds
//
// Colours are taken from each league's current identity as published by
// third parties (no official hex values are public for all five); the
// league names and logos themselves are never used as app branding.
export const LEAGUE_IDS = {
  premierLeague: 39,
  laLiga: 140,
  bundesliga: 78,
  serieA: 135,
  ligue1: 61,
};

const theme = (light, dark) => ({ light, dark });

export const LEAGUE_THEMES = {
  // Premier League: deep purple, neon green
  [LEAGUE_IDS.premierLeague]: theme(
    {
      brand: '#37003C',
      onBrandSecondary: '#E2C9E6',
      brandText: '#37003C',
      brandSubtle: '#F3E8F4',
      accent: '#00FF85',
      accentPressed: '#00E077',
      onAccent: '#37003C',
      accentText: '#007A3F',
      accentSubtle: '#DFFBEC',
    },
    {
      brand: '#37003C',
      onBrandSecondary: '#E2C9E6',
      brandText: '#E7A6EE',
      brandSubtle: '#2D1530',
      accent: '#00FF85',
      accentPressed: '#00E077',
      onAccent: '#37003C',
      accentText: '#3DFFA1',
      accentSubtle: '#0D3322',
    }
  ),
  // LaLiga: near-black with its coral red
  [LEAGUE_IDS.laLiga]: theme(
    {
      brand: '#16161E',
      onBrandSecondary: '#D4D4DC',
      brandText: '#C93B35',
      brandSubtle: '#FFE9E8',
      accent: '#FF4B44',
      accentPressed: '#EB3F38',
      onAccent: '#16161E',
      accentText: '#C93B35',
      accentSubtle: '#FFE9E8',
    },
    {
      brand: '#16161E',
      onBrandSecondary: '#D4D4DC',
      brandText: '#FF7A74',
      brandSubtle: '#3A1A1A',
      accent: '#FF4B44',
      accentPressed: '#EB3F38',
      onAccent: '#16161E',
      accentText: '#FF7A74',
      accentSubtle: '#3A1A1A',
    }
  ),
  // Bundesliga: red, with black buttons so they never read as "delete"
  [LEAGUE_IDS.bundesliga]: theme(
    {
      brand: '#D10214',
      onBrandSecondary: '#FFD3D6',
      brandText: '#B00211',
      brandSubtle: '#FDE6E8',
      accent: '#1A1A1A',
      accentPressed: '#000000',
      onAccent: '#FFFFFF',
      accentText: '#B00211',
      accentSubtle: '#FDE6E8',
    },
    {
      brand: '#A80210',
      onBrandSecondary: '#FFD3D6',
      brandText: '#FF6B76',
      brandSubtle: '#3A1417',
      accent: '#F2F2F2',
      accentPressed: '#D9D9D9',
      onAccent: '#1A1A1A',
      accentText: '#FF6B76',
      accentSubtle: '#3A1417',
    }
  ),
  // Serie A: deep navy, electric blue
  [LEAGUE_IDS.serieA]: theme(
    {
      brand: '#0B1E3F',
      onBrandSecondary: '#C9D6EE',
      brandText: '#1557D6',
      brandSubtle: '#E5EDFD',
      accent: '#1F6BFF',
      accentPressed: '#155ADF',
      onAccent: '#FFFFFF',
      accentText: '#1557D6',
      accentSubtle: '#E5EDFD',
    },
    {
      brand: '#0B1E3F',
      onBrandSecondary: '#C9D6EE',
      brandText: '#7FA8FF',
      brandSubtle: '#142846',
      accent: '#3D80FF',
      accentPressed: '#2A6EEB',
      onAccent: '#FFFFFF',
      accentText: '#7FA8FF',
      accentSubtle: '#142846',
    }
  ),
  // Ligue 1: navy, fluorescent lime
  [LEAGUE_IDS.ligue1]: theme(
    {
      brand: '#091C3E',
      onBrandSecondary: '#C8D2E4',
      brandText: '#091C3E',
      brandSubtle: '#E6EBF4',
      accent: '#CDFB0A',
      accentPressed: '#B9E400',
      onAccent: '#091C3E',
      accentText: '#5A7000',
      accentSubtle: '#F3FDD2',
    },
    {
      brand: '#091C3E',
      onBrandSecondary: '#C8D2E4',
      brandText: '#9FB4DA',
      brandSubtle: '#13264A',
      accent: '#CDFB0A',
      accentPressed: '#B9E400',
      onAccent: '#091C3E',
      accentText: '#D8FF3D',
      accentSubtle: '#243312',
    }
  ),
};

// Brand/accent overrides for a league, or null to keep the app's own brand.
export const leagueThemeFor = (externalId, isDark) => {
  const entry = LEAGUE_THEMES[externalId];
  return entry ? (isDark ? entry.dark : entry.light) : null;
};

// League logos that are a single dark colour and vanish on a dark
// background. In dark mode they're drawn in white (iOS recolours every
// opaque pixel of the image). Michael, 2026-12-18: Ligue 1 and the Premier
// League lion were invisible on the dark Create pool list.
const ONE_COLOUR_DARK_LOGOS = new Set([LEAGUE_IDS.ligue1, LEAGUE_IDS.premierLeague]);

export const leagueLogoTint = (externalId, isDark) =>
  isDark && ONE_COLOUR_DARK_LOGOS.has(externalId) ? '#FFFFFF' : undefined;
