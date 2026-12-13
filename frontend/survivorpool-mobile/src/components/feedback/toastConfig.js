// Toast layouts for react-native-toast-message (specs/toast-and-confirm-sheet.md
// section 2.2). One ToastView for every type; variants differ by icon only.
import { useEffect } from 'react';
import { AccessibilityInfo, Pressable, Text, View, useWindowDimensions } from 'react-native';
import Icon from '../Icon';
import Button from '../Button';
import { useTheme, makeStyles, fontScale } from '../../theme';

const VARIANT_ICON = {
  success: { name: 'success', color: 'toastSuccess' },
  error: { name: 'error', color: 'toastError' },
  info: { name: 'info', color: 'toastInfo' },
};

export function ToastView({ variant, text1, text2, props, hide }) {
  const { colors, isDark, layout, space, elevation } = useTheme();
  const styles = useStyles();
  const { width } = useWindowDimensions();
  const { actionLabel, onAction } = props || {};
  const icon = VARIANT_ICON[variant] || VARIANT_ICON.info;

  useEffect(() => {
    if (text1) AccessibilityInfo.announceForAccessibility(text2 ? `${text1}. ${text2}` : text1);
  }, [text1, text2]);

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[
        styles.container,
        elevation.raised,
        {
          width: Math.min(width - space.lg * 2, layout.toastMaxWidth),
          paddingRight: actionLabel ? space.md : space.lg,
          borderWidth: isDark ? 1 : 0,
          borderColor: colors.toastBorder,
        },
      ]}
    >
      <Pressable style={styles.body} onPress={() => hide?.()} accessibilityRole="text">
        <Icon name={icon.name} size="sm" weight="fill" color={icon.color} />
        <View style={styles.texts}>
          <Text style={styles.title} numberOfLines={2} maxFontSizeMultiplier={fontScale.body}>
            {text1}
          </Text>
          {text2 ? (
            <Text style={styles.detail} numberOfLines={3} maxFontSizeMultiplier={fontScale.body}>
              {text2}
            </Text>
          ) : null}
        </View>
      </Pressable>
      {actionLabel ? (
        <Button
          variant="text"
          size="medium"
          label={actionLabel}
          pressedOverlayColor={colors.toastPressed}
          labelStyle={styles.action}
          style={styles.actionButton}
          onPress={() => {
            hide?.();
            onAction?.();
          }}
        />
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, radius, type, layout }) => ({
  container: {
    alignSelf: 'center',
    minHeight: layout.toastMinHeight,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.toastBg,
    borderRadius: radius.lg,
    paddingVertical: space.md,
    paddingLeft: space.lg,
  },
  body: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  texts: { flex: 1 },
  title: { ...type.subheadStrong, color: colors.toastText },
  detail: { ...type.footnote, color: colors.toastTextSecondary, marginTop: space.xxs },
  action: { ...type.subheadStrong, color: colors.toastAction },
  actionButton: { minWidth: layout.hitTarget, paddingHorizontal: space.sm, marginLeft: space.sm },
}));

export const toastConfig = {
  success: (params) => <ToastView variant="success" {...params} />,
  error: (params) => <ToastView variant="error" {...params} />,
  info: (params) => <ToastView variant="info" {...params} />,
};

export default toastConfig;
