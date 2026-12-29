// Pool screen, Pick tab (internal-docs/design/specs/screens/make-pick.md).
// A list of matches grouped by day, home team left, away team right; each
// team is one tap target. Matches that have kicked off stay in their day,
// greyed out (Michael, 2026-12-16). The sticky confirm bar lives in
// PoolDetailScreen, outside the scroll view.
//
// Pick rules: the times-per-team limit, no changes after your pick's match
// kicks off, and future gameweeks are pickable. A team with none left can
// still be picked if one of its picks in another gameweek hasn't kicked off:
// the pick moves here, after a check (Michael, 2026-12-29). A double week's two picks
// may come from the same match (Michael, 2026-12-16): the app checks it was
// meant before saving.
//
// Double weeks are a toggle (Michael, 2026-12-16): switch it on, tap two
// teams, confirm. Nothing is used up until the picks are saved. Once both
// picks are saved, the "Change" chips choose which one a new team replaces.
import { Pressable, StyleSheet, Switch, Text, View, useWindowDimensions } from 'react-native';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Icon from '../../components/Icon';
import IconButton from '../../components/IconButton';
import InfoButton from '../../components/InfoButton';
import ListGroup from '../../components/ListGroup';
import LiveDot from '../../components/LiveDot';
import { TeamCrest } from '../../components/TeamLabel';
import { useTheme, makeStyles, fontScale, tabular, opacity } from '../../theme';
import { formatDayHeader, formatDayTimeLong, formatScore, formatShortDate, formatTime, plural } from '../../utils/format';
import {
  firstKickoff,
  fixtureState,
  gameweeksPhrase,
  groupFixturesByDay,
  hasKickedOff,
  liveLabel,
  savedGameweeksLabel,
  versusSpoken,
} from '../../utils/pool';

// The Pick tab's own double-week explainer (design review 2026-12-17: the
// Create pool one said "turn one on from the Pick tab").
const PICK_DOUBLE_WEEK_INFO =
  'Pick two teams in one gameweek and both results count towards your points. Switch it on, choose your two teams, then confirm. Nothing is used up until you confirm.';
// The 36pt chips reach the 44pt touch target with 4pt above and below.
const CHIP_SLOP = { top: 4, bottom: 4 };

