// Take, choose or remove a square photo: the shared flow behind profile
// photos (useProfilePhoto) and pool pictures (usePoolPicture).
//
// const { busy, choose, sheet } = usePhotoChooser({
//   hasPhoto,     offer Remove
//   removeLabel,  'Remove photo'
//   front,        selfie camera (profile photos) or the back one
//   align,        'center' when the anchor is a centred button
//   upload,       async (base64) => void
//   remove,       async () => void
//   messages: { saved, removed, saveFailed, removeFailed },
// });
//   choose()   opens the options in a floating ContextMenu under the element
//              holding `anchorRef` (Michael, 2027-01-01: no system action
//              sheets - they read as alerts). Render `sheet` somewhere.
//   anchorRef  attach to the row or button the menu should float under
//   busy       true while uploading or removing
import { useRef, useState } from 'react';
import ContextMenu from '../components/ContextMenu';
import { toast } from '../components/feedback/toast';
import { PhotoError, pickProfilePhoto } from '../utils/profilePhoto';

export default function usePhotoChooser({ hasPhoto, removeLabel, front = true, align = 'left', upload, remove, messages }) {
  const [busy, setBusy] = useState(false);
  const [anchor, setAnchor] = useState(null);
  const anchorRef = useRef(null);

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

  const options = [
    { label: 'Take photo', icon: 'camera', onPress: () => save('camera') },
    { label: 'Choose photo', icon: 'photo', onPress: () => save('library') },
    ...(hasPhoto ? [{ label: removeLabel, icon: 'removePhoto', onPress: runRemove, destructive: true }] : []),
  ];

  const choose = () => {
    if (busy) return;
    const node = anchorRef.current;
    if (!node?.measureInWindow) return;
    node.measureInWindow((x, y, width, height) => setAnchor({ x, y, width, height }));
  };

  const sheet = (
    <ContextMenu visible={Boolean(anchor)} anchor={anchor} actions={options} align={align} onClose={() => setAnchor(null)} />
  );

  return { busy, choose, sheet, anchorRef };
}
