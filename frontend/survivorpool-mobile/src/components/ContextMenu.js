// ContextMenu: what holding something opens (Michael, 2027-01-01: "a chat
// being pinned in Snapchat or Instagram, that kind of floating list" - not a
// system action sheet, which reads as an alert). The held item lifts and
// stays sharp, the rest of the screen dims, and a short list of named
// actions floats right under it (or above it when there's no room).
//
// Props:
//   visible
//   anchor    { x, y, width, height } of the held item, from measureInWindow
//   preview   the held item drawn again (non-interactive), laid over its place
//   actions   [{ label, icon, onPress, destructive }]
//   onClose
import { useEffect, useRef } from 'react';
import { Animated, Easing, Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from './Icon';
import useReduceMotion from '../hooks/useReduceMotion';
import { makeStyles, fontScale, space } from '../theme';
import { menuPosition } from '../utils/contextMenu';

const ROW_HEIGHT = 48;
const MENU_WIDTH = 240;

export default function ContextMenu({ visible, anchor, preview, actions = [], onClose }) {
  const styles = useStyles();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    progress.setValue(0);
    const anim = reduceMotion
      ? Animated.timing(progress, { toValue: 1, duration: 150, useNativeDriver: true })
      : Animated.spring(progress, { toValue: 1, speed: 22, bounciness: 6, useNativeDriver: true });
    anim.start();
  }, [visible, reduceMotion, progress]);

  const close = (then) => {
    Animated.timing(progress, { toValue: 0, duration: 120, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
      onClose();
      then?.();
    });
  };

  if (!visible || !anchor) return null;

  const menuWidth = Math.min(MENU_WIDTH, window.width - 2 * space.lg);
  const menuHeight = actions.length * ROW_HEIGHT;
  const { top, left, above } = menuPosition({
    anchor, menuHeight, menuWidth, window, insets, gutter: space.lg, gap: space.sm,
  });

  const lift = reduceMotion ? 1 : progress.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] });
  const menuScale = reduceMotion ? 1 : progress.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] });
  const menuShift = reduceMotion ? 0 : progress.interpolate({ inputRange: [0, 1], outputRange: [above ? 8 : -8, 0] });

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={() => close()}>
      <Pressable
        style={styles.fill}
        onPress={() => close()}
        accessible={false}
        onAccessibilityEscape={() => close()}
      >
        <Animated.View style={[styles.fill, styles.dim, { opacity: progress }]} />
      </Pressable>

      {/* The held item, lifted over the dimmed screen. */}
      <Animated.View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
        style={[styles.preview, { top: anchor.y, left: anchor.x, width: anchor.width, transform: [{ scale: lift }] }]}
      >
        {preview}
      </Animated.View>

      <Animated.View
        accessibilityViewIsModal
        style={[
          styles.menu,
          { top, left, width: menuWidth, opacity: progress, transform: [{ translateY: menuShift }, { scale: menuScale }] },
        ]}
      >
        {actions.map((action, i) => (
          <Pressable
            key={action.label}
            onPress={() => close(action.onPress)}
            accessibilityRole="menuitem"
            accessibilityLabel={action.label}
            style={({ pressed }) => [styles.row, i > 0 && styles.divider, pressed && styles.rowPressed]}
          >
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={fontScale.body}
              style={[styles.label, action.destructive && styles.destructive]}
            >
              {action.label}
            </Text>
            {action.icon ? (
              <Icon name={action.icon} size="sm" color={action.destructive ? 'danger' : 'textPrimary'} />
            ) : null}
          </Pressable>
        ))}
      </Animated.View>
    </Modal>
  );
}

const useStyles = makeStyles(({ colors, space, radius, type, elevation }) => ({
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  dim: { backgroundColor: colors.overlay },
  preview: { position: 'absolute' },
  menu: {
    position: 'absolute',
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...elevation.raised,
  },
  row: {
    height: ROW_HEIGHT,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  divider: { borderTopWidth: 1, borderTopColor: colors.border },
  rowPressed: { backgroundColor: colors.pressed },
  label: { ...type.body, color: colors.textPrimary, flexShrink: 1, marginRight: space.md },
  destructive: { color: colors.danger },
}));
