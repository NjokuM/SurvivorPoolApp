// PoolCard: one pool on the home screen. The original card (Michael,
// 2026-12-17: "I liked ours much better") on the design system's tokens:
// name and status pill, then a strip with lives or points, rank and the
// countdown to the deadline.
//
// `large` (one or two pools on the home screen) adds a preview underneath:
// how your place has moved since the last gameweek and the teams you've
// picked so far, as result-coloured chips.
//
// Props:
//   pool      from apiService.getUserPoolsWithDetails
//   status    poolStatus(): 'pickNeeded' | 'picked' | 'out' | null
//   urgent    pick needed inside 24 hours
//   large     show the preview
//   index     position in the list, for the staggered entrance
//   onPress
//   onOptions    hold the card: onOptions(pool, rect) opens its ContextMenu
//   animateIn    default true; false for the copy drawn in the ContextMenu
//   onTogglePin  pin / unpin to Home (the VoiceOver action, named already)
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import useReduceMotion from '../hooks/useReduceMotion';
import Icon from './Icon';
import Pill from './Pill';
import PoolMark from './PoolMark';
import apiService from '../api/apiService';
import { LivesHearts } from './StatBlock';
import { TeamCrest } from './TeamLabel';
import TeamResultChip from './TeamResultChip';
import { useTheme, makeStyles, fontScale, tabular } from '../theme';
import { formatRank, plural } from '../utils/format';
import { deadlineCountdown } from '../utils/myPools';
import { movementLabel, trailColumns } from '../utils/poolPreview';

const PILLS = {
  pickNeeded: (urgent) => ({ tone: urgent ? 'warning' : 'neutral', icon: 'pickNeeded', label: 'Pick needed' }),
  // Quiet, same as All pools, so amber "Pick needed" stands out (design
  // review 2026-12-18).
  // Coloured like the result chips (Michael, 2026-12-20): dashed grey until
  // the match is played, then green / grey / red.
  picked: (_, tone) => ({ tone: tone ?? 'waiting', icon: 'picked', label: 'Picked' }),
  out: () => ({ tone: 'loss', icon: 'eliminated', label: 'Out' }),
};