export default function PickTab({
  pool,
  out,
  userPicks,
  fixtures,
  teamsById,
  nameOf,
  currentGameweek,
  firstGameweek = currentGameweek,
  gameweek,
  onChangeGameweek,
  selectedTeam,
  onSelectTeam,
  saving,
  doubleWeeks,
  isDoubleWeekOn,
  weekPicksFor,
  getEditTarget,
  fixtureStarted,
  gameweekOpen,
  onSetEditPick,
  doubleDraft = false,
  doubleSelection = [],
  onToggleDoubleWeek,
  onViewTable,
  movablePicksFor = () => [],
  removablePicks = [],
  onRemovePicks,
  now,
}) {
  const styles = useStyles();
  const { layout } = useTheme();
  const { fontScale: scale } = useWindowDimensions();
  const stacked = scale > layout.table.stackAbove;
  const hasLives = pool?.has_lives !== false;
  const limit = pool?.max_picks_per_team || 2;

  // Survivor, you're out (make-pick.md 3): heading and stepper hidden.
  if (out) {
    return (
      <EmptyState
        variant="screen"
        icon="lifeLost"
        duotoneColor="lives"
        title={`You’re out of ${pool?.name ?? 'this pool'}`}
        body="You can still follow the table."
        action={{ label: 'View table', variant: 'secondary', onPress: onViewTable }}
      />
    );
  }

  // ---- Pick rules ----
  const usedTeamIds = userPicks.map((p) => p.team_id);
  const weekPicks = weekPicksFor(gameweek);
  // The pick a selection would replace (null = adding a new pick). With the
  // double-week toggle on, the week's picks are only ever added to.
  // Editing is locked once that pick's match has started.
  const existingPick = doubleDraft ? null : getEditTarget(gameweek);
  const currentPickStarted = existingPick ? fixtureStarted(existingPick.fixture_id) : false;

  const cellFor = (teamId, fixture, kickedOffGroup) => {
    const team = teamsById[teamId] ?? { id: teamId, name: nameOf(teamId) };
    const isSelected = doubleDraft ? doubleSelection.includes(teamId) : selectedTeam === teamId;
    const usedCount = usedTeamIds.filter((id) => id === teamId).length;
    const isUserPick = weekPicks.some((p) => p.team_id === teamId);
    // None left, but a pick elsewhere can move here (not in a double-week
    // draft, which saves its picks together).
    const saved = usedCount >= limit && !doubleDraft && !isUserPick ? movablePicksFor(teamId, gameweek) : [];
    const moving = saved.at(-1) ?? null;
    const isMaxed = usedCount >= limit && !moving;
    const matchStarted = hasKickedOff(fixture, now);
    const blocked = isMaxed || matchStarted || (currentPickStarted && !isUserPick) || isUserPick;
    // While saving, nothing is pressable, but nothing greys out either.
    const disabled = blocked || saving;

    // Line 2 (make-pick.md 2.3.D)
    let line2 = null;
    let spokenState = null;
    if (isUserPick) {
      line2 = { text: 'Your pick', tone: 'pick' };
      spokenState = 'your pick';
    } else if (kickedOffGroup || allKickedOff) {
      spokenState = 'not available, kicked off';
    } else if (isSelected) {
      line2 = { text: 'Selected', tone: 'selected' };
      spokenState = 'selected';
    } else if (isMaxed) {
      line2 = { text: 'None left', tone: 'muted' };
      spokenState = 'not available, none left';
    } else if (moving) {
      line2 = { text: savedGameweeksLabel(saved), tone: 'default' };
      spokenState = `none left, picked for ${gameweeksPhrase(saved)}, can move here`;
    } else if (currentPickStarted) {
      spokenState = 'not available';
    } else if (usedCount > 0) {
      // Saved for later gameweeks too: "1 left · GW31" (Michael, 2026-12-29,
      // to try out).
      const later = movablePicksFor(teamId, gameweek);
      line2 = {
        text: later.length ? `${limit - usedCount} left · ${savedGameweeksLabel(later)}` : `${limit - usedCount} left`,
        tone: 'default',
      };
      if (later.length) spokenState = `picked for ${gameweeksPhrase(later)}`;
    }

    const left = Math.max(0, limit - usedCount);
    const label = [
      team.name,
      versusSpoken(fixture, teamId, nameOf),
      formatDayTimeLong(fixture.kickoff_time),
      !isMaxed && !isUserPick && !moving ? `${plural(left, 'pick', 'picks')} left` : null,
      spokenState,
    ]
      .filter(Boolean)
      .join(', ');

    return {
      team,
      line2,
      selected: isSelected,
      picked: isUserPick,
      // Your own pick is not pressable (as today) but doesn't look disabled.
      disabled,
      // A finished week reads as results, so nothing is greyed out.
      looksDisabled: blocked && !isUserPick && !isSelected && !allKickedOff,
      // Double-week toggle on: the parent adds or clears the team.
      onPress: () => onSelectTeam(doubleDraft || !isSelected ? teamId : null),
      label,
    };
  };

  const { days } = groupFixturesByDay(fixtures, gameweek, now, nameOf);
  const noFixtures = days.length === 0;
  const weekFixtures = fixtures.filter((f) => f.gameweek === gameweek);
  // The stepper stops at the competition's last scheduled gameweek (36 in
  // the League of Ireland, 38 in most leagues).
  const lastGameweek = fixtures.reduce((max, f) => Math.max(max, f.gameweek ?? 0), currentGameweek ?? 1);
  const allKickedOff = weekFixtures.length > 0 && weekFixtures.every((f) => hasKickedOff(f, now));
  const missed = allKickedOff && !weekPicks.some((p) => p.team_id);
  // Past gameweeks can be viewed for their scores, but not picked (Michael,
  // 2026-12-16).
  const past = gameweek < currentGameweek;
  const start = firstKickoff(fixtures, gameweek);
  const caption = past
    ? 'Finished'
    : gameweek === currentGameweek
      ? 'This gameweek'
      : start
        ? `Starts ${formatShortDate(start)}`
        : null;

  const renderRow = (fixture) => (
    <FixtureRow
      key={fixture.id}
      fixture={fixture}
      home={cellFor(fixture.home_team_id, fixture, hasKickedOff(fixture, now))}
      away={cellFor(fixture.away_team_id, fixture, hasKickedOff(fixture, now))}
      nameOf={nameOf}
      stacked={stacked}
      now={now}
    />
  );

  const pickLocked = !past && !!existingPick && currentPickStarted && !allKickedOff;
  const showRemove = !past && !doubleDraft && removablePicks.length > 0 && !!onRemovePicks;

  return (
    <>
      {/* A. Heading */}
      <Text accessibilityRole="header" maxFontSizeMultiplier={fontScale.body} style={styles.title}>
        {past ? 'Results' : 'Pick a team'}
      </Text>
      {/* Once your pick has kicked off, this line says so in amber instead
          of a separate notice (Michael, 2026-12-20). */}
      <Text maxFontSizeMultiplier={fontScale.body} style={[styles.subtitle, pickLocked && styles.subtitleLocked]}>
        {past
          ? 'Past gameweeks can’t be changed.'
          : pickLocked
            ? 'Your pick has kicked off and can’t be changed.'
            : `You can pick each team up to ${plural(limit, 'time', 'times')}.`}
      </Text>

      {/* B. Gameweek stepper */}
      <View style={[styles.stepper, showRemove && styles.stepperTight]}>
        <IconButton
          icon="back"
          label="Previous gameweek"
          disabled={gameweek <= firstGameweek}
          onPress={() => onChangeGameweek(Math.max(firstGameweek, gameweek - 1))}
        />
        <View style={styles.stepperCentre} accessible accessibilityLabel={`Gameweek ${gameweek}${caption ? `, ${caption}` : ''}`}>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.stepperTitle}>
            Gameweek {gameweek}
          </Text>
          {caption ? (
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.stepperCaption}>
              {caption}
            </Text>
          ) : null}
        </View>
        <IconButton
          icon="forward"
          label="Next gameweek"
          color="textPrimary"
          disabled={gameweek >= lastGameweek}
          onPress={() => onChangeGameweek(Math.min(lastGameweek, gameweek + 1))}
        />
      </View>

      {/* Remove pick (Michael, 2026-12-29): clear this gameweek without
          choosing another team. Only picks that haven't kicked off. */}
      {showRemove ? (
        <View style={styles.removeRow}>
          <Button
            variant="text"
            size="small"
            label={removablePicks.length > 1 ? 'Remove picks' : 'Remove pick'}
            onPress={onRemovePicks}
            disabled={saving}
            accessibilityHint={`Leaves Gameweek ${gameweek} with no pick`}
          />
        </View>
      ) : null}

      {/* C. Double-week card (points pools with an allowance) */}
      {pool?.has_lives === false && doubleWeeks.allowance > 0 ? (
        <DoubleWeekCard
          gameweek={gameweek}
          doubleWeeks={doubleWeeks}
          doubleOn={isDoubleWeekOn(gameweek)}
          draft={doubleDraft}
          open={gameweekOpen(gameweek)}
          weekPicks={weekPicks}
          target={existingPick}
          teamsById={teamsById}
          fixtureStarted={fixtureStarted}
          onSetEditPick={onSetEditPick}
          onToggle={onToggleDoubleWeek}
          disabled={saving}
        />
      ) : null}

      {/* D. Fixture list */}
      {noFixtures ? (
        <ListGroup>
          <EmptyState
            variant="inline"
            icon="deadline"
            title={`Gameweek ${gameweek} isn’t scheduled yet`}
            body="Matches appear here once they’re confirmed."
          />
        </ListGroup>
      ) : null}
      {missed ? (
        <ListGroup style={styles.group}>
          <EmptyState
            variant="inline"
            icon="missed"
            duotoneColor="loss"
            title={`You missed Gameweek ${gameweek}`}
            body={hasLives ? 'A missed week costs a life.' : 'A missed week counts as a loss.'}
          />
        </ListGroup>
      ) : null}
      {days.map((day) => (
        <ListGroup key={day.key} header={formatDayHeader(day.date)} style={styles.group}>
          {day.fixtures.map((f) => renderRow(f))}
        </ListGroup>
      ))}
    </>
  );
}

