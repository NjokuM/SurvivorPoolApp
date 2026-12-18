// Take, choose or remove the profile photo (Michael, 2026-12-17). Used by
// Edit profile, under the picture, so nothing sits on top of it.
//
// const { busy, choose, sheet } = useProfilePhoto(user, setUser);
//   choose()  opens the options: the system action sheet on iOS, an
//             in-app OptionsSheet on Android (render `sheet` somewhere)
//   busy      true while uploading or removing
import { useState } from 'react';
import { ActionSheetIOS, Platform } from 'react-native';
import apiService from '../api/apiService';
import OptionsSheet from '../components/OptionsSheet';
import { toast } from '../components/feedback/toast';
import { PhotoError, pickProfilePhoto } from '../utils/profilePhoto';

export default function useProfilePhoto(user, onUser) {
  const [busy, setBusy] = useState(false);
  const [androidOptions, setAndroidOptions] = useState(null);

  const save = async (source) => {
    let base64;
    try {
      base64 = await pickProfilePhoto(source);
    } catch (error) {
      // Our own messages (no permission, no camera) are written for people;
      // anything else is a raw library error, so it isn't shown (design
      // review 2026-12-18).
      toast.error('Couldn’t open your photos', error instanceof PhotoError ? { detail: error.message } : {});
      return;
    }
    if (!base64) return; // cancelled
    setBusy(true);
    try {
      onUser(await apiService.uploadAvatar(base64));
      toast.success('Profile photo updated');
    } catch (error) {
      toast.error('Couldn’t save your photo', { error });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      onUser(await apiService.removeAvatar());
      toast.success('Profile photo removed');
    } catch (error) {
      toast.error('Couldn’t remove your photo', { error });
    } finally {
      setBusy(false);
    }
  };

  const choose = () => {
    if (busy) return;
    const hasPhoto = Boolean(user?.avatar_url);
    const options = [
      { label: 'Take photo', run: () => save('camera') },
      { label: 'Choose photo', run: () => save('library') },
      ...(hasPhoto ? [{ label: 'Remove photo', run: remove, destructive: true }] : []),
    ];
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [...options.map((o) => o.label), 'Cancel'],
          cancelButtonIndex: options.length,
          destructiveButtonIndex: hasPhoto ? options.length - 1 : undefined,
          title: 'Profile photo',
        },
        (index) => options[index]?.run()
      );
    } else {
      setAndroidOptions(options);
    }
  };

  const sheet = (
    <OptionsSheet
      visible={Boolean(androidOptions)}
      onClose={() => setAndroidOptions(null)}
      title="Profile photo"
      options={(androidOptions ?? []).map((o) => ({ label: o.label, onPress: o.run, destructive: o.destructive }))}
    />
  );

  return { busy, choose, sheet };
}
