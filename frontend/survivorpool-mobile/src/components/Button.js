// Button (design-system.md 7.2).
// variant: 'primary' | 'secondary' | 'destructive' | 'text'
// size: 'large' | 'medium' | 'small'; tone="danger" only with variant="text".
import { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import Icon from './Icon';
import { useTheme, makeStyles, fontScale } from '../theme';

export default function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'large',
  tone,
  icon,
  disabled = false,
  loading = false,
  accessibilityLabel,
  accessibilityHint,
  style,
  labelStyle,
  pressedOverlayColor,
  // Overrides the default small-size hit slop, for text buttons laid out
  // inline at their text height (e.g. "Forgot password?" in a label row).
  hitSlop,
  testID,
}) {
  const { colors, layout } = useTheme();
  const styles = useStyles();
  // Keep the width while the spinner replaces the label.
  const [measuredWidth, setMeasuredWidth] = useState(null);

  const inactive = disabled || loading;
  const isText = variant === 'text';

  const fill = disabled
    ? isText ? 'transparent' : colors.disabledFill
    : { primary: colors.accent, secondary: colors.brandSubtle, destructive: colors.danger, text: 'transparent' }[variant];

  const labelColor = disabled
    ? colors.textDisabled
    : {
        primary: colors.onAccent,
        secondary: colors.brandText,
        destructive: colors.onDanger,
        text: tone === 'danger' ? colors.dangerText : colors.brandText,
      }[variant];

  const overlay =
    pressedOverlayColor ?? (variant === 'destructive' ? colors.dangerPressedOverlay : colors.pressed);

  const height = layout.buttonHeight[size];
  const sizeStyle = styles[size];
  const smallHitSlop = size === 'small' ? (layout.hitTarget - height) / 2 : undefined;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      hitSlop={hitSlop ?? smallHitSlop}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      onLayout={(e) => {
        if (!loading) setMeasuredWidth(e.nativeEvent.layout.width);
      }}
      testID={testID}
      style={({ pressed }) => [
        styles.base,
        sizeStyle,
        { minHeight: height, backgroundColor: pressed && variant === 'primary' && !inactive ? colors.accentPressed : fill },
        size === 'large' && !isText && styles.fullWidth,
        loading && measuredWidth ? { width: measuredWidth } : null,
        style,
      ]}
    >
      {({ pressed }) => (
        <>
          {pressed && !inactive && variant !== 'primary' && (
            <View pointerEvents="none" style={[styles.overlay, { backgroundColor: overlay }]} />
          )}
          {loading ? (
            <ActivityIndicator color={labelColor} />
          ) : (
            <View style={styles.content}>
              {icon && <Icon name={icon} size="sm" color={labelColor} />}
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={fontScale.body}
                style={[styles[`${size}Label`], styles.labelShrink, { color: labelColor }, labelStyle]}
              >
                {label}
              </Text>
            </View>
          )}
        </>
      )}
    </Pressable>
  );
}

const useStyles = makeStyles(({ space, radius, type }) => ({
  base: {
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fullWidth: { alignSelf: 'stretch' },
  large: { paddingHorizontal: space.xl },
  medium: { paddingHorizontal: space.lg },
  small: { paddingHorizontal: space.md },
  // maxWidth + a shrinking label: a long label truncates its tail (the team
  // name in "Change pick to ...") instead of overflowing the button.
  content: { flexDirection: 'row', alignItems: 'center', gap: space.sm, maxWidth: '100%' },
  labelShrink: { flexShrink: 1 },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  largeLabel: type.headline,
  mediumLabel: type.subheadStrong,
  smallLabel: type.footnoteStrong,
}));
