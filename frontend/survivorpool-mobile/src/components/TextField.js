// TextField (design-system.md 7.4): label above, 48pt sunken field (raised
// with a grey outline in dark mode) with a 2pt border (transparent, or
// borderStrong in dark / brandText focused / dangerText error), optional
// trailing element, helper or error below.
import { forwardRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import InlineError from './feedback/InlineError';
import { useTheme, makeStyles, fontScale } from '../theme';

const TextField = forwardRef(function TextField(
  { label, labelAccessory, error, helper, leading, trailing, editable = true, variant, style, inputStyle, onFocus, onBlur, ...inputProps },
  ref
) {
  // labelAccessory: a node at the right of the label row, e.g. the
  // "Forgot password?" text button on Sign in (sign-in.md 2).
  const { colors, isDark } = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);

  // Dark mode: a grey outline at rest, so a field is findable before it's
  // tapped (Michael, 2026-12-17: fields were hard to see in dark mode).
  const idle = isDark ? colors.borderStrong : 'transparent';
  const borderColor = error ? colors.dangerText : focused ? colors.brandText : idle;
  const isCode = variant === 'code';

  return (
    <View style={style}>
      {label && labelAccessory ? (
        <View style={styles.labelRow}>
          <Text style={[styles.label, styles.labelInRow, !editable && styles.disabled]} maxFontSizeMultiplier={fontScale.body}>
            {label}
          </Text>
          {labelAccessory}
        </View>
      ) : label ? (
        <Text style={[styles.label, !editable && styles.disabled]} maxFontSizeMultiplier={fontScale.body}>
          {label}
        </Text>
      ) : null}
      <View style={[styles.field, { borderColor }]}>
        {leading ? <View style={styles.leading}>{leading}</View> : null}
        <TextInput
          ref={ref}
          editable={editable}
          placeholderTextColor={colors.textTertiary}
          accessibilityLabel={error ? `${label}, ${error}` : label}
          accessibilityHint={helper}
          maxFontSizeMultiplier={isCode ? fontScale.display : fontScale.body}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...(isCode ? { autoCapitalize: 'characters', autoCorrect: false, maxLength: 6 } : null)}
          {...inputProps}
          style={[styles.input, leading && styles.inputAfterLeading, isCode && styles.code, !editable && styles.disabled, inputStyle]}
        />
        {trailing}
      </View>
      {error ? (
        <InlineError message={error} style={styles.below} />
      ) : helper ? (
        <Text style={[styles.helper, styles.below]} maxFontSizeMultiplier={fontScale.body}>
          {helper}
        </Text>
      ) : null}
    </View>
  );
});

export default TextField;

const useStyles = makeStyles(({ colors, space, radius, type, layout, isDark }) => ({
  label: { ...type.footnoteStrong, color: colors.textSecondary, marginBottom: space.xs },
  labelRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.sm, marginBottom: space.xs },
  labelInRow: { flexShrink: 1, marginBottom: 0 },
  field: {
    minHeight: layout.fieldHeight,
    flexDirection: 'row',
    alignItems: 'center',
    // Dark mode: lifted off the background instead of sunk below it.
    backgroundColor: isDark ? colors.surfaceRaised : colors.surfaceSunken,
    borderRadius: radius.md,
    borderWidth: 2,
  },
  input: {
    ...type.body,
    flex: 1,
    color: colors.textPrimary,
    paddingHorizontal: space.md,
    paddingVertical: space.md,
  },
  // A leading icon (e.g. search) sits at the field's inner padding.
  leading: { paddingLeft: space.md },
  inputAfterLeading: { paddingLeft: space.sm },
  code: { ...type.code, textAlign: 'center' },
  disabled: { color: colors.textDisabled },
  below: { marginTop: space.xs },
  helper: { ...type.footnote, color: colors.textSecondary },
}));
