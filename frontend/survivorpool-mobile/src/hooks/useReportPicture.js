// Report a pool picture or another player's photo (Michael, 2027-01-01;
// App Store guideline 1.2). Confirms in the app's sheet, then sends it.
//
// const report = useReportPicture();
// report({ kind: 'pool_image', poolId })
// report({ kind: 'avatar', userId, name })
import { useCallback } from 'react';
import apiService from '../api/apiService';
import { useConfirmSheet } from '../components/feedback/ConfirmSheetProvider';
import { toast } from '../components/feedback/toast';

export default function useReportPicture() {
  const confirm = useConfirmSheet();
  return useCallback(
    ({ kind, poolId, userId, name }) => {
      const pool = kind === 'pool_image';
      confirm({
        variant: 'primary',
        title: pool ? 'Report this picture?' : `Report ${name}’s photo?`,
        body: pool
          ? 'We’ll look at it and take it down if it’s offensive. The admin won’t know who reported it.'
          : 'We’ll look at it and take it down if it’s offensive. They won’t know who reported it.',
        confirmLabel: 'Report',
        errorTitle: 'Couldn’t send the report.',
        onConfirm: () => apiService.reportPicture({ kind, poolId, userId }),
        onDone: () => toast.success('Report sent', { detail: 'Thanks for letting us know.' }),
      });
    },
    [confirm]
  );
}
