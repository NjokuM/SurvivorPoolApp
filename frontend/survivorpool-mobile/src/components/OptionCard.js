// OptionCard (create-pool.md 6): one choice in a radio group of large
// cards. surface, radius.lg. Unselected: 1pt borderStrong, padding 16.
// Selected: 2pt brandText border and brandSubtle fill, padding 15, so
// nothing moves. A 48 duotone icon, then title / body / example and an
// optional note row; the radio sits in the top-right corner.
//
// <OptionCard
//   icon="points" iconColor="textSecondary" duotoneColor="brand"
//   title="Points" body="..." example="..."
//   note="..."            optional InfoIcon + footnote line
//   selected onPress
// />
// Wrap a set in a View with accessibilityRole="radiogroup".
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import Icon from './Icon';
import { useTheme, makeStyles, fontScale } from '../theme';

// Above this text scale the icon stacks above the text (create-pool.md 11).
const STACK_ABOVE_SCALE = 1.3;

export default function OptionCard({ icon, iconColor, duotoneColor, title, body, example, note, selected = false, onPress, disabled = false, style }) {
  const { colors, space } = useTheme();
  const styles = useStyles();
  const { fontScale: scale } = useWindowDimensions();
  const stacked = scale > STACK_ABOVE_SCALE;

  const label = [title, body, example, note].filter(Boolean).join(' ');

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected, disabled }}
      style={({ pressed }) => [
        styles.card,
        selected
          ? { borderWidth: 2, borderColor: colors.brandText, backgroundColor: colors.brandSubtle, padding: space.lg - 1 }
          : { borderWidth: 1, borderColor: colors.borderStrong, padding: space.lg },
        pressed && !selected && { backgroundColor: colors.pressed },
        style,
      ]}
    >
      <View style={[styles.row, stacked && styles.stacked]}>
        <Icon name={icon} size="xl" weight="duotone" color={iconColor} duotoneColor={duotoneColor} />
        <View style={styles.text}>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.title}>
            {title}
          </Text>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.body}>
            {body}
          </Text>
          {example ? (
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.example}>
              {example}
            </Text>
          ) : null}
          {note ? (
            <View style={styles.note}>
              <Icon name="note" size="xs" color="textSecondary" style={styles.noteIcon} />
              <Text maxFontSizeMultiplier={fontScale.body} style={styles.noteText}>
                {note}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      {/* Radio, space.sm from the card's outer edge whatever the border. */}
      <View style={[styles.radio, selected ? styles.radioSelected : styles.radioUnselected]}>
        <Icon name={selected ? 'radioOn' : 'radioOff'} size="md" weight={selected ? 'fill' : 'regular'} />
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles(({ colors, space, radius, iconSize, type }) => ({
  card: { borderRadius: radius.lg, backgroundColor: colors.surface },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md },
  stacked: { flexDirection: 'column' },
  text: { flex: 1, minWidth: 0 },
  // Keep the title clear of the radio in the corner.
  title: { ...type.title3, color: colors.textPrimary, paddingRight: iconSize.md },
  body: { ...type.subhead, color: colors.textSecondary, marginTop: space.xs },
  example: { ...type.footnote, color: colors.textSecondary, marginTop: space.sm },
  note: { flexDirection: 'row', alignItems: 'flex-start', gap: space.xs, marginTop: space.sm },
  noteIcon: { marginTop: space.xxs / 2 },
  noteText: { ...type.footnote, color: colors.textSecondary, flex: 1 },
  radio: { position: 'absolute' },
  radioSelected: { top: space.sm - 2, right: space.sm - 2 },
  radioUnselected: { top: space.sm - 1, right: space.sm - 1 },
}));
