// Error row: icon + footnote in dangerText (design-system.md 7.4, toast spec
// section 4). Used under fields, above form buttons and inside ConfirmSheet.
// Announced to VoiceOver / TalkBack when it appears.
import { useEffect } from 'react';
import { AccessibilityInfo, Text, View } from 'react-native';
import Icon from '../Icon';
import { makeStyles, fontScale } from '../../theme';

export default function InlineError({ message, style, announce = true }) {
  const styles = useStyles();

  useEffect(() => {
    if (message && announce) AccessibilityInfo.announceForAccessibility(message);
  }, [message, announce]);

  if (!message) return null;
  return (
    <View style={[styles.row, style]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon name="error" size="xs" weight="fill" color="dangerText" style={styles.icon} />
      <Text style={styles.text} maxFontSizeMultiplier={fontScale.body}>
        {message}
      </Text>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, type }) => ({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.xs },
  icon: { marginTop: space.xxs / 2 },
  text: { ...type.footnote, color: colors.dangerText, flex: 1 },
}));
