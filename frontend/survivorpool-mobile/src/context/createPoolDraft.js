// The answers of the Create Pool flow, shared by its three steps so Back
// and forward again keep everything (create-pool.md 1). A tiny module store:
// the chooser resets it when a new flow starts, success resets it at the end.
import { useSyncExternalStore } from 'react';
import apiService from '../api/apiService';
import { LIVES_DEFAULT, TIMES_PER_TEAM_FALLBACK, suggestedDoubleWeeks, timesPerTeamRange } from '../utils/createPool';

const initialState = () => ({
  competition: null,
  pickLimits: null,
  limitsLoading: false,
  hasLives: false, // Points is the default format (Michael, 2026-12-13)
  name: '',
  totalLives: LIVES_DEFAULT,
  minPicks: 1,
  maxPicks: TIMES_PER_TEAM_FALLBACK,
  doubleWeeks: 0,
  doubleWeeksTouched: false,
});

let state = initialState();
let limitsRequest = 0;
const listeners = new Set();

const set = (patch) => {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
};

const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const createPoolDraft = {
  get: () => state,

  reset() {
    limitsRequest += 1;
    set(initialState());
  },

  // Step 1. Each competition's team count and remaining gameweeks decide how
  // low times-per-team can go; fetch them now so step 2 knows whether the
  // season has started and step 3 has its defaults.
  async selectCompetition(competition) {
    if (state.competition?.id === competition.id && (state.pickLimits || state.limitsLoading)) return;
    const request = ++limitsRequest;
    set({
      competition,
      pickLimits: null,
      limitsLoading: true,
      minPicks: 1,
      maxPicks: TIMES_PER_TEAM_FALLBACK,
      doubleWeeks: 0,
      doubleWeeksTouched: false,
    });
    try {
      const limits = await apiService.getPickLimits(competition.id);
      if (request !== limitsRequest) return;
      const { min, initial } = timesPerTeamRange(limits);
      set({
        pickLimits: limits,
        limitsLoading: false,
        minPicks: min,
        maxPicks: initial,
        doubleWeeks: suggestedDoubleWeeks(limits, initial),
      });
    } catch (error) {
      if (request !== limitsRequest) return;
      if (__DEV__) console.warn('Error fetching pick limits:', error);
      // As before: fall back to a minimum of 1 and the flat default.
      set({ limitsLoading: false, minPicks: 1 });
    }
  },

  setHasLives: (hasLives) => set({ hasLives }),
  setName: (name) => set({ name }),
  setTotalLives: (totalLives) => set({ totalLives }),

  // Changing times per team moves the suggested double weeks along, until
  // the creator sets double weeks themselves.
  setMaxPicks(maxPicks) {
    set({
      maxPicks,
      doubleWeeks: state.doubleWeeksTouched ? state.doubleWeeks : suggestedDoubleWeeks(state.pickLimits, maxPicks),
    });
  },

  setDoubleWeeks: (doubleWeeks) => set({ doubleWeeks, doubleWeeksTouched: true }),
};

export function useCreatePoolDraft() {
  return useSyncExternalStore(subscribe, createPoolDraft.get);
}

export default createPoolDraft;
