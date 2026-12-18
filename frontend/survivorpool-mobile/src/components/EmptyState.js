// EmptyState (design-system.md 7.16). Empty, error and offline.
// Never show the empty variant for a failed request: use error / offline.
//
// <EmptyState
//   variant    'screen' (centred, at about 40% of the height) |
//              'inline' (left-aligned, icon 32, inside a list or section) |
//              'error'  (WarningCircle, "Try again") |
//              'offline' (WifiSlash, "Try again")
//   inline     error / offline drawn in the inline layout
//   icon       semantic Icon name (duotone); duotoneColor token for the
//              second tone (default: the icon's concept colour, else brand)
//   title, body
//   action     { label, onPress, loading, variant: 'primary' | 'secondary' |
//                'text' } (screen: primary medium; inline: text small)
//   secondaryAction { label, onPress }  a text button under the action
//   onRetry, retrying   error / offline shortcut: a "Try again" action that
//                       shows its loading state while retrying
// />
//
// Older props still work, so screens not yet rebuilt keep rendering:
//   type ('noPools', 'noLeaderboard', 'noPicks', 'noHistory', 'noResults',
//   'error', 'offline'), subtitle (= body), actionLabel + onAction
//   (= action), compact (= inline), and Ionicons icon names.
import { Text, View } from 'react-native';
import Button from './Button';
import Icon, { ICON_NAMES } from './Icon';
import { makeStyles, fontScale } from '../theme';

// Copy per voice.md 7, 6.3 and C19.
const PRESETS = {
  noPools: {
    icon: 'tabPools',
    title: 'No pools yet',
    body: 'Join a friend’s pool with an invite code, or create your own.',
  },
  noLeaderboard: {
    icon: 'table',
    title: 'The table starts after the first gameweek', // TableTab passes the pool's own gameweek
    body: 'Everyone is level until the first results come in.',
  },
  noPicks: {
    icon: 'tabPick',
    title: 'No picks yet',
    body: 'Your picks appear here after each gameweek starts.',
  },
  noHistory: {
    icon: 'tabPick',
    title: 'No picks yet',
    body: 'Your picks appear here after each gameweek starts.',
  },
  noResults: {
    icon: 'search',
    title: 'No matches',
    body: 'Check the spelling, or clear the search.',
  },
  error: {
    icon: 'errorState',
    title: 'Couldn’t load this',
    body: 'Something went wrong on our side. Try again in a minute.',
  },
  offline: {
    icon: 'offline',
    duotoneColor: 'textSecondary',
    title: 'You’re offline',
    body: 'Check your connection and try again.',
  },
};

// Ionicons names passed by screens that haven't moved to the new API yet.
const LEGACY_ICONS = {
  'archive-outline': 'archive',
  'football-outline': 'tabPools',
  'trophy-outline': 'table',
  'time-outline': 'pending',
  'search-outline': 'search',
  'alert-circle-outline': 'errorState',
  'cloud-offline-outline': 'offline',
};

const RETRY_LABEL = 'Try again';

export default function EmptyState(props) {
  const {
    variant: variantProp,
    inline: inlineProp,
    type,
    icon: iconProp,
    duotoneColor: duotoneProp,
    title: titleProp,
    body: bodyProp,
    subtitle,
    action: actionProp,
    actionLabel,
    onAction,
    secondaryAction,
    onRetry,
    retrying = false,
    compact = false,
    style,
    testID,
  } = props;
  const styles = useStyles();

  // Resolve old and new props into one shape.
  const variant = variantProp ?? (type === 'error' || type === 'offline' ? type : compact ? 'inline' : 'screen');
  const presetKey = variant === 'error' || variant === 'offline' ? variant : type;
  const preset = PRESETS[presetKey] ?? (variantProp ? {} : PRESETS.noPools);
  const inline = variant === 'inline' || inlineProp || (compact && (variant === 'error' || variant === 'offline'));

  const mappedIcon = LEGACY_ICONS[iconProp] ?? iconProp;
  const icon = mappedIcon && ICON_NAMES.includes(mappedIcon) ? mappedIcon : preset.icon;
  const duotoneColor = duotoneProp ?? preset.duotoneColor;
  const title = titleProp ?? preset.title;
  const body = bodyProp ?? subtitle ?? preset.body;

  let action = actionProp;
  if (!action && actionLabel && onAction) action = { label: actionLabel, onPress: onAction };
  if (!action && onRetry) action = { label: RETRY_LABEL, onPress: onRetry, loading: retrying };

  const actionVariant = action?.variant ?? (inline ? 'text' : 'primary');

  return (
    <View testID={testID} style={[inline ? styles.inline : styles.screen, style]}>
      {!inline && <View style={styles.spacerTop} />}
      <View style={inline ? styles.inlineContent : styles.screenContent}>
        {icon ? (
          <Icon
            name={icon}
            size={inline ? 'lg' : 'xl'}
            weight="duotone"
            // Brand green for empty screens (Michael, 2026-12-17: more
            // colour); errors stay grey.
            color={variant === 'error' || variant === 'offline' ? 'textSecondary' : 'brandText'}
            duotoneColor={duotoneColor}
          />
        ) : null}
        {title ? (
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={fontScale.body}
            style={[styles.title, !inline && styles.centerText]}
          >
            {title}
          </Text>
        ) : null}
        {body ? (
          <Text
            numberOfLines={3}
            maxFontSizeMultiplier={fontScale.body}
            style={[styles.body, !inline && styles.centerText]}
          >
            {body}
          </Text>
        ) : null}
        {action || secondaryAction ? (
          <View style={[styles.actions, inline && styles.actionsInline]}>
            {action ? (
              <Button
                label={action.label}
                onPress={action.onPress}
                loading={action.loading}
                disabled={action.disabled}
                variant={actionVariant}
                size={inline && actionVariant === 'text' ? 'small' : 'medium'}
              />
            ) : null}
            {secondaryAction ? (
              <Button
                label={secondaryAction.label}
                onPress={secondaryAction.onPress}
                variant="text"
                size="medium"
              />
            ) : null}
          </View>
        ) : null}
      </View>
      {!inline && <View style={styles.spacerBottom} />}
    </View>
  );
}

// Screens written before the redesign import { EmptyState }.
export { EmptyState };

const useStyles = makeStyles(({ colors, space, layout, type }) => ({
  // Spacers 2 : 3 put the block at about 40% of the available height when
  // the parent gives it room; inside a ScrollView they collapse.
  screen: { flexGrow: 1, alignItems: 'center', paddingHorizontal: space.xxl, paddingVertical: space.xxxl },
  spacerTop: { flex: 2 },
  spacerBottom: { flex: 3 },
  screenContent: { alignItems: 'center', maxWidth: layout.maxContentWidth },
  inline: { padding: space.lg },
  inlineContent: { alignItems: 'flex-start' },
  title: { ...type.title3, color: colors.textPrimary, marginTop: space.lg },
  body: {
    ...type.subhead,
    color: colors.textSecondary,
    marginTop: space.sm,
    maxWidth: layout.emptyBodyMaxWidth,
  },
  centerText: { textAlign: 'center' },
  actions: { marginTop: space.xxl, alignItems: 'center', gap: space.sm },
  actionsInline: { marginTop: space.md, alignItems: 'flex-start' },
}));
