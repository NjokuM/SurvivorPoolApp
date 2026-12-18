// League logos bundled with the app, used instead of the football data
// provider's image when that image doesn't work in the logo slot (Michael,
// 2026-12-18: Ligue 1's is a wide 267x150 picture with the mark small in the
// middle, so it came out tiny). Cropped from the provider's image to the mark.
import { LEAGUE_IDS } from './leagues';

const LOCAL = {
  [LEAGUE_IDS.ligue1]: require('../../assets/leagues/ligue1.png'),
};

// An <Image source> for a league: the bundled copy if there is one, else the
// provider's URL (null when there's neither).
export const leagueLogoSource = (externalId, uri) => LOCAL[externalId] ?? (uri ? { uri } : null);
