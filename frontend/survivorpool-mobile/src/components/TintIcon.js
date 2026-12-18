// TintIcon: a coloured glyph for list rows and cards - green by default, or
// a concept's own colour (red hearts, blue bolts).
//
// Michael, 2026-12-17: "I'd prefer the green icons we had going on".
// Michael, 2026-12-18: no tinted tile behind them any more - it felt
// AI-made. The box keeps the tile's size so rows keep their alignment; the
// glyph is 80% of it (Michael, 2026-12-18: full size looked heavy in lists).
//
// Props:
//   name      a semantic Icon name (Phosphor - one icon family app-wide,
//             design review 2026-12-18)
//   tone      'brand' (default) | 'danger' | 'lives' | 'double'
//   weight    Icon weight for `name` (default 'regular')
//   size      box size in pt (default 32)
import { View } from 'react-native';
import Icon from './Icon';
import { makeStyles } from '../theme';

// tone -> glyph colour token
const TONES = {
  brand: 'brandText',
  danger: 'dangerText',
  lives: 'lives',
  double: 'double',
};

export default function TintIcon({ name, tone = 'brand', size = 32, weight = 'regular', style }) {
  const styles = useStyles();
  const token = TONES[tone] ?? TONES.brand;
  const glyph = Math.round(size * 0.8);
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[styles.box, { width: size, height: size }, style]}
    >
      <Icon name={name} size={glyph} weight={weight} color={token} />
    </View>
  );
}

const useStyles = makeStyles(() => ({
  box: { alignItems: 'center', justifyContent: 'center' },
}));
