// Take, choose or remove the pool's picture (Michael, 2027-01-01). Admin
// only: used by the Pool picture row on the Info tab.
//
// const { busy, choose, sheet } = usePoolPicture(pool, (imageUrl) => ...);
// onImageUrl gets the new signed URL, or null after removing.
// See usePhotoChooser for the flow.
import apiService from '../api/apiService';
import usePhotoChooser from './usePhotoChooser';

export default function usePoolPicture(pool, onImageUrl) {
  return usePhotoChooser({
    title: 'Pool picture',
    hasPhoto: Boolean(pool?.image_url),
    removeLabel: 'Remove picture',
    front: false,
    upload: async (base64) => onImageUrl((await apiService.uploadPoolImage(pool.id, base64)).image_url ?? null),
    remove: async () => onImageUrl((await apiService.removePoolImage(pool.id)).image_url ?? null),
    messages: {
      saved: 'Pool picture updated',
      removed: 'Pool picture removed',
      saveFailed: 'Couldn’t save the picture',
      removeFailed: 'Couldn’t remove the picture',
    },
  });
}
