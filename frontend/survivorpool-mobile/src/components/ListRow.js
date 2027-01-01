// ListRow (design-system.md 7.5, plus Michael's prototype review: a fixed
// 28pt leading slot and 12pt top and bottom padding in every row).
//
// Leading (pick one, all centred in the 28pt slot):
//   icon         semantic Icon name, `sm` 20 neutral by default
//   iconSize     'sm' (default) | 'md' (chooser rows) | number
//   iconColor    token name; iconWeight (default 'regular')
//   squircle     'brand' | 'danger': 28pt settings squircle with a white
//                fill glyph (pass `icon` too)
//   leading      any node (Avatar, crest, ResultBadge). Wider nodes widen
//                the slot; the divider still starts at the title.
// Text:
//   title, subtitle (2 lines each by default; titleLines / subtitleLines)
//   you          "You" row: brandSubtle fill, bodyStrong title (no marker: the tint is enough, Michael 2026-12-16)
//   muted        title in textSecondary (e.g. a player who is out)
//   destructive  title in dangerText
// Trailing (any combination, in this order):
//   value        subhead textSecondary, tabular
//   trailing     node (Pill, TeamResultChip, ...)
//   selected     CheckIcon bold brandText; title becomes bodyStrong
//   strong       bodyStrong title without the check (e.g. a chosen row
//                that shows its own trailing mark)
//   chevron      CaretRight 16 textTertiary (only when the row navigates)
//   switchValue + onSwitchChange: a platform Switch; the row is role switch
// Behaviour:
//   onPress      makes the row pressable (role button). Pressing fades the
//                row to 70%, as the original Profile rows did (Michael,
//                2026-12-18: the instant grey block looked poor)
//   disabled     title and icon textDisabled, not pressable
//   accessibilityActions / onAccessibilityAction  for a button inside the
//                row (the row is one element to VoiceOver, so it can't reach it)
//   divider      hairline at the bottom, inset to the title (ListGroup
//                turns it off on the last row)
//   accessibilityLabel  defaults to title, subtitle, value, state
import { useState } from 'react';
import { StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import Icon from './Icon';
import { useTheme, makeStyles, fontScale, tabular } from '../theme';

export default function ListRow({
  title,
  subtitle,
  titleLines = 2,
  subtitleLines = 2,
  icon,
  iconSize = 'sm',
  iconColor,
  iconWeight = 'regular',
  squircle,
  leading,
  value,
  trailing,
  chevron = false,
  selected = false,
  strong = false,
  you = false,
  muted = false,
  destructive = false,
  disabled = false,
  switchValue,
  onSwitchChange,
  onPress,
  divider = true,
  accessibilityLabel,
  accessibilityHint,
  accessibilityActions,
  onAccessibilityAction,
  style,
  testID,
}) {
  const { colors, layout, space } = useTheme();
  const styles = useStyles();
  const hasLeading = Boolean(icon || leading);
  // Divider starts where the title starts; measured so wide leading nodes
  // (avatars) still line up.
  const [textX, setTextX] = useState(
    space.lg + (hasLeading ? layout.leadingSlot + space.md : 0)
  );

  const isSwitch = typeof onSwitchChange === 'function';
  const pressable = !disabled && (Boolean(onPress) || isSwitch);
  const handlePress = isSwitch ? () => onSwitchChange(!switchValue) : onPress;

  const titleColor = disabled
    ? colors.textDisabled
    : destructive
      ? colors.dangerText
      : muted
        ? colors.textSecondary
        : colors.textPrimary;
  const titleStrong = strong || selected || you;

  let leadingNode = null;
  if (squircle && icon) {
    leadingNode = (
      <View style={[styles.squircle, { backgroundColor: squircle === 'danger' ? colors.danger : colors.brand }]}>
        <Icon name={icon} size="sm" weight="fill" color="onBrand" />
      </View>
    );
  } else if (icon) {
    leadingNode = (
      <Icon name={icon} size={iconSize} weight={iconWeight} color={disabled ? 'textDisabled' : iconColor ?? 'textSecondary'} />
    );
  } else if (leading) {
    leadingNode = leading;
  }

  const stateWords = [];
  if (isSwitch) stateWords.push(switchValue ? 'on' : 'off');
  if (you) stateWords.push('you');
  const label =
    accessibilityLabel ??
    [title, subtitle, value, ...stateWords].filter((part) => part !== undefined && part !== null && part !== '').join(', ');

  const role = isSwitch ? 'switch' : onPress ? 'button' : undefined;

  return (
    <TouchableOpacity
      onPress={pressable ? handlePress : undefined}
      disabled={!pressable}
      // Switch rows don't dim, like the original toggles
      activeOpacity={isSwitch ? 1 : 0.7}
      accessible
      accessibilityRole={role}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityActions={accessibilityActions}
      onAccessibilityAction={onAccessibilityAction}
      accessibilityState={{
        disabled: disabled || undefined,
        selected: selected || undefined,
        checked: isSwitch ? Boolean(switchValue) : undefined,
      }}
      testID={testID}
      style={[
        styles.row,
        { minHeight: subtitle ? layout.rowMinHeightWithSubtitle : layout.rowMinHeight },
        you && { backgroundColor: colors.brandSubtle },
        style,
      ]}
    >
      <>
      {hasLeading && <View style={styles.slot}>{leadingNode}</View>}

      <View style={styles.text} onLayout={(e) => setTextX(e.nativeEvent.layout.x)}>
        <View style={styles.titleLine}>
          <Text
            numberOfLines={you ? 1 : titleLines}
            maxFontSizeMultiplier={fontScale.body}
            style={[titleStrong ? styles.titleStrong : styles.title, { color: titleColor }, you && styles.shrink]}
          >
            {title}
          </Text>
        </View>
        {subtitle ? (
          <Text numberOfLines={subtitleLines} maxFontSizeMultiplier={fontScale.body} style={styles.subtitle}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {value !== undefined && value !== null && value !== '' && (
        <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.body} style={styles.value}>
          {value}
        </Text>
      )}
      {trailing}
      {selected && <Icon name="selected" size="sm" weight="bold" color="brandText" />}
      {isSwitch && (
        <Switch
          value={Boolean(switchValue)}
          onValueChange={onSwitchChange}
          disabled={disabled}
          trackColor={{ true: colors.accent }}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      )}
      {chevron && <Icon name="forward" size="xs" color="textTertiary" />}

      {divider && <View pointerEvents="none" style={[styles.divider, { left: textX }]} />}
      </>
    </TouchableOpacity>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: layout.rowPaddingVertical,
  },
  slot: { minWidth: layout.leadingSlot, alignItems: 'center', justifyContent: 'center' },
  squircle: {
    width: layout.squircle,
    height: layout.squircle,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, minWidth: 0 },
  titleLine: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  title: type.body,
  titleStrong: type.bodyStrong,
  shrink: { flexShrink: 1 },
  centerSelf: { alignSelf: 'center' },
  subtitle: { ...type.subhead, color: colors.textSecondary },
  value: { ...type.subhead, ...tabular, color: colors.textSecondary },
  divider: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
}));
