// Keeping everyone on the latest app (Michael, 2026-12-22).
//
// 1. EAS Update: code-only changes are published with `npm run update:prod`
//    and reach phones without the App Store. The app downloads an update in
//    the background (on launch, and whenever it comes back to the
//    foreground) and switches to it the next time it's opened.
// 2. Store releases (native changes): GET /app-version says which version
//    is in the store and the oldest one still supported. Older apps show
//    "Update available" once per version, or a full-screen "Update
//    required" below the minimum.
import { AppState, Platform } from 'react-native';

export { compareVersions, storeUpdateState } from './appVersions';

export const platformKey = () => (Platform.OS === 'android' ? 'android' : 'ios');

// EAS Update: fetch new code in the background and apply it the next time
// the app comes back to the foreground (a quick reload before anyone has
// started tapping), or on the next launch. Does nothing in development or
// where updates are off. Returns an unsubscribe function.
export const startOtaUpdates = (Updates) => {
  if (!Updates?.isEnabled || __DEV__) return () => {};
  let ready = false;
  let checking = false;
  const check = async () => {
    if (checking || ready) return;
    checking = true;
    try {
      const { isAvailable } = await Updates.checkForUpdateAsync();
      if (isAvailable) {
        const { isNew } = await Updates.fetchUpdateAsync();
        if (isNew) ready = true;
      }
    } catch (e) {
      // Offline or the update server is down: try again next time.
    } finally {
      checking = false;
    }
  };
  let last = AppState.currentState;
  const sub = AppState.addEventListener('change', (next) => {
    const cameBack = last !== 'active' && next === 'active';
    last = next;
    if (!cameBack) return;
    if (ready) {
      Updates.reloadAsync().catch(() => {});
    } else {
      check();
    }
  });
  check();
  return () => sub.remove();
};
