// One ConfirmSheet for the whole app, opened with useConfirmSheet():
//
//   const confirm = useConfirmSheet();
//   confirm({
//     title, body, confirmLabel,
//     requireText, requireTextLabel,   // optional type-to-confirm
//     errorTitle,                      // inline error prefix, e.g. "Couldn't leave the pool."
//     permanent,                       // adds the "Can't be undone" hint
//     variant,                         // 'destructive' (default) | 'primary' | 'info'
//     cancelLabel,                     // default "Cancel"
//     onConfirm: async () => {},       // throw to show the inline error
//     onDone: () => {},                // runs after the sheet has closed
//   });
//
// Cancel, a scrim tap or Android back close it without calling anything.
import { createContext, useCallback, useContext, useRef, useState } from 'react';
import ConfirmSheet from './ConfirmSheet';

const ConfirmSheetContext = createContext(() => {
  if (__DEV__) console.error('useConfirmSheet: no ConfirmSheetProvider mounted');
});

export function ConfirmSheetProvider({ children }) {
  const [request, setRequest] = useState(null);
  const counter = useRef(0);

  const confirm = useCallback((options) => {
    counter.current += 1;
    setRequest({ ...options, key: counter.current });
  }, []);

  const handleClosed = useCallback(
    (result) => {
      const done = request?.onDone;
      setRequest(null);
      if (result === 'confirmed' && done) {
        // Let the Modal unmount first so the toast isn't hidden behind it.
        setTimeout(done, 0);
      }
    },
    [request]
  );

  return (
    <ConfirmSheetContext.Provider value={confirm}>
      {children}
      {request ? <ConfirmSheet key={request.key} request={request} onClosed={handleClosed} /> : null}
    </ConfirmSheetContext.Provider>
  );
}

export const useConfirmSheet = () => useContext(ConfirmSheetContext);

export default ConfirmSheetProvider;
