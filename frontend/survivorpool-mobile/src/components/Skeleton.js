// Skeletons (design-system.md 7.17). Replace full-screen spinners on first
// load. Opacity pulse 1 -> 0.55 -> 1 over 1600 ms, every shape in sync
// (one shared animation), still when reduce motion is on.
//
// Primitives:
//   Skeleton.Bar     { width, height = 12, radius = 'sm', tone }
//   Skeleton.Circle  { size, tone }
//   Skeleton.Row     { leadingSize = 24, titleWidth, subtitleWidth,
//                      trailingWidth, trailingHeight, divider } (64 tall)
//   Skeleton.Group   wrapper: accessible "Loading", busy; shapes hidden
// tone: 'default' (`skeleton`) | 'onBrand' (on the brand hero)
//
// Composites (PoolCardSkeleton, TableSkeleton, PickListSkeleton,
// SummarySkeleton, ProfileSkeleton) are in LoadingSkeletons.js.
import { useEffect } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import useReduceMotion from '../hooks/useReduceMotion';
import { useTheme, makeStyles } from '../theme';
import { motion, opacity } from '../theme/tokens';

// One pulse for the whole app, started while any skeleton is mounted.
const pulse = new Animated.Value(1);
let users = 0;
let loop = null;

function startPulse() {
  users += 1;
  if (loop) return;
  const half = { duration: motion.skeletonHalf, easing: Easing.inOut(Easing.quad), useNativeDriver: true };
  loop = Animated.loop(
    Animated.sequence([
      Animated.timing(pulse, { toValue: opacity.skeletonLow, ...half }),
      Animated.timing(pulse, { toValue: 1, ...half }),
    ])
  );
  loop.start();
}

function stopPulse() {
  users = Math.max(0, users - 1);
  if (users === 0 && loop) {
    loop.stop();
    loop = null;
    pulse.setValue(1);
  }
}

function usePulseOpacity() {
  const reduceMotion = useReduceMotion();
  useEffect(() => {
    if (reduceMotion) return undefined;
    startPulse();
    return stopPulse;
  }, [reduceMotion]);
  return reduceMotion ? 1 : pulse;
}

function Shape({ style, tone }) {
  const { colors } = useTheme();
  const anim = usePulseOpacity();
  return (
    <Animated.View
      style={[{ backgroundColor: tone === 'onBrand' ? colors.skeletonOnBrand : colors.skeleton, opacity: anim }, style]}
    />
  );
}

function Bar({ width, height = 12, radius: r = 'sm', tone, style }) {
  const { radius } = useTheme();
  return <Shape tone={tone} style={[{ width, height, borderRadius: radius[r] ?? r }, style]} />;
}

function Circle({ size, tone, style }) {
  const { radius } = useTheme();
  return <Shape tone={tone} style={[{ width: size, height: size, borderRadius: radius.full }, style]} />;
}

function Group({ children, style, label = 'Loading' }) {
  return (
    <View
      accessible
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={style}
    >
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {children}
      </View>
    </View>
  );
}

// Matches ListRow: 28pt slot, 12pt vertical padding, 64 tall.
function Row({
  leadingSize = 24,
  titleWidth = 96,
  titleHeight = 16,
  subtitleWidth = 64,
  trailingWidth,
  trailingHeight = 16,
  trailingRadius,
  divider = true,
  style,
}) {
  const styles = useStyles();
  const { layout, space } = useTheme();
  return (
    <View style={[styles.row, style]}>
      {leadingSize ? (
        <View style={styles.slot}>
          <Circle size={leadingSize} />
        </View>
      ) : null}
      <View style={styles.rowText}>
        <Bar width={titleWidth} height={titleHeight} />
        {subtitleWidth ? <Bar width={subtitleWidth} height={12} /> : null}
      </View>
      {trailingWidth ? <Bar width={trailingWidth} height={trailingHeight} radius={trailingRadius} /> : null}
      {divider && (
        <View
          style={[
            styles.divider,
            { left: space.lg + (leadingSize ? Math.max(leadingSize, layout.leadingSlot) + space.md : 0) },
          ]}
        />
      )}
    </View>
  );
}

export const Skeleton = { Bar, Circle, Row, Group };
export default Skeleton;

const useStyles = makeStyles(({ colors, space, layout }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: layout.rowMinHeightWithSubtitle,
    paddingHorizontal: space.lg,
    paddingVertical: layout.rowPaddingVertical,
  },
  slot: { minWidth: layout.leadingSlot, alignItems: 'center' },
  rowText: { flex: 1, gap: space.sm },
  divider: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
}));
