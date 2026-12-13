// The app's single toast host, below the status bar / Dynamic Island.
import Toast from 'react-native-toast-message';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toastConfig } from './toastConfig';
import { space } from '../../theme';

export default function AppToast() {
  const insets = useSafeAreaInsets();
  return <Toast config={toastConfig} position="top" topOffset={insets.top + space.sm} />;
}
