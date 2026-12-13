// Sticky bottom bar for a screen's one primary action (design-system.md
// 3.4 bottomBarHeight, create-pool.md 4): surfaceRaised with
// elevation.raised (dark: plus a 1pt border on the top edge), padding
// space.md top, gutter sides, space.md + safe area bottom.
//
// <BottomBar safeArea>{<Button ... />}</BottomBar>
// safeArea: add the bottom inset (default true). Pass false when the bar
// sits above the bottom tab bar or the keyboard.
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme, makeStyles } from '../theme';

export default function BottomBar({ children, safeArea = true, style }) {
  const { space } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.bar, { paddingBottom: space.md + (safeArea ? insets.bottom : 0) }, style]}>
      <View style={styles.inner}>{children}</View>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, layout, elevation, isDark }) => ({
  bar: {
    backgroundColor: colors.surfaceRaised,
    paddingTop: space.md,
    paddingHorizontal: layout.gutter,
    ...elevation.raised,
    ...(isDark ? { borderTopWidth: 1, borderTopColor: colors.border } : null),
  },
  inner: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center', gap: space.sm },
}));
