// LiveDot (design-system.md 7.18).
// 8pt dot in the live green (tokens `live`). A ring pulses outward
// (scale 1 -> 2.2, opacity 0.5 -> 0) every 1500 ms; still with reduce
// motion. Decorative: always follow it with the word "Live" (except inside
// ResultBadge, which carries the label).
//
// Props: tone 'default' | 'onBrand' (dark-theme accent on the brand hero),
// animated (default true), style.
import { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import useReduceMotion from '../hooks/useReduceMotion';
import { useTheme, makeStyles } from '../theme';
import { dark } from '../theme/tokens';

const RING_SCALE = 2.2;

export default function LiveDot({ tone = 'default', animated = true, style }) {
  const { colors, isDark, motion, opacity } = useTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const progress = useRef(new Animated.Value(0)).current;
  const pulsing = animated && !reduceMotion;

  useEffect(() => {
    if (!pulsing) {
      progress.setValue(0);
      return undefined;
    }
    const loop = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: motion.livePulse,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      })
    );
    loop.start();
    return () => loop.stop();
  }, [pulsing, progress, motion.livePulse]);

  // The hero is a dark surface in both themes, so it uses the dark accent.
  // A fixed live green, never the league's accent (Michael, 2026-12-16).
  const color = tone === 'onBrand' ? dark.live : colors.live;

  return (
    <View style={[styles.box, style]} accessible={false} importantForAccessibility="no-hide-descendants">
      {pulsing && (
        <Animated.View
          style={[
            styles.dot,
            styles.ring,
            {
              backgroundColor: color,
              opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [opacity.liveRing, 0] }),
              transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [1, RING_SCALE] }) }],
            },
          ]}
        />
      )}
      <View style={[styles.dot, { backgroundColor: color }]} />
    </View>
  );
}

const useStyles = makeStyles(({ layout, radius }) => ({
  box: { width: layout.dot, height: layout.dot, alignItems: 'center', justifyContent: 'center' },
  dot: { width: layout.dot, height: layout.dot, borderRadius: radius.full },
  ring: { position: 'absolute' },
}));