// ---------------------------------------------------------------------------
// Match row: | home cell | centre 64 | away cell |
// Also used by the admin Edit picks screen.

export function FixtureRow({ fixture, home, away, nameOf, stacked, now, divider = true }) {
  const styles = useStyles();
  const state = fixtureState(fixture, now);
  const hasScore = fixture.home_goals !== null && fixture.home_goals !== undefined && fixture.away_goals !== null && fixture.away_goals !== undefined;
  const score = hasScore ? formatScore(fixture.home_goals, fixture.away_goals) : null;

  let centre;
  let centreLabel;
  if (state === 'live') {
    centre = (
      <>
        <View style={styles.liveLine}>
          <LiveDot />
          <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={fontScale.compact} style={styles.liveText}>
            {liveLabel(fixture)}
          </Text>
        </View>
        {score ? (
          <Text maxFontSizeMultiplier={fontScale.compact} style={styles.score}>
            {score}
          </Text>
        ) : null}
      </>
    );
    centreLabel = `${{ HT: 'Half time', '1st half': 'Live, first half', '2nd half': 'Live, second half' }[liveLabel(fixture)] ?? 'Live'}${hasScore ? `, ${nameOf(fixture.home_team_id)} ${fixture.home_goals}, ${nameOf(fixture.away_team_id)} ${fixture.away_goals}` : ''}`;
  } else if (state === 'finished') {
    centre = (
      <>
        {score ? (
          <Text maxFontSizeMultiplier={fontScale.compact} style={styles.score}>
            {score}
          </Text>
        ) : null}
        <Text maxFontSizeMultiplier={fontScale.compact} style={styles.centreCaption}>
          Full time
        </Text>
      </>
    );
    centreLabel = `Full time${hasScore ? `, ${nameOf(fixture.home_team_id)} ${fixture.home_goals}, ${nameOf(fixture.away_team_id)} ${fixture.away_goals}` : ''}`;
  } else if (state === 'postponed') {
    centre = (
      <Text maxFontSizeMultiplier={fontScale.compact} style={styles.centreCaption}>
        Postponed
      </Text>
    );
    centreLabel = 'Postponed';
  } else {
    centre = (
      <Text maxFontSizeMultiplier={fontScale.compact} style={styles.kickoff}>
        {formatTime(fixture.kickoff_time)}
      </Text>
    );
    centreLabel = null; // the time is in each team cell's label
  }

  return (
    <View style={[styles.row, stacked && styles.rowStacked]}>
      {stacked ? (
        <>
          <View style={styles.centreStacked} accessible={!!centreLabel} accessibilityLabel={centreLabel ?? undefined}>
            {centre}
          </View>
          <TeamCell {...home} side="home" />
          <TeamCell {...away} side="home" />
        </>
      ) : (
        <>
          <TeamCell {...home} side="home" />
          <View style={styles.centre} accessible={!!centreLabel} accessibilityLabel={centreLabel ?? undefined}>
            {centre}
          </View>
          <TeamCell {...away} side="away" />
        </>
      )}
      {divider ? <View pointerEvents="none" style={styles.divider} /> : null}
    </View>
  );
}

