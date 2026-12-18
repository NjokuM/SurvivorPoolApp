// StatBlock (design-system.md 7.13). A value over a label, plus an optional
// delta. Use 2 or 3 in one StatBlock.Row, never a card per stat.
//
// <StatBlock
//   value       string | number (tabular). A node is allowed (LivesHearts);
//               then pass valueLabel for screen readers.
//   valueLabel  spoken value when `value` is a node ("2 lives left")
//   label       sentence case: "Points", "Rank", "Lives left"
//   variant     'default' (title2) | 'hero' (display) | 'onBrand' (title2,
//               onBrand / onBrandSecondary, on the brand hero)
//   delta       { direction: 'up' | 'down', text: '2 places' }
//   loading     skeleton value bar (48 x 22) and label bar
//   align       'left' (default) | 'center'
// />
// An unknown value (null, undefined, '') hides the block; 0 shows "0".
//
// <StatBlock.Row tone="default" | "onBrand"> blocks </StatBlock.Row>
//   Equal widths, hairline vertical dividers between blocks.
//
// <LivesHearts left={2} total={3} tone="default" | "onBrand" size="sm" />
//   A row of hearts: fill `lives` per life left, regular per life lost.
import { Children, Fragment, isValidElement } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Icon from './Icon';
import { Skeleton } from './Skeleton';
import { useTheme, makeStyles, fontScale, tabular } from '../theme';

const isUnknown = (v) => v === null || v === undefined || v === '';

export default function StatBlock({
  value,
  valueLabel,
  label,
  variant = 'default',
  delta,
  loading = false,
  align = 'left',
  style,
  testID,
}) {
  const { colors, space } = useTheme();
  const styles = useStyles();
  const onBrand = variant === 'onBrand';

  if (loading) {
    const tone = onBrand ? 'onBrand' : undefined;
    return (
      <View style={[styles.block, align === 'center' && styles.center, style]}>
        <Skeleton.Bar width={48} height={22} tone={tone} />
        <Skeleton.Bar width={64} height={12} tone={tone} style={{ marginTop: space.xs }} />
      </View>
    );
  }
  if (isUnknown(value)) return null;

  const isNode = isValidElement(value);
  const spokenValue = isNode ? valueLabel : valueLabel ?? String(value);
  const spokenDelta = delta ? `${delta.direction === 'down' ? 'down' : 'up'} ${delta.text}` : null;
  const a11yLabel = [label, spokenValue, spokenDelta].filter(Boolean).join(', ');

  return (
    <View
      accessible
      accessibilityLabel={a11yLabel}
      testID={testID}
      style={[styles.block, align === 'center' && styles.center, style]}
    >
      {isNode ? (
        <View style={styles.nodeValue}>{value}</View>
      ) : (
        <Text
          numberOfLines={1}
          maxFontSizeMultiplier={variant === 'hero' ? fontScale.display : fontScale.body}
          style={[variant === 'hero' ? styles.valueHero : styles.value, { color: onBrand ? colors.onBrand : colors.textPrimary }]}
        >
          {String(value)}
        </Text>
      )}
      <Text
        maxFontSizeMultiplier={fontScale.body}
        style={[styles.label, { color: onBrand ? colors.onBrandSecondary : colors.textSecondary }]}
      >
        {label}
      </Text>
      {delta ? (
        <View style={styles.delta}>
          <Icon
            name={delta.direction === 'down' ? 'rankDown' : 'rankUp'}
            size="xs"
            weight="fill"
            color={delta.direction === 'down' ? 'lossText' : 'winText'}
          />
          <Text
            maxFontSizeMultiplier={fontScale.body}
            style={[styles.deltaText, { color: delta.direction === 'down' ? colors.lossText : colors.winText }]}
          >
            {delta.text}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function Row({ children, tone = 'default', style }) {
  const { colors } = useTheme();
  const styles = useStyles();
  const blocks = Children.toArray(children).filter(
    (child) => isValidElement(child) && (child.props.loading || !isUnknown(child.props.value))
  );
  const dividerColor = tone === 'onBrand' ? colors.onBrandDivider : colors.border;

  return (
    <View style={[styles.row, style]}>
      {blocks.map((block, i) => (
        <Fragment key={block.key ?? i}>
          {i > 0 && <View style={[styles.vDivider, { backgroundColor: dividerColor }]} />}
          <View style={[styles.cell, i === 0 && styles.cellFirst, i === blocks.length - 1 && styles.cellLast]}>
            {block}
          </View>
        </Fragment>
      ))}
    </View>
  );
}

StatBlock.Row = Row;

export function LivesHearts({ left = 0, total = 0, tone = 'default', size = 'sm', style }) {
  const styles = useStyles();
  const onBrand = tone === 'onBrand';
  // On the team-coloured hero the hearts are white: red on a red team's
  // card (Roma, Arsenal) was unreadable (design review 2026-12-18).
  const have = onBrand ? 'onBrand' : 'lives';
  const lost = onBrand ? 'onBrandSecondary' : 'textTertiary';
  return (
    <View style={[styles.hearts, style]} accessible={false} importantForAccessibility="no-hide-descendants">
      {Array.from({ length: Math.max(total, left) }, (_, i) => (
        <Icon key={i} name="lives" size={size} weight={i < left ? 'fill' : 'regular'} color={i < left ? have : lost} />
      ))}
    </View>
  );
}

const useStyles = makeStyles(({ space, type }) => ({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  // Top-aligned so values line up when one block has a delta line.
  cell: { flex: 1, paddingHorizontal: space.md, justifyContent: 'flex-start' },
  // The first block sits flush with the container padding (pool-summary.md 2.3).
  cellFirst: { paddingLeft: 0 },
  cellLast: { paddingRight: 0 },
  vDivider: { width: StyleSheet.hairlineWidth },
  block: { gap: space.xxs },
  center: { alignItems: 'center' },
  value: { ...type.title2, ...tabular },
  valueHero: type.display,
  nodeValue: { minHeight: type.title2.lineHeight, justifyContent: 'center' },
  label: type.footnote,
  delta: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
  deltaText: { ...type.caption, ...tabular },
  hearts: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
}));
