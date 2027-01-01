// What holding a pool card on Home opens (Michael, 2027-01-01): named
// options, never an action on its own ("a lot of people are oblivious to
// things like that"), in a floating ContextMenu under the lifted card, like
// pinning a chat in Instagram or Snapchat. Only Pin / Unpin for now; more
// pool actions go in `actionsFor`.
//
// const options = usePoolOptions({ onTogglePin, renderPreview });
// options.open(pool, rect)   from PoolCard's onOptions
// options.renderMenu()       render it once on the screen (a function, so
//                            renderPreview runs at render time)
import { useState } from 'react';
import ContextMenu from '../components/ContextMenu';

export default function usePoolOptions({ onTogglePin, renderPreview }) {
  const [held, setHeld] = useState(null); // { pool, rect }

  const actionsFor = (pool) => [
    { label: pool.pinned_at ? 'Unpin from Home' : 'Pin to Home', icon: pool.pinned_at ? 'unpin' : 'pin', onPress: () => onTogglePin(pool) },
  ];

  const renderMenu = () => (
    <ContextMenu
      visible={Boolean(held)}
      anchor={held?.rect}
      preview={held ? renderPreview(held.pool) : null}
      actions={held ? actionsFor(held.pool) : []}
      onClose={() => setHeld(null)}
    />
  );

  return { open: (pool, rect) => setHeld({ pool, rect }), renderMenu };
}