function TeamCell({ team, line2, selected, picked, disabled, looksDisabled, onPress, label, side }) {
  const styles = useStyles();
  const { colors, layout } = useTheme();
  const away = side === 'away';
  const nameColor = looksDisabled ? colors.textDisabled : colors.textPrimary;
  const line2Color = {
    pick: colors.winText,
    selected: colors.brandText,
    muted: colors.textTertiary,
    default: looksDisabled ? colors.textTertiary : colors.textSecondary,
  }[line2?.tone ?? 'default'];

  const crest = <TeamCrest uri={team?.logo} size={layout.crest.inline} disabled={looksDisabled} />;
  const text = (
    <View style={[styles.cellText, away && styles.cellTextAway]}>
      <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.body} style={[styles.cellName, { color: nameColor }, away && styles.right]}>
        {team?.name}
      </Text>
      {line2 ? (
        <View style={[styles.line2, away && styles.line2Away]}>
          {line2.tone === 'pick' ? <Icon name="picked" size="xs" weight="fill" color="winText" /> : null}
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={fontScale.body}
            style={[line2.tone === 'pick' || line2.tone === 'selected' ? styles.line2Strong : styles.line2Text, { color: line2Color }]}
          >
            {line2.text}
          </Text>
        </View>
      ) : null}
    </View>
  );

  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        styles.cell,
        picked && styles.cellPicked,
        selected && styles.cellSelected,
        pressed && !disabled && !selected && styles.cellPressed,
      ]}
    >
      {away ? (
        <>
          {text}
          {crest}
        </>
      ) : (
        <>
          {crest}
          {text}
        </>
      )}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Double-week toggle (Michael, 2026-12-16): "Double week", an info button,
