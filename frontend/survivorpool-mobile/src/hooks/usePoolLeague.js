// The API-Football league id for a pool's competition, for
// LeagueThemeProvider. Null until known (the app's own colours show);
// instant for a competition this session has already looked up.
import { useEffect, useState } from 'react';
import apiService from '../api/apiService';

export default function usePoolLeague(competitionId) {
  const [leagueId, setLeagueId] = useState(() => apiService.cachedLeagueId(competitionId) ?? null);

  useEffect(() => {
    let alive = true;
    if (!competitionId) return undefined;
    const cached = apiService.cachedLeagueId(competitionId);
    if (cached !== undefined) {
      setLeagueId(cached);
      return undefined;
    }
    apiService
      .getLeagueId(competitionId)
      .then((id) => {
        if (alive) setLeagueId(id);
      })
      .catch(() => {}); // theme only: keep the app's colours
    return () => {
      alive = false;
    };
  }, [competitionId]);

  return leagueId;
}
