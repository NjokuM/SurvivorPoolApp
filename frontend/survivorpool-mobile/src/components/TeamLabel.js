// TeamLabel (design-system.md 7.12). Crest plus team text.
// Team names display exactly as today (Michael, 2026-12-12): the screen says
// which form it shows today, and nothing truncates differently.
//
// Props:
//   team      { name, short_name, logo } as the API returns it
//   form      'name' (team.name, default) | 'code' (team.short_name)
//   variant   'inline'  crest 24 + body      (rows)
//             'compact' crest 16 + subhead   (chips, history rows, columns)
//             'stacked' crest 32 above caption, centred (grid tiles)
//             'hero'    crest 40 + title3    (Summary hero)
//   subtitle  optional second line (subhead secondary), e.g. the match line
//   tone      'default' | 'onBrand' (white text on the brand hero)
//   strong    semibold text (and tabular for codes)
//   disabled  text textDisabled, crest at 0.4 opacity
//   numberOfLines  team text lines, default 1 (tail truncation, as today)
//   accessible     default true: one element labelled with the FULL name
//                  (plus subtitle), even when the code is shown. Pass false
//                  when a row composes its own label.
import { useState } from 'react';
import { Image, Text, View } from 'react-native';
import Icon from './Icon';
import { Skeleton } from './Skeleton';
import { useTheme, makeStyles, fontScale, tabular, weight } from '../theme';

const TEXT_STYLE = { inline: 'body', compact: 'subhead', stacked: 'caption', hero: 'title3' };

export function TeamCrest({ uri, size, disabled = false, tone = 'default', style }) {
  const { opacity } = useTheme();
  const [status, setStatus] = useState(uri ? 'loading' : 'error');

  if (!uri || status === 'error') {
    return (
      <View style={[{ width: size, height: size, opacity: disabled ? opacity.disabledImage : 1 }, style]}>
        <Icon name="competition" size={size} color={tone === 'onBrand' ? 'onBrandSecondary' : 'textTertiary'} />
      </View>
    );
  }

  return (
    <View style={[{ width: size, height: size }, style]} accessible={false}>
      <Image
        source={{ uri }}
        resizeMode="contain"
        accessible={false}
        onLoad={() => setStatus('loaded')}
        onError={() => setStatus('error')}
        style={{ width: size, height: size, opacity: disabled ? opacity.disabledImage : 1 }}
      />
      {status === 'loading' && (
        <View style={{ position: 'absolute', top: 0, left: 0 }}>
          <Skeleton.Circle size={size} tone={tone} />
        </View>
      )}
    </View>
  );
}

export default function TeamLabel({
  team,
  form = 'name',
  variant = 'inline',
  subtitle,
  tone = 'default',
  strong = false,
  disabled = false,
  numberOfLines = 1,
  accessible = true,
  style,
  textStyle,
  testID,
}) {
  const { colors, layout, type } = useTheme();
  const styles = useStyles();
  const onBrand = tone === 'onBrand';
  const crestSize = layout.crest[variant] ?? layout.crest.inline;
  const text = form === 'code' ? team?.short_name ?? team?.name ?? '' : team?.name ?? '';
  const stacked = variant === 'stacked';

  const textColor = disabled ? colors.textDisabled : onBrand ? colors.onBrand : colors.textPrimary;
  const base = type[TEXT_STYLE[variant]] ?? type.body;
  const label = [team?.name, subtitle].filter(Boolean).join(', ');

  return (
    <View
      accessible={accessible}
      accessibilityLabel={accessible ? label : undefined}
      testID={testID}
      style={[stacked ? styles.stacked : styles.row, styles[`gap_${variant}`], style]}
    >
      <TeamCrest uri={team?.logo} size={crestSize} disabled={disabled} tone={tone} />
      <View style={stacked ? styles.textStacked : styles.text}>
        <Text
          numberOfLines={numberOfLines}
          maxFontSizeMultiplier={stacked ? fontScale.compact : fontScale.body}
          style={[
            base,
            strong && { fontWeight: weight.semibold },
            form === 'code' && tabular,
            stacked && styles.center,
            { color: textColor },
            textStyle,
          ]}
        >
          {text}
        </Text>
        {subtitle ? (
          <Text
            numberOfLines={2}
            maxFontSizeMultiplier={fontScale.body}
            style={[styles.subtitle, { color: onBrand ? colors.onBrandSecondary : colors.textSecondary }]}
          >
            {subtitle}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const useStyles = makeStyles(({ space, type }) => ({
  row: { flexDirection: 'row', alignItems: 'center', minWidth: 0 },
  stacked: { alignItems: 'center' },
  gap_inline: { gap: space.sm },
  gap_compact: { gap: space.xs },
  gap_stacked: { gap: space.xs },
  gap_hero: { gap: space.md },
  text: { flexShrink: 1, minWidth: 0 },
  textStacked: { alignItems: 'center' },
  center: { textAlign: 'center' },
  subtitle: type.subhead,
}));
