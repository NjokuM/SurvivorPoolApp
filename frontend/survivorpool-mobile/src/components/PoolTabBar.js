// PoolTabBar (design-system.md 7.8, pool-summary.md 2.2). Four equal tabs
// under the pool header, icon above label. No horizontal scroll (L2).
//
// Props:
//   activeKey   'summary' | 'pick' | 'table' | 'info'
//   onChange    (key) => void.
//   attention   { [key]: 'waiting' | 'warning' }: an 8pt dot at the top
//               right of that tab's icon, e.g. { pick: 'warning' } when a
//               pick is needed under 24 hours before the first kick-off.
//   tabs        override the tab list ([{ key, label, icon }]); defaults to
//               POOL_TABS
//   position    optional Animated value: the pager's position in tabs
//               (0 = first tab, 1.5 = halfway between the second and
//               third). The underline then slides with a swipe instead of
//               jumping (Michael, 2026-12-20).
import { useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Icon from './Icon';
import { useTheme, makeStyles, fontScale } from '../theme';

export const POOL_TABS = [
  { key: 'summary', label: 'Summary', icon: 'tabSummary' },
  { key: 'pick', label: 'Pick', icon: 'tabPick' },
  { key: 'table', label: 'Table', icon: 'tabTable' },
  { key: 'info', label: 'Info', icon: 'tabInfo' },
];

// Spoken suffix when a tab shows the dot.
const ATTENTION_LABEL = { pick: 'pick needed' };

export default function PoolTabBar({ activeKey, onChange, attention = {}, tabs = POOL_TABS, position, style, testID }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [barWidth, setBarWidth] = useState(0);
  const tabWidth = barWidth / tabs.length;

  return (
    <View
      accessibilityRole="tablist"
      testID={testID}
      style={[styles.bar, style]}
      onLayout={position ? (e) => setBarWidth(e.nativeEvent.layout.width) : undefined}
    >
      {tabs.map((tab) => {
        const active = tab.key === activeKey;
        const dot = attention[tab.key];
        const label = dot ? `${tab.label}, ${ATTENTION_LABEL[tab.key] ?? 'needs attention'}` : tab.label;
        return (
          <Pressable
            key={tab.key}
            onPress={() => !active && onChange?.(tab.key)}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected: active }}
            style={styles.tab}
          >
            {({ pressed }) => (
              <>
                {pressed && <View pointerEvents="none" style={styles.pressed} />}
                <View style={styles.iconBox}>
                  <Icon
                    name={tab.icon}
                    size="md"
                    weight={active ? 'fill' : 'regular'}
                    color={active ? 'brandText' : 'textSecondary'}
                  />
                  {dot ? (
                    <View
                      style={[styles.dot, { backgroundColor: dot === 'warning' ? colors.warning : colors.waiting }]}
                    />
                  ) : null}
                </View>
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={fontScale.compact}
                  style={[active ? styles.labelActive : styles.label, { color: active ? colors.brandText : colors.textSecondary }]}
                >
                  {tab.label}
                </Text>
                {active && !position && <View style={styles.indicator} />}
              </>
            )}
          </Pressable>
        );
      })}
      {position && barWidth ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicator,
            {
              right: undefined,
              width: tabWidth,
              transform: [
                {
                  translateX: position.interpolate({
                    inputRange: [0, Math.max(1, tabs.length - 1)],
                    outputRange: [0, tabWidth * Math.max(1, tabs.length - 1)],
                    extrapolate: 'clamp',
                  }),
                },
              ],
            },
          ]}
        />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, layout, iconSize, radius, type }) => {
  // Dot centre at +10, -10 from the icon centre (pool-summary.md 2.2).
  const dotOffset = layout.dotOffset;
  const half = iconSize.md / 2;
  return {
    bar: {
      flexDirection: 'row',
      minHeight: layout.tabBarHeight,
      backgroundColor: colors.surface,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxs, paddingVertical: space.xs },
    pressed: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.pressed },
    iconBox: { width: iconSize.md, height: iconSize.md },
    dot: {
      position: 'absolute',
      width: layout.dot,
      height: layout.dot,
      borderRadius: radius.full,
      left: half + dotOffset - layout.dot / 2,
      top: half - dotOffset - layout.dot / 2,
    },
    label: type.caption,
    labelActive: type.captionStrong,
    indicator: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 0,
      height: layout.tabIndicator,
      backgroundColor: colors.brandText,
    },
  };
});
