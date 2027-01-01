// Asks for a rating on Home after a win, per src/utils/reviewPrompt.js.
import { useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { latestWinKey, shouldAskForReview } from './reviewPrompt';

const KEY = 'reviewPrompt.state';

// expo-store-review is only in builds from 1.3.0 on.
let StoreReview = null;
try {
  StoreReview = require('expo-store-review');
} catch (e) {
  StoreReview = null;
}

export default function useReviewPrompt(pools, ready) {
  useEffect(() => {
    if (!ready || !StoreReview) return undefined;
    let cancelled = false;
    let timer = null;
    (async () => {
      let state = {};
      try {
        state = JSON.parse((await AsyncStorage.getItem(KEY)) || '{}') || {};
      } catch (e) {
        state = {};
      }
      const now = Date.now();
      if (!state.firstSeenAt) {
        state.firstSeenAt = now;
        AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
      }
      const winKey = latestWinKey(pools);
      if (!shouldAskForReview({ winKey, state, now })) return;
      try {
        if (!(await StoreReview.isAvailableAsync())) return;
      } catch (e) {
        return;
      }
      // Let Home settle before the system sheet appears.
      timer = setTimeout(async () => {
        if (cancelled) return;
        const next = { ...state, lastAskedAt: Date.now(), lastWinKey: winKey };
        await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {});
        StoreReview.requestReview().catch(() => {});
      }, 1500);
    })();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [pools, ready]);
}
