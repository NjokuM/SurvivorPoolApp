// Taking or choosing a profile photo (Michael, 2026-12-17). The photo is
// cropped square by the system picker, then shrunk to a 400 x 400 JPEG so
// the upload is small (tens of KB) and the server stores no full-size
// photos.
//
// The native modules are required lazily: an app build made before they
// were added (e.g. an old dev client) throws 'unavailable' instead of
// crashing on start.

export const PHOTO_SIZE = 400;

export class PhotoError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code; // 'permission' | 'unavailable'
  }
}

const load = () => {
  try {
    return { picker: require('expo-image-picker'), manipulator: require('expo-image-manipulator') };
  } catch (e) {
    throw new PhotoError('unavailable', 'Photos need the latest version of the app.');
  }
};

// source: 'camera' | 'library'. Resolves to a base64 JPEG, or null when the
// user cancels. `front` picks the selfie camera (profile photos); pool
// pictures use the back one.
export async function pickProfilePhoto(source, { front = true } = {}) {
  const { picker, manipulator } = load();
  const options = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 };

  let result;
  if (source === 'camera') {
    const permission = await picker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      throw new PhotoError('permission', 'Allow camera access for Survivor Pool in Settings.');
    }
    result = await picker.launchCameraAsync({ ...options, cameraType: front ? picker.CameraType?.front : picker.CameraType?.back });
  } else {
    result = await picker.launchImageLibraryAsync(options);
  }
  if (!result || result.canceled || !result.assets?.length) return null;

  const resized = await manipulator.manipulateAsync(
    result.assets[0].uri,
    [{ resize: { width: PHOTO_SIZE, height: PHOTO_SIZE } }],
    { compress: 0.7, format: manipulator.SaveFormat.JPEG, base64: true }
  );
  return resized.base64 ?? null;
}
