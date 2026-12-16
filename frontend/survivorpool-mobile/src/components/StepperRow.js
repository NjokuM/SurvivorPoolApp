// StepperRow (create-pool.md 7): a row in a ListGroup with a title and
// helper on the left and a - value + stepper on the right. Min height 76,
// padding 16. Buttons are outlined 36 IconButtons (44 hit area), disabled
// at the limits; the new value is announced on change. At large text the
// stepper moves under the text, right-aligned.
//
// <StepperRow
//   title="Lives" helper="How many losses a player can take. 1 to 5."
//   value={3} min={1} max={5} onChange={setLives}
//   decreaseLabel="Fewer lives" increaseLabel="More lives"
//   note="..."      optional footnote under the row (inside the group)
//   info={{ title, body }}  optional "i" button after the title that opens
//                   an explainer sheet, so the helper can stay short
//   disabled divider
// />
import { AccessibilityInfo, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import IconButton from './IconButton';
import InfoButton from './InfoButton';
import { useTheme, makeStyles, fontScale, tabular } from '../theme';

const STACK_ABOVE_SCALE = 1.3;

export default function StepperRow({
  title,
  helper,
  note,
  info,
  value,
  min,
  max,
  onChange,
  decreaseLabel,
  increaseLabel,
  disabled = false,
  divider = true,
  style,
}) {
  const { space, layout } = useTheme();
  const styles = useStyles();
  const { fontScale: scale } = useWindowDimensions();
  const stacked = scale > STACK_ABOVE_SCALE;

  const change = (next) => {
    if (next < min || next > max || next === value) return;
    onChange(next);
    AccessibilityInfo.announceForAccessibility(`${title}, ${next}`);
  };

  return (
    <View style={style}>
      <View style={[styles.row, stacked && styles.stacked]}>
        <View style={[styles.text, stacked && styles.textStacked]}>
          <View style={styles.titleLine}>
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.title}>
              {title}
            </Text>
            {info ? <InfoButton title={info.title ?? title} body={info.body} style={styles.info} /> : null}
          </View>
          {helper ? (
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.helper}>
              {helper}
            </Text>
          ) : null}
        </View>
        <View style={styles.stepper}>
          <IconButton
            icon="remove"
            size="sm"
            variant="outlined"
            label={decreaseLabel}
            disabled={disabled || value <= min}
            onPress={() => change(value - 1)}
          />
          <Text
            maxFontSizeMultiplier={fontScale.body}
            style={[styles.value, disabled && styles.valueDisabled]}
            accessibilityLabel={`${title}, ${value}`}
          >
            {value}
          </Text>
          <IconButton
            icon="add"
            size="sm"
            variant="outlined"
            label={increaseLabel}
            disabled={disabled || value >= max}
            onPress={() => change(value + 1)}
          />
        </View>
      </View>
      {note ? (
        <Text maxFontSizeMultiplier={fontScale.body} style={[styles.note, { paddingHorizontal: layout.gutter, paddingBottom: space.lg }]}>
          {note}
        </Text>
      ) : null}
      {divider && <View pointerEvents="none" style={styles.divider} />}
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, layout, type }) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.stepperRowMinHeight,
    padding: space.lg,
    gap: space.md,
  },
  stacked: { flexDirection: 'column', alignItems: 'stretch' },
  text: { flex: 1, minWidth: 0 },
  textStacked: { flex: 0 },
  titleLine: { flexDirection: 'row', alignItems: 'center' },
  // The 44pt hit area overlaps the row padding instead of growing the row.
  info: { marginVertical: -space.md, marginLeft: -space.xs },
  title: { ...type.body, color: colors.textPrimary, flexShrink: 1 },
  helper: { ...type.footnote, color: colors.textSecondary, marginTop: space.xxs },
  // 44 hit areas + 2 x 16 padding = the 76 minimum row height.
  stepper: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end' },
  value: {
    ...type.headline,
    ...tabular,
    color: colors.textPrimary,
    minWidth: layout.stepperValueMinWidth,
    textAlign: 'center',
  },
  valueDisabled: { color: colors.textDisabled },
  note: { ...type.footnote, color: colors.textSecondary },
  divider: {
    position: 'absolute',
    left: space.lg,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
}));
