// "Update available" / "Update required" (Michael, 2026-12-22).
// Asks the server which version is in the store (GET /app-version) on
// launch and whenever the app comes back to the foreground:
//   - below the minimum: a full-screen "Update required" over the app;
//   - below the latest: a sheet, once per new version ("Not now" is
//     remembered until the next version).
// Also starts EAS Update's background download (src/utils/appUpdates.js).
import { useEffect, useRef, useState } from 'react';
import { AppState, Linking, Modal, Platform, View } from 'react-native';
import * as Application from 'expo-application';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getAppVersion } from '../api/apiService';
import { platformKey, startOtaUpdates, storeUpdateState } from '../utils/appUpdates';
import EmptyState from './EmptyState';
import { useConfirmSheet } from './feedback/ConfirmSheetProvider';
import { makeStyles } from '../theme';

// expo-updates is only in builds made after it was added (1.3.0 on); older
// dev clients don't have its native module.
let Updates = null;
try {
  Updates = require('expo-updates');
} catch (e) {
  Updates = null;
}

const DISMISSED_KEY = 'appUpdate.dismissedVersion';
const STORE_NAME = Platform.OS === 'android' ? 'Google Play' : 'the App Store';

export default function AppUpdatePrompt() {
  const styles = useStyles();
  const confirm = useConfirmSheet();
  const [required, setRequired] = useState(null); // store_url when blocked
  const asked = useRef(false);

  useEffect(() => startOtaUpdates(Updates), []);

  useEffect(() => {
    const check = async () => {
      const info = (await getAppVersion())?.[platformKey()];
      const state = storeUpdateState(Application.nativeApplicationVersion, info);
      if (state === 'required') {
        setRequired(info.store_url);
        return;
      }
      setRequired(null);
      if (state !== 'available' || asked.current) return;
      let dismissed = null;
      try {
        dismissed = await AsyncStorage.getItem(DISMISSED_KEY);
      } catch (e) {
        // Storage unavailable: ask anyway.
      }
      if (dismissed === info.latest) return;
      asked.current = true;
      AsyncStorage.setItem(DISMISSED_KEY, info.latest).catch(() => {});
      confirm({
        variant: 'primary',
        title: 'Update available',
        body: `Version ${info.latest} of Survivor Pool is in ${STORE_NAME}.`,
        confirmLabel: 'Update',
        cancelLabel: 'Not now',
        onConfirm: async () => {
          await Linking.openURL(info.store_url);
        },
      });
    };
    check();
    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') check();
    });
    return () => sub.remove();
  }, [confirm]);

  if (!required) return null;
  // A full-screen modal so it covers the whole app, tab bar included.
  return (
    <Modal visible animationType="none" presentationStyle="fullScreen" onRequestClose={() => {}}>
    <View style={styles.cover}>
      <EmptyState
        variant="screen"
        icon="appUpdate"
        title="Update Survivor Pool"
        body={`This version is no longer supported. Get the latest from ${STORE_NAME} to keep playing.`}
        action={{ label: 'Update', onPress: () => Linking.openURL(required) }}
      />
    </View>
    </Modal>
  );
}

const useStyles = makeStyles(({ colors }) => ({
  cover: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center' },
}));
