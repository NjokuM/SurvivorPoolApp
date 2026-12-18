// The invite waiting to be shown (Michael, 2026-12-18). An invite can arrive
// before anyone is signed in - a QR scan that installs the app, then sign-up -
// so it's kept here (and in storage, in case the app is closed mid-sign-up)
// until the signed-in app shows "Join <pool>?".
//
// startInviteListeners({ signedIn })  once at launch: opened links, and on
//                          a fresh install the Play install referrer
//                          (Android) or a copied invite link (iOS). Skipped
//                          when signedIn, so people updating the app never
//                          see a paste prompt
// onPendingInvite(fn)     fn(code) whenever an invite is waiting; returns
//                          an unsubscribe
// takePendingInvite()     the waiting code, cleared
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Linking, Platform } from 'react-native';
import { inviteCodeFrom } from './invites';

const KEY = 'pendingInvite';
const FIRST_LAUNCH_KEY = 'inviteFirstLaunchChecked';

let pending = null;
const listeners = new Set();

export const setPendingInvite = async (code) => {
  if (!code) return;
  pending = code;
  try {
    await AsyncStorage.setItem(KEY, code);
  } catch {
    // Kept in memory; only lost if the app is closed before sign-in.
  }
  listeners.forEach((fn) => fn(code));
};

export const takePendingInvite = async () => {
  let code = pending;
  if (!code) {
    try {
      code = await AsyncStorage.getItem(KEY);
    } catch {
      code = null;
    }
  }
  pending = null;
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
  return code;
};

export const onPendingInvite = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

// Android: the code rides through the Play Store install as the referrer.
// iOS: nothing survives the App Store, so the landing page copied the invite
// link; reading it shows iOS's "Allow paste" prompt, so it's only read when
// the clipboard holds a link, and only on the first launch.
const firstLaunchInvite = async (signedIn) => {
  try {
    if (await AsyncStorage.getItem(FIRST_LAUNCH_KEY)) return null;
    await AsyncStorage.setItem(FIRST_LAUNCH_KEY, '1');
  } catch {
    return null;
  }
  if (signedIn) return null; // an update, not a fresh install
  try {
    if (Platform.OS === 'android') {
      const Application = require('expo-application');
      return inviteCodeFrom(await Application.getInstallReferrerAsync());
    }
    if (Platform.OS === 'ios') {
      const Clipboard = require('expo-clipboard');
      if (!(await Clipboard.hasUrlAsync())) return null;
      return inviteCodeFrom(await Clipboard.getUrlAsync());
    }
  } catch {
    // No referrer, paste declined, or an old build without the module.
  }
  return null;
};

let started = false;

export const startInviteListeners = ({ signedIn = false } = {}) => {
  if (started) return () => {};
  started = true;
  const handle = (url) => setPendingInvite(inviteCodeFrom(url));
  Linking.getInitialURL().then(handle).catch(() => {});
  const sub = Linking.addEventListener('url', ({ url }) => handle(url));
  firstLaunchInvite(signedIn).then((code) => setPendingInvite(code));
  return () => {
    sub.remove();
    started = false;
  };
};
