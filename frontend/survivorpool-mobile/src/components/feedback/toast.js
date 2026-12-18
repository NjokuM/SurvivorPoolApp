// Toast helpers (specs/toast-and-confirm-sheet.md 2.3). Screens use these,
// never Toast.show directly. Copy rules: voice.md section 5.
import Toast from 'react-native-toast-message';
import { describeError } from '../../api/errors';

const show = (type, title, { detail, actionLabel, onAction, duration } = {}) =>
  Toast.show({
    type,
    text1: title,
    text2: detail,
    visibilityTime: duration ?? (type === 'error' || onAction ? 5000 : 3000),
    props: { actionLabel, onAction },
  });

export const toast = {
  success: (title, opts) => show('success', title, opts),
  info: (title, opts) => show('info', title, opts),
  // error: pass the caught error; detail comes from describeError unless given
  error: (title, { error, detail, ...opts } = {}) =>
    show('error', title, { detail: detail ?? (error ? describeError(error).message : undefined), ...opts }),
  // undo: a success toast with an Undo action
  undo: (title, onUndo, opts) => show('success', title, { actionLabel: 'Undo', onAction: onUndo, ...opts }),
  hide: () => Toast.hide(),
};

export default toast;
