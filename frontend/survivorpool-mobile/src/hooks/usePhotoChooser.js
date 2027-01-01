// Take, choose or remove a square photo: the shared flow behind profile
// photos (useProfilePhoto) and pool pictures (usePoolPicture).
//
// const { busy, choose, sheet } = usePhotoChooser({
//   title,        'Profile photo' - the options sheet's title
//   hasPhoto,     offer Remove
//   removeLabel,  'Remove photo'
//   front,        selfie camera (profile photos) or the back one
//   upload,       async (base64) => void
//   remove,       async () => void
//   messages: { saved, removed, saveFailed, removeFailed },
// });
//   choose()  opens the options: the system action sheet on iOS, an
//             in-app OptionsSheet on Android (render `sheet` somewhere)
//   busy      true while uploading or removing
import { useState } from 'react';
import { ActionSheetIOS, Platform } from 'react-native';
import OptionsSheet from '../components/OptionsSheet';
import { toast } from '../components/feedback/toast';
import { PhotoError, pickProfilePhoto } from '../utils/profilePhoto';

export default function usePhotoChooser({ title, hasPhoto, removeLabel, front = true, upload, remove, messages }) {
  const [busy, setBusy] = useState(false);
  const [androidOptions, setAndroidOptions] = useState(null);

  const save = async (source) => {
    let base64;
    try {
      base64 = await pickProfilePhoto(source, { front });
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
      await upload(base64);
      toast.success(messages.saved);
    } catch (error) {
      toast.error(messages.saveFailed, { error });
    } finally {
      setBusy(false);
    }
  };

  const runRemove = async () => {
    setBusy(true);
    try {
      await remove();
      toast.success(messages.removed);
    } catch (error) {
      toast.error(messages.removeFailed, { error });
    } finally {
      setBusy(false);
    }
  };

  const choose = () => {
    if (busy) return;
    const options = [
      { label: 'Take photo', run: () => save('camera') },
      { label: 'Choose photo', run: () => save('library') },
      ...(hasPhoto ? [{ label: removeLabel, run: runRemove, destructive: true }] : []),
    ];
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [...options.map((o) => o.label), 'Cancel'],
          cancelButtonIndex: options.length,
          destructiveButtonIndex: hasPhoto ? options.length - 1 : undefined,
          title,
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
      title={title}
      options={(androidOptions ?? []).map((o) => ({ label: o.label, onPress: o.run, destructive: o.destructive }))}
    />
  );

  return { busy, choose, sheet };
}
