// PoolMark: what stands for a pool in lists and headers. The pool's picture
// when its admin has set one (Michael, 2027-01-01), else the format icon as
// before: the heart for survivor pools, the table for points pools.
//
// The picture is a rounded square, so a pool never reads as a person (people
// are circles, see Avatar).
//
// Props:
//   survivor   true for a survivor pool (picks the fallback icon)
//   uri        the picture's full URL (apiService.poolImageUri), optional
//   size       the icon's size in points; the picture takes the same box
import { Image, View } from 'react-native';
import Icon from './Icon';
import { useTheme, radius } from '../theme';

export default function PoolMark({ survivor, uri, size = 36, style }) {
  const { colors } = useTheme();
  if (!uri) {
    return <Icon name={survivor ? 'survivor' : 'points'} size={size} color={survivor ? 'lives' : 'brandText'} style={style} />;
  }
  const corner = size > 40 ? radius.lg : radius.md;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[{ width: size, height: size, borderRadius: corner, overflow: 'hidden', backgroundColor: colors.brandSubtle }, style]}
    >
      <Image source={{ uri }} style={{ width: size, height: size }} accessible={false} />
    </View>
  );
}