export default function PoolCard({ pool, status, urgent = false, large = false, index = 0, onPress, onOptions, onTogglePin, animateIn = true, now = new Date() }) {
  const styles = useStyles();
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();

  // Entrance: fade up, a little later for each card. Press: settle to 98%.
  const enter = useRef(new Animated.Value(reduceMotion || !animateIn ? 1 : 0)).current;
  const cardRef = useRef(null);
  const press = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    if (reduceMotion || !animateIn) {
      enter.setValue(1);
      return;
    }
    Animated.timing(enter, {
      toValue: 1,
      duration: 320,
      delay: Math.min(index, 5) * 60,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [enter, index, reduceMotion, animateIn]);
  const pressTo = (value) =>
    reduceMotion ? null : Animated.spring(press, { toValue: value, speed: 40, bounciness: 0, useNativeDriver: true }).start();

  const survivor = pool.has_lives !== false;
  const stats = pool.user_stats ?? {};
  const totalLives = pool.total_lives ?? 3;
  const livesLeft = stats.lives_left ?? totalLives;
  const rank = formatRank(stats.rank);
  const countdown = deadlineCountdown(pool, now);
  const pill = PILLS[status]?.(urgent, pool.preview?.pickedTone);
  // Format names per the voice guide ("lives pool" is out); middle dot for
  // compact metadata (design review 2026-12-18).
  const kind = survivor ? 'Survivor' : 'Points';
  const subtitle = pool.playerCount ? `${kind} · ${plural(pool.playerCount, 'player', 'players')}` : kind;
  const movement = large ? pool.preview?.movement : null;
  const trail = large ? pool.preview?.trail ?? [] : [];
  const pickTeams = status === 'picked' ? pool.preview?.currentPicks ?? [] : [];

  const pinned = Boolean(pool.pinned_at);
  const pinLabel = pinned ? 'Unpin from Home' : 'Pin to Home';
  const spoken = [
    pool.name,
    pinned ? 'pinned' : null,
    pill?.label,
    survivor ? `${plural(livesLeft, 'life', 'lives')} left` : plural(stats.total_points ?? 0, 'point', 'points'),
    rank ? `rank ${rank}` : null,
    pickTeams.length
      ? `picked ${pickTeams.map((t) => t.name).filter(Boolean).join(' and ')}`
      : countdown
        ? `deadline in ${countdown}`
        : null,
    movement ? movementLabel(movement) : null,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <Animated.View
      ref={cardRef}
      collapsable={false}
      style={{
        opacity: enter,
        transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }, { scale: press }],
      }}
    >
      <Pressable
        onPress={onPress}
        onLongPress={
          onOptions
            ? () => cardRef.current?.measureInWindow((x, y, width, height) => onOptions(pool, { x, y, width, height }))
            : undefined
        }
        delayLongPress={400}
        onPressIn={() => pressTo(0.98)}
        onPressOut={() => pressTo(1)}
        accessibilityRole="button"
        accessibilityLabel={spoken}
        accessibilityActions={onTogglePin ? [{ name: 'togglePin', label: pinLabel }] : undefined}
        onAccessibilityAction={(e) => e.nativeEvent.actionName === 'togglePin' && onTogglePin?.(pool)}
        style={[styles.card, status === 'out' && styles.cardMuted]}
      >
        <View style={styles.top}>
          {/* No tile behind the format icon (Michael, 2026-12-18: the tinted tiles
              felt AI-made) - just the glyph, drawn at the tile's size. The
              pool's picture replaces it when the admin has set one. */}
          <PoolMark survivor={survivor} uri={apiService.poolImageUri(pool)} size={large ? 40 : 36} />
          <View style={styles.titleCol}>
            <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.body} style={large ? styles.nameLarge : styles.name}>
              {pool.name}
            </Text>
            <View style={styles.subtitleRow}>
              {/* Pinned to Home (Michael, 2027-01-01) */}
              {pinned ? <Icon name="pin" weight="fill" size="xs" color="textTertiary" style={styles.pinGlyph} /> : null}
              <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.body} style={styles.subtitle}>
                {subtitle}
              </Text>
            </View>
          </View>
          {pill ? <Pill tone={pill.tone} icon={pill.icon} label={pill.label} solid style={styles.pill} /> : null}
        </View>

        <View style={styles.strip}>
          <View style={styles.cell}>
            <View style={styles.valueSlot}>
              {survivor ? (
                <LivesHearts left={livesLeft} total={totalLives} size="sm" />
              ) : (
                <Text maxFontSizeMultiplier={fontScale.body} style={styles.cellValue}>
                  {stats.total_points ?? 0}
                </Text>
              )}
            </View>
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.cellLabel}>
              {survivor ? 'Lives' : 'Points'}
            </Text>
          </View>
          <View style={styles.cellDivider} />
          <View style={styles.cell}>
            <View style={styles.valueSlot}>
              <Text maxFontSizeMultiplier={fontScale.body} style={styles.cellValue}>
                {rank || '–'}
              </Text>
            </View>
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.cellLabel}>
              Rank
            </Text>
          </View>
          <View style={styles.cellDivider} />
          {pickTeams.length ? (
            // Picked: the team's badge instead of the countdown (Michael,
            // 2026-12-17). Two badges in a double week.
            <View style={styles.cell}>
              <View style={[styles.valueSlot, styles.crests]}>
                {pickTeams.map((team, i) => (
                  <TeamCrest key={`${team.id}-${i}`} uri={team.logo} size={24} />
                ))}
              </View>
              <Text maxFontSizeMultiplier={fontScale.body} style={styles.cellLabel}>
                {pickTeams.length > 1 ? 'Picks' : 'Pick'}
              </Text>
            </View>
          ) : (
            <View style={styles.cell}>
              <View style={styles.valueSlot}>
                <Text
                  maxFontSizeMultiplier={fontScale.body}
                  style={[styles.cellValue, urgent && status === 'pickNeeded' && { color: colors.warningText }]}
                >
                  {countdown ?? '–'}
                </Text>
              </View>
              <Text maxFontSizeMultiplier={fontScale.body} style={styles.cellLabel}>
                Deadline
              </Text>
            </View>
          )}
        </View>

        {large ? (
          <View style={styles.preview}>
            {movement ? (
              <View style={styles.previewRow}>
                <Text maxFontSizeMultiplier={fontScale.body} style={styles.previewLabel}>
                  Position
                </Text>
                <View style={styles.movement}>
                  <Icon
                    name={movement.change > 0 ? 'rankUp' : movement.change < 0 ? 'rankDown' : 'rankSame'}
                    size="sm"
                    weight="bold"
                  />
                  <Text
                    maxFontSizeMultiplier={fontScale.body}
                    style={[
                      styles.movementText,
                      { color: movement.change > 0 ? colors.winText : movement.change < 0 ? colors.lossText : colors.textSecondary },
                    ]}
                  >
                    {movementLabel(movement)}
                  </Text>
                </View>
              </View>
            ) : null}
            <View style={movement && styles.previewRowGap}>
              <Text maxFontSizeMultiplier={fontScale.body} style={[styles.previewLabel, styles.picksLabel]}>
                Your picks
              </Text>
              {trail.length ? (
                <View style={styles.chips}>
                  {trailColumns(trail).map((column) => (
                    <View key={column.gameweek} style={styles.chipColumn}>
                      {/* A double week's picks get a blue outline (Michael, 2026-12-20). */}
                      {column.picks.map((t) => (
                        <TeamResultChip
                          key={t.key}
                          team={t.team}
                          result={t.result}
                          accessible={false}
                          style={column.picks.length > 1 && styles.doubleChip}
                        />
                      ))}
                    </View>
                  ))}
                </View>
              ) : (
                <Text maxFontSizeMultiplier={fontScale.body} style={styles.none}>
                  None yet
                </Text>
              )}
            </View>
          </View>
        ) : null}
      </Pressable>
    </Animated.View>
  );
}

