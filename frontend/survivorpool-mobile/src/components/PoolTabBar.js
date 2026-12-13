// PoolTabBar (design-system.md 7.8, pool-summary.md 2.2). Four equal tabs
// under the pool header, icon above label. No horizontal scroll (L2).
//
// Props:
//   activeKey   'summary' | 'pick' | 'table' | 'info'
//   onChange    (key) => void. Switching is instant.
//   attention   { [key]: 'waiting' | 'warning' }: an 8pt dot at the top
//               right of that tab's icon, e.g. { pick: 'warning' } when a
//               pick is needed under 24 hours before the first kick-off.
//   tabs        override the tab list ([{ key, label, icon }]); defaults to
//               POOL_TABS
import { Pressable, StyleSheet, Text, View } from 'react-native';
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

export default function PoolTabBar({ activeKey, onChange, attention = {}, tabs = POOL_TABS, style, testID }) {
  const { colors } = useTheme();
  const styles = useStyles();

  return (
    <View accessibilityRole="tablist" testID={testID} style={[styles.bar, style]}>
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
                {active && <View style={styles.indicator} />}
              </>
            )}
          </Pressable>
        );
      })}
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
