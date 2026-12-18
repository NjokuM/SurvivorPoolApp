// ScreenHeader (design-system.md 7.6). Sits on `bg`, not on a card.
//
// <ScreenHeader
//   variant      'standard' (pushed screens, default) | 'large' (tab roots)
//   title        standard: headline, centred, 1 line. large: title1, left.
//   subtitle     standard only: caption under the title ("Premier League · Points")
//   step         standard only: footnote text in place of the title
//                ("Step 1 of 3", create-pool.md 4)
//   onBack       standard: shows the back button, labelled "Back"
//   actions      [{ icon, label, onPress, disabled }], trailing IconButtons
//                (up to 2 on standard)
//   titleLoading title and subtitle become skeleton bars (120 x 16, 80 x 12)
//   scrollY      optional Animated.Value of the content's scroll offset.
//                standard: the bottom hairline fades in once content scrolls
//                under it. large: the compact bar (centred headline title
//                and hairline) fades in once the large title has scrolled
//                away; render <ScreenHeader.LargeTitle> as the first child
//                of the scroll content.
//   scrolled     boolean alternative to scrollY (shows the hairline)
//   safeArea     add the top safe-area inset (default true)
// />
// Without scrollY, the large variant draws its title itself (static).
import { Animated, StatusBar, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import IconButton from './IconButton';
import { Skeleton } from './Skeleton';
import { useTheme, makeStyles, fontScale } from '../theme';

function Actions({ actions = [] }) {
  return actions.map((a) => (
    <IconButton
      key={a.key ?? a.label}
      icon={a.icon}
      label={a.label}
      onPress={a.onPress}
      disabled={a.disabled}
      placement="header"
    />
  ));
}

function LargeTitle({ title, style }) {
  const styles = useStyles();
  return (
    <Text accessibilityRole="header" maxFontSizeMultiplier={fontScale.body} style={[styles.largeTitle, style]}>
      {title}
    </Text>
  );
}

export default function ScreenHeader({
  variant = 'standard',
  title,
  subtitle,
  step,
  onBack,
  actions = [],
  titleLoading = false,
  scrollY,
  scrolled = false,
  safeArea = true,
  style,
  testID,
}) {
  const { colors, layout, space, type } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const large = variant === 'large';

  // Large: the compact bar appears once the large title has scrolled away.
  const threshold = large ? type.title1.lineHeight + space.sm : 1;
  const reveal = scrollY
    ? scrollY.interpolate({ inputRange: [threshold - space.sm, threshold], outputRange: [0, 1], extrapolate: 'clamp' })
    : scrolled
      ? 1
      : 0;

  const leftCount = !large && onBack ? 1 : 0;
  const rightCount = Math.min(actions.length, large ? actions.length : 2);
  const sideWidth = Math.max(leftCount, rightCount, 1) * layout.hitTarget;

  let centre = null;
  if (!large) {
    if (titleLoading) {
      centre = (
        <View style={styles.centreLoading}>
          <Skeleton.Bar width={120} height={16} />
          {subtitle !== undefined && <Skeleton.Bar width={80} height={12} />}
        </View>
      );
    } else if (step) {
      centre = (
        <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.body} style={styles.step}>
          {step}
        </Text>
      );
    } else {
      centre = (
        <>
          <Text accessibilityRole="header" numberOfLines={1} maxFontSizeMultiplier={fontScale.compact} style={styles.title}>
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.compact} style={styles.subtitle}>
              {subtitle}
            </Text>
          ) : null}
        </>
      );
    }
  } else if (scrollY) {
    // Compact title for the large variant, faded in on scroll. Hidden from
    // screen readers: the large title in the content is the header.
    centre = (
      <Animated.Text
        numberOfLines={1}
        maxFontSizeMultiplier={fontScale.compact}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.title, { opacity: reveal }]}
      >
        {title}
      </Animated.Text>
    );
  }

  return (
    <View style={[styles.wrap, safeArea && { paddingTop: insets.top }, style]} testID={testID}>
      <StatusBar barStyle={colors.statusBar} />
      <View style={styles.bar}>
        <View style={[styles.side, { width: sideWidth }]}>
          {!large && onBack ? <IconButton icon="back" label="Back" onPress={onBack} /> : null}
        </View>
        <View style={styles.centre}>{centre}</View>
        <View style={[styles.side, styles.sideRight, { width: sideWidth }]}>
          <Actions actions={large ? actions : actions.slice(0, 2)} />
        </View>
      </View>
      {large && !scrollY ? <LargeTitle title={title} /> : null}
      <Animated.View pointerEvents="none" style={[styles.hairline, { opacity: reveal }]} />
    </View>
  );
}

ScreenHeader.LargeTitle = LargeTitle;

const useStyles = makeStyles(({ colors, space, layout, iconSize, type }) => ({
  wrap: { backgroundColor: colors.bg },
  // The back glyph sits optically at the gutter: hit area minus glyph, halved.
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.headerHeight,
    paddingHorizontal: layout.gutter - (layout.hitTarget - iconSize.md) / 2,
  },
  side: { flexDirection: 'row', alignItems: 'center' },
  sideRight: { justifyContent: 'flex-end' },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center', minWidth: 0, paddingHorizontal: space.xs },
  centreLoading: { alignItems: 'center', gap: space.xs },
  title: { ...type.headline, color: colors.textPrimary, textAlign: 'center' },
  subtitle: { ...type.caption, color: colors.textSecondary, textAlign: 'center' },
  step: { ...type.footnote, color: colors.textSecondary, textAlign: 'center' },
  largeTitle: {
    ...type.title1,
    color: colors.textPrimary,
    paddingHorizontal: layout.gutter,
    paddingBottom: space.sm,
  },
  hairline: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
}));
