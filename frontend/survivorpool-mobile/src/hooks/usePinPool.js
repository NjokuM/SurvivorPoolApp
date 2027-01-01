// Pin or unpin a pool to Home (Michael, 2027-01-01). Updates the list
// straight away and puts it back if the server says no.
//
// const togglePin = usePinPool(setPools, { announce });
//   announce  show a toast when it's done (Home, where holding a card pins it
//             and the card moves, so say what happened)
// togglePin(pool)
import { useCallback } from 'react';
import apiService from '../api/apiService';
import { toast } from '../components/feedback/toast';

const idOf = (pool) => pool.pool_id || pool.id;

export default function usePinPool(setPools, { announce = false } = {}) {
  return useCallback(
    async (pool) => {
      const id = idOf(pool);
      const pinning = !pool.pinned_at;
      const set = (pinnedAt) => setPools((pools) => pools.map((p) => (idOf(p) === id ? { ...p, pinned_at: pinnedAt } : p)));
      set(pinning ? new Date().toISOString() : null);
      try {
        const res = pinning ? await apiService.pinPool(id) : await apiService.unpinPool(id);
        set(res?.pinned_at ?? null);
        if (announce) toast.success(pinning ? 'Pinned to Home' : 'Unpinned from Home', { detail: pool.name });
      } catch (error) {
        set(pool.pinned_at ?? null);
        toast.error(pinning ? 'Couldn’t pin the pool' : 'Couldn’t unpin the pool', { error });
      }
    },
    [setPools, announce]
  );
}
