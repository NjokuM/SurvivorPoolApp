// AvatarViewer (Michael, 2026-12-18): hold a profile picture to see it big,
// the way Instagram does - the photo grows into a large circle over a dark
// backdrop; a tap anywhere closes it. (Closing on release isn't reliable: on
// iOS the full-screen layer can cancel the touch and shut it straight away.)
//
// <HoldToViewAvatar name uri size style>  an Avatar that opens the viewer
// when held. Without a photo it's a plain Avatar.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Modal, Pressable, Text, useWindowDimensions } from 'react-native';
import Avatar from './Avatar';
import useReduceMotion from '../hooks/useReduceMotion';
import { makeStyles, fontScale } from '../theme';

function AvatarViewer({ visible, uri, name, onClose }) {
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const size = Math.min(width - 64, 320);

  useEffect(() => {
    if (!visible) return;
    progress.setValue(reduceMotion ? 1 : 0);
    if (!reduceMotion) {
      Animated.timing(progress, { toValue: 1, duration: 180, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    }
  }, [visible, reduceMotion, progress]);

  const scale = progress.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1] });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close photo">
        <Animated.Image
          source={{ uri }}
          accessibilityIgnoresInvertColors
          style={[styles.photo, { width: size, height: size, borderRadius: size / 2, opacity: progress, transform: [{ scale }] }]}
        />
        {name ? (
          <Text maxFontSizeMultiplier={fontScale.body} numberOfLines={1} style={styles.name}>
            {name}
          </Text>
        ) : null}
      </Pressable>
    </Modal>
  );
}

export function HoldToViewAvatar({ name, uri, size, style }) {
  const [open, setOpen] = useState(false);
  if (!uri) return <Avatar name={name} uri={uri} size={size} style={style} />;
  return (
    <>
      <Pressable
        onLongPress={() => setOpen(true)}
        delayLongPress={250}
        accessibilityRole="imagebutton"
        accessibilityLabel={`${name}'s profile photo`}
        accessibilityHint="Touch and hold to see it bigger"
        accessibilityActions={[{ name: 'activate', label: 'See photo' }]}
        onAccessibilityAction={() => setOpen(true)}
        style={style}
      >
        <Avatar name={name} uri={uri} size={size} />
      </Pressable>
      <AvatarViewer visible={open} uri={uri} name={name} onClose={() => setOpen(false)} />
    </>
  );
}

export default AvatarViewer;

const useStyles = makeStyles(({ colors, space, type }) => ({
  backdrop: { flex: 1, backgroundColor: colors.overlayStrong, alignItems: 'center', justifyContent: 'center' },
  photo: { backgroundColor: colors.surfaceRaised },
  name: { ...type.headline, color: colors.onBrand, marginTop: space.lg },
}));
