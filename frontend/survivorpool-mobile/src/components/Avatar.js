// Avatar (design-system.md 7.14). A circle with a photo or the username's
// first letter. One fill for everyone (brandSubtle / brandText).
//
// Props:
//   name        username (the initial comes from it, as typed, upper-cased)
//   uri         optional photo
//   size        'xs' 24 | 'sm' 32 (default, rows) | 'md' 40 | 'lg' 64 | number
//   loading     a skeleton circle
//   onSubtle    on a brandSubtle background (the "You" row): fill with
//               `surface` so the circle stays visible
//   decorative  default true (a visible name sits next to it). false makes
//               it an image labelled with the username.
import { Image, Text, View } from 'react-native';
import { Skeleton } from './Skeleton';
import { useTheme, makeStyles, weight } from '../theme';

export default function Avatar({
  name,
  uri,
  size = 'sm',
  loading = false,
  decorative = true,
  onSubtle = false,
  style,
  testID,
}) {
  const { colors, layout } = useTheme();
  const styles = useStyles();
  const px = typeof size === 'number' ? size : layout.avatar[size] ?? layout.avatar.sm;

  if (loading) return <Skeleton.Circle size={px} style={style} />;

  const a11y = decorative
    ? { accessible: false, importantForAccessibility: 'no-hide-descendants' }
    : { accessible: true, accessibilityRole: 'image', accessibilityLabel: name };
  const initial = (name ?? '').trim().charAt(0).toUpperCase();
  // Initial at 0.45 of the diameter (7.14). Not scaled with Dynamic Type:
  // it has to fit the circle.
  const fontSize = Math.round(px * layout.avatarInitialRatio);

  return (
    <View
      {...a11y}
      testID={testID}
      style={[styles.circle, { width: px, height: px, backgroundColor: onSubtle ? colors.surface : colors.brandSubtle }, style]}
    >
      {uri ? (
        <Image source={{ uri }} style={{ width: px, height: px }} accessible={false} />
      ) : (
        <Text
          allowFontScaling={false}
          style={[styles.initial, { fontSize, lineHeight: px, color: colors.brandText }]}
        >
          {initial}
        </Text>
      )}
    </View>
  );
}

const useStyles = makeStyles(({ radius }) => ({
  circle: { borderRadius: radius.full, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  initial: { fontWeight: weight.semibold, letterSpacing: 0, textAlign: 'center', includeFontPadding: false },
}));
