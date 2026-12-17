// TintIcon: a green glyph on a pale green rounded tile, the look of the
// original Profile menu (Michael, 2026-12-17: "I'd prefer the green icons we
// had going on"). Used as a ListRow `leading` node, and anywhere a plain grey
// icon looked flat (Join/Create, pool rules, empty states).
//
// Props:
//   ionicon   an Ionicons outline name (the original Profile glyphs)
//   name      or a semantic Icon name (Phosphor), drawn in the same colours
//   tone      'brand' (default) | 'danger' | 'lives' | 'double': the
//             concept colours stay theirs (red hearts, blue bolts)
//   weight    Icon weight for `name` (default 'regular')
//   size      tile size in pt (default 32); the glyph is 0.6 of it
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import Icon from './Icon';
import { useTheme, makeStyles } from '../theme';

// tone -> [glyph token, tile token]
const TONES = {
  brand: ['brandText', 'brandSubtle'],
  danger: ['dangerText', 'dangerSubtle'],
  lives: ['lives', 'livesSubtle'],
  double: ['double', 'doubleSubtle'],
};

export default function TintIcon({ ionicon, name, tone = 'brand', size = 32, weight = 'regular', style }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const glyph = Math.round(size * 0.6);
  const [fgToken, bgToken] = TONES[tone] ?? TONES.brand;
  const fg = colors[fgToken];
  const bg = colors[bgToken];
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, { width: size, height: size, borderRadius: Math.round(size * 0.28), backgroundColor: bg }, style]}
    >
      {ionicon ? <Ionicons name={ionicon} size={glyph} color={fg} /> : <Icon name={name} size={glyph} weight={weight} color={fgToken} />}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  tile: { alignItems: 'center', justifyContent: 'center' },
}));
