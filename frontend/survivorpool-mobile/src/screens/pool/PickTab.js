// Pool screen, Pick tab (internal-docs/design/specs/screens/make-pick.md).
// A list of matches grouped by day, home team left, away team right; each
// team is one tap target. Matches that have kicked off move to a "Kicked
// off" group at the bottom. The sticky confirm bar lives in
// PoolDetailScreen, outside the scroll view.
//
// Every rule about what can be picked is today's, unchanged: the
// times-per-team limit, no changes after your pick's match kicks off, a
// second double-week pick must come from a different match, and future
// gameweeks are pickable. The double-week card keeps today's behaviour
// (no confirmation, Undo toast), restyled.
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Icon from '../../components/Icon';
import IconButton from '../../components/IconButton';
import ListGroup from '../../components/ListGroup';
import LiveDot from '../../components/LiveDot';
import { TeamCrest } from '../../components/TeamLabel';
import { useTheme, makeStyles, fontScale, tabular } from '../../theme';
import { formatDayHeader, formatDayTimeLong, formatScore, formatShortDate, formatTime, plural } from '../../utils/format';
import { firstKickoff, fixtureState, groupFixturesByDay, hasKickedOff, versusSpoken } from '../../utils/pool';

const LAST_GAMEWEEK = 38; // today's upper limit for the stepper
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
  onActivateDoubleWeek,
  onDeactivateDoubleWeek,
  onViewTable,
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

  // ---- Today's pick rules, unchanged ----
  const usedTeamIds = userPicks.map((p) => p.team_id);
  const weekPicks = weekPicksFor(gameweek);
  // The pick a selection would replace (null = adding a new pick).
  // Editing is locked once that pick's match has started.
  const existingPick = getEditTarget(gameweek);
  const currentPickStarted = existingPick ? fixtureStarted(existingPick.fixture_id) : false;
  // Adding a second pick: it must come from a different match.
  const takenFixtureIds = existingPick ? [] : weekPicks.map((p) => p.fixture_id);

  const cellFor = (teamId, fixture, kickedOffGroup) => {
    const team = teamsById[teamId] ?? { id: teamId, name: nameOf(teamId) };
    const isSelected = selectedTeam === teamId;
    const usedCount = usedTeamIds.filter((id) => id === teamId).length;
    const isMaxed = usedCount >= limit;
    const isUserPick = weekPicks.some((p) => p.team_id === teamId);
    const matchStarted = hasKickedOff(fixture, now);
    const sameMatch = takenFixtureIds.includes(fixture.id);
    const blocked = isMaxed || matchStarted || (currentPickStarted && !isUserPick) || isUserPick || sameMatch;
    // While saving, nothing is pressable, but nothing greys out either.
    const disabled = blocked || saving;

    // Line 2 (make-pick.md 2.3.D)
    let line2 = null;
    let spokenState = null;
    if (isUserPick) {
      line2 = { text: 'Your pick', tone: 'pick' };
      spokenState = 'your pick';
    } else if (kickedOffGroup) {
      spokenState = 'not available, kicked off';
    } else if (isSelected) {
      line2 = { text: 'Selected', tone: 'selected' };
      spokenState = 'selected';
    } else if (isMaxed) {
      line2 = { text: 'None left', tone: 'muted' };
      spokenState = 'not available, none left';
    } else if (sameMatch) {
      line2 = { text: 'Same match', tone: 'muted' };
      spokenState = 'not available, same match as your first pick';
    } else if (currentPickStarted) {
      spokenState = 'not available';
    } else if (usedCount > 0) {
      line2 = { text: `${limit - usedCount} left`, tone: 'default' };
    }

    const left = Math.max(0, limit - usedCount);
    const label = [
      team.name,
      versusSpoken(fixture, teamId, nameOf),
      formatDayTimeLong(fixture.kickoff_time),
      !isMaxed && !isUserPick ? `${plural(left, 'pick', 'picks')} left` : null,
      spokenState,
    ]
      .filter(Boolean)
      .join(', ');

    return {
      team,
      line2,
      selected: isSelected,
      // Your own pick is not pressable (as today) but doesn't look disabled.
      disabled,
      looksDisabled: blocked && !isUserPick && !isSelected,
      onPress: () => onSelectTeam(isSelected ? null : teamId),
      label,
    };
  };

  const { days, kickedOff } = groupFixturesByDay(fixtures, gameweek, now, nameOf);
  const noFixtures = days.length === 0 && kickedOff.length === 0;
  const missed = !noFixtures && days.length === 0 && !weekPicks.some((p) => p.team_id);
  const start = firstKickoff(fixtures, gameweek);
  const caption = gameweek === currentGameweek ? 'This gameweek' : start ? `Starts ${formatShortDate(start)}` : null;

  const renderRow = (fixture, kickedOffGroup) => (
    <FixtureRow
      key={fixture.id}
      fixture={fixture}
      home={cellFor(fixture.home_team_id, fixture, kickedOffGroup)}
      away={cellFor(fixture.away_team_id, fixture, kickedOffGroup)}
      nameOf={nameOf}
      stacked={stacked}
      now={now}
    />
  );

  return (
    <>
      {/* A. Heading */}
      <Text accessibilityRole="header" maxFontSizeMultiplier={fontScale.body} style={styles.title}>
        Pick a team
      </Text>
      <Text maxFontSizeMultiplier={fontScale.body} style={styles.subtitle}>
        You can pick each team up to {plural(limit, 'time', 'times')}.
      </Text>

      {/* B. Gameweek stepper */}
      <View style={styles.stepper}>
        <IconButton
          icon="back"
          label="Previous gameweek"
          disabled={gameweek <= currentGameweek}
          onPress={() => onChangeGameweek(Math.max(currentGameweek, gameweek - 1))}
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
          disabled={gameweek >= LAST_GAMEWEEK}
          onPress={() => onChangeGameweek(Math.min(LAST_GAMEWEEK, gameweek + 1))}
        />
      </View>

      {/* C. Double-week card (points pools with an allowance) */}
      {pool?.has_lives === false && doubleWeeks.allowance > 0 ? (
        <DoubleWeekCard
          gameweek={gameweek}
          doubleWeeks={doubleWeeks}
          doubleOn={isDoubleWeekOn(gameweek)}
          open={gameweekOpen(gameweek)}
          weekPicks={weekPicks}
          target={existingPick}
          teamsById={teamsById}
          fixtureStarted={fixtureStarted}
          onSetEditPick={onSetEditPick}
          onActivate={onActivateDoubleWeek}
          onDeactivate={onDeactivateDoubleWeek}
        />
      ) : null}

      {/* E. Locked notice */}
      {existingPick && currentPickStarted ? (
        <View style={styles.notice} accessible>
          <Icon name="locked" size="sm" color="textSecondary" />
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.noticeText}>
            Your pick for Gameweek {gameweek} has kicked off, so it can’t be changed.
          </Text>
        </View>
      ) : null}

      {/* D. Fixture list */}
      {noFixtures ? (
        <ListGroup>
          <EmptyState
            variant="inline"
            icon="deadline"
            title={`Gameweek ${gameweek} isn’t scheduled yet`}
            body="Matches appear here once the fixtures are confirmed."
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
          {day.fixtures.map((f) => renderRow(f, false))}
        </ListGroup>
      ))}
      {kickedOff.length ? (
        <ListGroup header="Kicked off" style={styles.group}>
          {kickedOff.map((f) => renderRow(f, true))}
        </ListGroup>
      ) : null}
    </>
  );
}