// how many are used ("1/2") and a blue switch. Greyed out once they're all
// used. With both picks saved, the "Change" chips choose which pick a new
// team replaces (unchanged).

function DoubleWeekCard({ gameweek, doubleWeeks, doubleOn, draft, open, weekPicks, target, teamsById, fixtureStarted, onSetEditPick, onToggle, disabled }) {
  const styles = useStyles();
  const { colors } = useTheme();
  if (!doubleOn && !open) return null;

  const on = doubleOn || draft;
  const usedUp = !doubleOn && doubleWeeks.remaining <= 0;
  // A saved double week can only be switched off while a pick can still change.
  const locked = usedUp || (doubleOn && !open) || disabled;
  const count = `${doubleWeeks.used}/${doubleWeeks.allowance}`;
  const countSpoken = `${doubleWeeks.used} of ${doubleWeeks.allowance} used`;
  const hint = draft
    ? weekPicks.length > 0
      ? 'Pick a second team.'
      : 'Pick two teams.'
    : null;

  return (
    <View style={[styles.card, on && styles.cardOn]}>
      <View style={styles.cardRow}>
        <Icon name="doubleWeek" size="md" weight={on ? 'fill' : 'regular'} color={usedUp ? 'textDisabled' : 'double'} />
        <View style={styles.cardTitleLine}>
          <Text maxFontSizeMultiplier={fontScale.body} style={[styles.cardTitle, usedUp && styles.textDisabled]}>
            Double week
          </Text>
          <InfoButton title="Double weeks" body={PICK_DOUBLE_WEEK_INFO} style={styles.info} />
        </View>
        <Text
          maxFontSizeMultiplier={fontScale.body}
          style={[styles.cardCount, usedUp && styles.textDisabled]}
          accessibilityLabel={countSpoken}
        >
          {count}
        </Text>
        <Switch
          value={on}
          onValueChange={onToggle}
          disabled={locked}
          trackColor={{ false: colors.borderStrong, true: colors.double }}
          ios_backgroundColor={colors.borderStrong}
          thumbColor={colors.surfaceRaised}
          accessibilityLabel={`Double week, Gameweek ${gameweek}, ${countSpoken}`}
          accessibilityHint={usedUp ? 'All your double weeks are used' : undefined}
          style={usedUp && styles.switchUsedUp}
        />
      </View>
      {hint ? (
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.cardHint}>
          {hint}
        </Text>
      ) : null}

      {/* With both picks made, choose which one a new selection replaces */}
      {doubleOn && weekPicks.length === 2 ? (
        <View style={styles.chips}>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.chipsLabel}>
            Change
          </Text>
          {weekPicks.map((p) => {
            const started = fixtureStarted(p.fixture_id);
            const active = target?.id === p.id;
            const name = teamsById[p.team_id]?.name ?? '';
            return (
              <Pressable
                key={p.id}
                disabled={started}
                onPress={() => onSetEditPick(p.id)}
                accessibilityRole="button"
                accessibilityLabel={started ? `${name}, kicked off` : `Change ${name}`}
                accessibilityState={{ selected: active, disabled: started }}
                hitSlop={CHIP_SLOP}
                style={({ pressed }) => [styles.chip, active && !started && styles.chipActive, pressed && !active && styles.chipPressed]}
              >
                <Text
                  numberOfLines={1}
                  maxFontSizeMultiplier={fontScale.body}
                  style={[styles.chipText, active && !started && styles.chipTextActive, started && styles.chipTextDisabled]}
                >
                  {name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type, elevation }) => {
  const p = layout.pool;
  return {
    title: { ...type.title2, color: colors.textPrimary },
    subtitle: { ...type.subhead, color: colors.textSecondary, marginTop: space.xs },
    subtitleLocked: { color: colors.warningText },
    stepper: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: p.stepperRow,
      marginTop: space.lg,
      marginBottom: space.lg,
    },
    stepperCentre: { flex: 1, alignItems: 'center' },
    stepperTitle: { ...type.headline, ...tabular, color: colors.textPrimary },
    stepperCaption: { ...type.caption, color: colors.textSecondary },
    group: { marginBottom: space.xxl },

    // Match row
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: p.fixtureRow,
      padding: space.xs,
    },
    rowStacked: { flexDirection: 'column', alignItems: 'stretch', paddingVertical: space.sm },
    divider: {
      position: 'absolute',
      left: space.lg,
      right: 0,
      bottom: 0,
      height: StyleSheet.hairlineWidth,
      backgroundColor: colors.border,
    },
    centre: { width: p.fixtureCentre, alignItems: 'center', justifyContent: 'center' },
    centreStacked: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.sm, paddingBottom: space.xs },
    kickoff: { ...type.subhead, ...tabular, color: colors.textSecondary },
    liveLine: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
    liveText: { ...type.caption, color: colors.accentText },
    score: { ...type.headline, ...tabular, color: colors.textPrimary },
    centreCaption: { ...type.caption, color: colors.textSecondary },

    // Team cell
    cell: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.sm,
      minHeight: p.fixtureCell,
      padding: space.sm,
      borderRadius: radius.md,
      borderWidth: p.cellBorder,
      borderColor: 'transparent',
      minWidth: 0,
    },
    cellSelected: { backgroundColor: colors.brandSubtle, borderColor: colors.brandText },
    // Your pick in any gameweek: a green outline, lighter than Selected (no
    // fill), so it's easy to spot while scrolling (Michael, 2026-12-18).
    // Always win-green, even inside a league's own colour theme.
    cellPicked: { borderColor: colors.winText },
    cellPressed: { backgroundColor: colors.pressed },
    cellText: { flex: 1, minWidth: 0 },
    cellTextAway: { alignItems: 'flex-end' },
    cellName: { ...type.subheadStrong },
    right: { textAlign: 'right' },
    line2: { flexDirection: 'row', alignItems: 'center', gap: space.xxs },
    line2Away: { justifyContent: 'flex-end' },
    line2Text: type.caption,
    line2Strong: type.captionStrong,

    // Double-week card
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      padding: space.lg,
      marginBottom: space.lg,
      ...elevation.flat,
    },
    cardOn: { backgroundColor: colors.doubleSubtle, borderWidth: 0 },
    cardRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    cardTitleLine: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center' },
    // The 44pt hit area overlaps the card padding instead of growing the card.
    info: { marginVertical: -space.md, marginLeft: -space.xs },
    cardTitle: { ...type.headline, color: colors.textPrimary, flexShrink: 1 },
    cardCount: { ...type.subheadStrong, ...tabular, color: colors.textSecondary },
    cardHint: { ...type.subhead, color: colors.textSecondary, marginTop: space.sm },
    textDisabled: { color: colors.textDisabled },
    switchUsedUp: { opacity: opacity.disabledImage },
    removeRow: { alignItems: 'center', marginBottom: space.sm },
    stepperTight: { marginBottom: space.xs },
    chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm, marginTop: space.md },
    chipsLabel: { ...type.footnoteStrong, color: colors.textSecondary },
    chip: {
      minHeight: p.choiceChip,
      justifyContent: 'center',
      paddingHorizontal: space.md,
      borderRadius: radius.full,
      // On the blue double-week card: raised, not near-black, in dark mode.
      backgroundColor: colors.fillMuted,
      maxWidth: '100%',
    },
    chipActive: { backgroundColor: colors.brandSubtle },
    chipPressed: { backgroundColor: colors.borderStrong },
    chipText: { ...type.subhead, color: colors.textSecondary },
    chipTextActive: { ...type.subheadStrong, color: colors.brandText },
    chipTextDisabled: { color: colors.textDisabled },
  };
});
