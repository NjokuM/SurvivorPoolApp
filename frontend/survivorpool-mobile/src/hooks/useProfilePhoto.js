// Take, choose or remove the profile photo (Michael, 2026-12-17). Used by
// Edit profile, under the picture, so nothing sits on top of it.
//
// const { busy, choose, sheet } = useProfilePhoto(user, setUser);
// See usePhotoChooser for the flow.
import apiService from '../api/apiService';
import usePhotoChooser from './usePhotoChooser';

export default function useProfilePhoto(user, onUser) {
  return usePhotoChooser({
    hasPhoto: Boolean(user?.avatar_url),
    removeLabel: 'Remove photo',
    front: true,
    align: 'center', // under the centred Add / Change photo button
    upload: async (base64) => onUser(await apiService.uploadAvatar(base64)),
    remove: async () => onUser(await apiService.removeAvatar()),
    messages: {
      saved: 'Profile photo updated',
      removed: 'Profile photo removed',
      saveFailed: 'Couldn’t save your photo',
      removeFailed: 'Couldn’t remove your photo',
    },
  });
}
