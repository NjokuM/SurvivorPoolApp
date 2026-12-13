// TextField (design-system.md 7.4): label above, 48pt sunken field with a
// 2pt border (transparent / brandText focused / dangerText error), optional
// trailing element, helper or error below.
import { forwardRef, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import InlineError from './feedback/InlineError';
import { useTheme, makeStyles, fontScale } from '../theme';

const TextField = forwardRef(function TextField(
  { label, error, helper, trailing, editable = true, variant, style, inputStyle, onFocus, onBlur, ...inputProps },
  ref
) {
  const { colors } = useTheme();
  const styles = useStyles();
  const [focused, setFocused] = useState(false);

  const borderColor = error ? colors.dangerText : focused ? colors.brandText : 'transparent';
  const isCode = variant === 'code';

  return (
    <View style={style}>
      {label ? (
        <Text style={[styles.label, !editable && styles.disabled]} maxFontSizeMultiplier={fontScale.body}>
          {label}
        </Text>
      ) : null}
      <View style={[styles.field, { borderColor }]}>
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
          style={[styles.input, isCode && styles.code, !editable && styles.disabled, inputStyle]}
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

const useStyles = makeStyles(({ colors, space, radius, type, layout }) => ({
  label: { ...type.footnoteStrong, color: colors.textSecondary, marginBottom: space.xs },
  field: {
    minHeight: layout.fieldHeight,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSunken,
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
  code: { ...type.code, textAlign: 'center' },
  disabled: { color: colors.textDisabled },
  below: { marginTop: space.xs },
  helper: { ...type.footnote, color: colors.textSecondary },
}));
