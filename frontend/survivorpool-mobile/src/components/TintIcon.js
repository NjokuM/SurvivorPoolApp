// TintIcon: a green glyph on a pale green rounded tile, the look of the
// original Profile menu (Michael, 2026-12-17: "I'd prefer the green icons we
// had going on"). Used as a ListRow `leading` node, and anywhere a plain grey
// icon looked flat (Join/Create, pool rules, empty states).
//
// Props:
//   ionicon   an Ionicons outline name (the original Profile glyphs)
//   name      or a semantic Icon name (Phosphor), drawn in the same colours
//   tone      'brand' (default) | 'danger'
//   size      tile size in pt (default 32); the glyph is 0.6 of it
import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import Icon from './Icon';
import { useTheme, makeStyles } from '../theme';

export default function TintIcon({ ionicon, name, tone = 'brand', size = 32, style }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const glyph = Math.round(size * 0.6);
  const fg = tone === 'danger' ? colors.dangerText : colors.brandText;
  const bg = tone === 'danger' ? colors.dangerSubtle : colors.brandSubtle;
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.tile, { width: size, height: size, borderRadius: Math.round(size * 0.28), backgroundColor: bg }, style]}
    >
      {ionicon ? <Ionicons name={ionicon} size={glyph} color={fg} /> : <Icon name={name} size={glyph} color={tone === 'danger' ? 'dangerText' : 'brandText'} />}
    </View>
  );
}

const useStyles = makeStyles(() => ({
  tile: { alignItems: 'center', justifyContent: 'center' },
}));
