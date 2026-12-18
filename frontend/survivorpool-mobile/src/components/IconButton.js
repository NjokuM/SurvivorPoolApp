// IconButton (design-system.md 7.3).
// A 44 x 44 hit area around one icon. Pressed: a 36pt `pressed` circle
// behind the glyph.
//
// Props:
//   icon        semantic Icon name (required)
//   label       accessibilityLabel (required: "Back", "Previous gameweek")
//   onPress
//   size        'md' 24 (headers, default) | 'sm' 20 (inline)
//   placement   'header' (textPrimary, default) | 'inline' (textSecondary)
//   color       token name, overrides placement
//   weight      Icon weight, default 'regular'
//   variant     'plain' (default) | 'outlined': round 36 with a 1pt
//               borderStrong ring, for steppers (create-pool.md 7)
//   disabled    icon textDisabled (outlined: ring `border`), not pressable
import { Pressable, View } from 'react-native';
import Icon from './Icon';
import { useTheme, makeStyles } from '../theme';

export default function IconButton({
  icon,
  label,
  onPress,
  size = 'md',
  placement = 'header',
  color,
  weight = 'regular',
  variant = 'plain',
  disabled = false,
  accessibilityHint,
  selected,
  style,
  testID,
}) {
  const { colors } = useTheme();
  const styles = useStyles();

  if (__DEV__ && !label) {
    console.error(`IconButton "${icon}" needs a label (accessibilityLabel).`);
  }

  const iconColor = disabled
    ? 'textDisabled'
    : color ?? (placement === 'inline' ? 'textSecondary' : 'textPrimary');
  const outlined = variant === 'outlined';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled, selected }}
      testID={testID}
      style={[styles.hit, style]}
    >
      {({ pressed }) => (
        <View
          style={[
            styles.circle,
            outlined && styles.outlined,
            outlined && { borderColor: disabled ? colors.border : colors.borderStrong },
            pressed && !disabled && { backgroundColor: colors.pressed },
          ]}
        >
          <Icon name={icon} size={size} weight={weight} color={iconColor} />
        </View>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles(({ layout, radius }) => ({
  hit: {
    width: layout.hitTarget,
    height: layout.hitTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    width: layout.iconButtonPressed,
    height: layout.iconButtonPressed,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlined: { borderWidth: 1 },
}));