const useStyles = makeStyles(({ colors, space, radius, type, elevation }) => ({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    ...elevation.flat,
  },
  cardMuted: { opacity: 0.7 },
  top: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  titleCol: { flex: 1, minWidth: 0 },
  name: { ...type.headline, color: colors.textPrimary },
  nameLarge: { ...type.title3, color: colors.textPrimary },
  subtitleRow: { flexDirection: 'row', alignItems: 'center', marginTop: space.xxs },
  pinGlyph: { marginRight: space.xxs },
  subtitle: { ...type.footnote, color: colors.textSecondary, flexShrink: 1 },
  pill: { alignSelf: 'center' },
  strip: {
    flexDirection: 'row',
    alignItems: 'center',
    // Darker inset in light mode; in dark a near-black inset reads as a
    // hole, so it's the raised shade (dark-mode review, 2026-12-17).
    backgroundColor: colors.fillMuted,
    borderRadius: radius.md,
    paddingVertical: space.md,
    marginTop: space.lg,
  },
  cell: { flex: 1, alignItems: 'center', justifyContent: 'center', minHeight: 40, gap: space.xs },
  // Every value sits in the same 24pt slot, so the labels under hearts,
  // numbers and badges share one baseline (design review 2026-12-18).
  valueSlot: { height: 24, alignItems: 'center', justifyContent: 'center' },
  crests: { flexDirection: 'row', gap: space.xs },
  cellDivider: { width: StyleSheet.hairlineWidth, alignSelf: 'stretch', backgroundColor: colors.border },
  cellValue: { ...type.subheadStrong, ...tabular, color: colors.textPrimary },
  cellLabel: { ...type.caption, color: colors.textSecondary },
  preview: {
    marginTop: space.lg,
    paddingTop: space.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  // The movement sits right after its label (Michael, 2026-12-20).
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  previewRowGap: { marginTop: space.md },
  previewLabel: { ...type.footnoteStrong, color: colors.textSecondary },
  movement: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1 },
  movementText: { ...type.subheadStrong },
  picksLabel: { marginBottom: space.sm },
  chips: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, flexWrap: 'wrap' },
  // A double week's two picks sit one above the other (Michael, 2026-12-20).
  chipColumn: { gap: space.xs, alignItems: 'center' },
  doubleChip: { borderWidth: 1.5, borderColor: colors.double },
  none: { ...type.subhead, color: colors.textTertiary },
}));
