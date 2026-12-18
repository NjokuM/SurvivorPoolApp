// SegmentedControl (design-system.md 7.7). Two or three peer views of the
// same content (Players / Teams). Not for navigation between jobs.
//
// Props:
//   segments   [{ key, label }] or ['Players', 'Teams'] (label = key)
//   value      selected key
//   onChange   (key) => void
//   disabled
//
// Labels are capped at the compact text scale (1.3) so the 36pt track holds
// at large accessibility sizes; the track grows rather than clips beyond.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View } from 'react-native';
import useReduceMotion from '../hooks/useReduceMotion';
import { useTheme, makeStyles, fontScale } from '../theme';

export default function SegmentedControl({ segments = [], value, onChange, disabled = false, style, testID }) {
  const { colors, isDark, layout, motion } = useTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  const items = segments.map((s) => (typeof s === 'string' ? { key: s, label: s } : s));
  const index = Math.max(0, items.findIndex((s) => s.key === value));

  const [trackWidth, setTrackWidth] = useState(0);
  const segmentWidth = trackWidth ? (trackWidth - 2 * layout.segmentedPadding) / Math.max(items.length, 1) : 0;
  const x = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const to = index * segmentWidth;
    if (reduceMotion || !segmentWidth) {
      x.setValue(to);
      return;
    }
    Animated.timing(x, {
      toValue: to,
      duration: motion.fast,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [index, segmentWidth, reduceMotion, motion.fast, x]);

  return (
    <View
      accessibilityRole="tablist"
      testID={testID}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      style={[styles.track, style]}
    >
      {segmentWidth > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.thumb,
            {
              width: segmentWidth,
              backgroundColor: isDark ? colors.surfaceRaised : colors.surface,
              transform: [{ translateX: x }],
            },
          ]}
        />
      )}
      {items.map((item) => {
        const selected = item.key === value;
        return (
          <Pressable
            key={item.key}
            onPress={() => !selected && onChange?.(item.key)}
            disabled={disabled}
            accessibilityRole="tab"
            accessibilityLabel={item.label}
            accessibilityState={{ selected, disabled }}
            style={styles.segment}
          >
            {({ pressed }) => (
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={fontScale.compact}
                style={[
                  selected ? styles.labelSelected : styles.label,
                  {
                    color: disabled
                      ? colors.textDisabled
                      : selected || pressed
                        ? colors.textPrimary
                        : colors.textSecondary,
                  },
                ]}
              >
                {item.label}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

const useStyles = makeStyles(({ colors, layout, radius, type, elevation }) => ({
  track: {
    flexDirection: 'row',
    minHeight: layout.segmentedHeight,
    padding: layout.segmentedPadding,
    borderRadius: radius.md,
    backgroundColor: colors.surfaceSunken,
  },
  thumb: {
    position: 'absolute',
    top: layout.segmentedPadding,
    bottom: layout.segmentedPadding,
    left: layout.segmentedPadding,
    borderRadius: radius.inner,
    ...elevation.flat,
  },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: type.subhead,
  labelSelected: type.subheadStrong,
}));
