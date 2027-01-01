// PoolMark (design-system.md 7.21): what stands for a pool in lists and
// headers. The pool's picture when its admin has set one (Michael,
// 2027-01-01), else the format icon as before: the heart for survivor
// pools, the table for points pools.
//
// The picture is a rounded square, so a pool never reads as a person (people
// are circles, see Avatar), with a hairline edge so a white logo or a dark
// photo keeps its shape on the card.
//
// Props:
//   survivor   true for a survivor pool (picks the fallback icon)
//   uri        the picture's full URL (apiService.poolImageUri), optional
//   size       the box in points; the picture fills it
//   glyphSize  the fallback icon's size inside the box (default: the box),
//              e.g. 26 in a 32 box to match TintIcon glyphs in ListRows
import { Image, StyleSheet, View } from 'react-native';
import Icon from './Icon';
import { useTheme, radius } from '../theme';
import { poolMarkCorner } from '../utils/poolMark';

export default function PoolMark({ survivor, uri, size = 36, glyphSize, style }) {
  const { colors } = useTheme();
  if (!uri) {
    const glyph = (
      <Icon name={survivor ? 'survivor' : 'points'} size={glyphSize ?? size} color={survivor ? 'lives' : 'brandText'} />
    );
    if (!glyphSize || glyphSize === size) return style ? <View style={style}>{glyph}</View> : glyph;
    return <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>{glyph}</View>;
  }
  const corner = poolMarkCorner(size, radius);
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[{ width: size, height: size, borderRadius: corner, overflow: 'hidden', backgroundColor: colors.brandSubtle }, style]}
    >
      <Image source={{ uri }} style={{ width: size, height: size }} accessible={false} />
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { borderRadius: corner, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border }]}
      />
    </View>
  );
}