// ---------------------------------------------------------------------------
// Match row: | home cell | centre 64 | away cell |

function FixtureRow({ fixture, home, away, nameOf, stacked, now, divider = true }) {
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
          <Text maxFontSizeMultiplier={fontScale.compact} style={styles.liveText}>
            Live
          </Text>
        </View>
        {score ? (
          <Text maxFontSizeMultiplier={fontScale.compact} style={styles.score}>
            {score}
          </Text>
        ) : null}
      </>
    );
    centreLabel = `Live${hasScore ? `, ${nameOf(fixture.home_team_id)} ${fixture.home_goals}, ${nameOf(fixture.away_team_id)} ${fixture.away_goals}` : ''}`;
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

function TeamCell({ team, line2, selected, disabled, looksDisabled, onPress, label, side }) {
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
// Double-week card (make-pick.md 2.3.C): today's behaviour, restyled.

function DoubleWeekCard({ gameweek, doubleWeeks, doubleOn, open, weekPicks, target, teamsById, fixtureStarted, onSetEditPick, onActivate, onDeactivate }) {
  const styles = useStyles();
  if (!doubleOn && !open) return null;

  const left = doubleWeeks.remaining;
  let title;
  let subtitle = null;
  let action = null;
  if (doubleOn) {
    title = 'Double week on';
    subtitle = weekPicks.length < 2 ? 'Pick a second team from a different match.' : 'Both picks count this gameweek.';
    if (open) action = { label: 'Turn off', onPress: onDeactivate };
  } else if (left > 0) {
    title = 'Double week';
    subtitle = `Pick two teams this gameweek. ${left} of ${doubleWeeks.allowance} left.`;
    action = { label: 'Play', onPress: onActivate };
  } else {
    title = `Double weeks used (${doubleWeeks.used} of ${doubleWeeks.allowance})`;
  }

  return (
    <View style={[styles.card, doubleOn && styles.cardOn]}>
      <View style={styles.cardRow}>
        <Icon name="doubleWeek" size="md" weight={doubleOn ? 'fill' : 'regular'} color="double" />
        <View style={styles.cardText} accessible accessibilityLabel={[title, subtitle].filter(Boolean).join('. ')}>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.cardTitle}>
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={2} maxFontSizeMultiplier={fontScale.body} style={styles.cardSubtitle}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {action ? (
          <Button
            label={action.label}
            variant="secondary"
            size="small"
            onPress={action.onPress}
            accessibilityLabel={`${action.label === 'Play' ? 'Play a double week' : 'Turn off the double week'}, Gameweek ${gameweek}`}
          />
        ) : null}
      </View>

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
                  {started ? `${name}, kicked off` : name}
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
    notice: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      paddingVertical: space.md,
      paddingHorizontal: space.lg,
      marginBottom: space.lg,
      ...elevation.flat,
    },
    noticeText: { ...type.subhead, color: colors.textPrimary, flex: 1 },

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
    cardText: { flex: 1, minWidth: 0 },
    cardTitle: { ...type.headline, color: colors.textPrimary },
    cardSubtitle: { ...type.subhead, color: colors.textSecondary },
    chips: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm, marginTop: space.md },
    chipsLabel: { ...type.footnoteStrong, color: colors.textSecondary },
    chip: {
      minHeight: p.choiceChip,
      justifyContent: 'center',
      paddingHorizontal: space.md,
      borderRadius: radius.full,
      backgroundColor: colors.surfaceSunken,
      maxWidth: '100%',
    },
    chipActive: { backgroundColor: colors.brandSubtle },
    chipPressed: { backgroundColor: colors.borderStrong },
    chipText: { ...type.subhead, color: colors.textSecondary },
    chipTextActive: { ...type.subheadStrong, color: colors.brandText },
    chipTextDisabled: { color: colors.textDisabled },
  };
});
