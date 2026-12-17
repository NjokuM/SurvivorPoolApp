// Admin: edit a member's picks. Opened from Info > Members by the pool admin.
// Built from the Pick tab's parts (Michael, 2026-12-17): the gameweek
// stepper, the match list grouped by day, the double-week switch and a
// sticky save bar. The long explanations sit behind "i" buttons.
//
// Admin rules (admin_routes.py): deadlines and the times-per-team limit
// don't apply; saving replaces that gameweek's picks and recomputes all of
// the member's results without notifying anyone. A double week (points
// pools) is two different teams, from the same match if wanted.
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Switch, Text, View, useWindowDimensions } from 'react-native';
import apiService from '../api/apiService';
import { describeError } from '../api/errors';
import BottomBar from '../components/BottomBar';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import IconButton from '../components/IconButton';
import InfoButton from '../components/InfoButton';
import ListGroup from '../components/ListGroup';
import ScreenHeader from '../components/ScreenHeader';
import StepperRow from '../components/StepperRow';
import { toast } from '../components/feedback/toast';
import usePoolLeague from '../hooks/usePoolLeague';
import { LeagueThemeProvider, useTheme, makeStyles, fontScale, tabular, opacity } from '../theme';
import { adminPicksFor, canUseDoubleWeek, picksNeeded, saveLabel } from '../utils/adminPicks';
import { formatDayHeader, formatDayTimeLong, plural } from '../utils/format';
import { groupFixturesByDay, toggleDoubleSelection, versusSpoken } from '../utils/pool';
import { FixtureRow } from './pool/PickTab';

// Matches the backend's per-member cap (app.services.double_weeks)
const MAX_MEMBER_DOUBLE_WEEKS = 10;

const editingInfo = (name) =>
  `Deadlines and the times-per-team limit don’t apply here, so you can set a pick for any gameweek, including ones already played.\n\nSaving replaces ${name}’s picks for that gameweek. All of ${name}’s results are then worked out again from the start, not just that week. ${name} isn’t sent a notification about it.`;

const allowanceInfo = (name) =>
  `Give ${name} their own number of double weeks, for example one extra for each gameweek they missed by joining late. Use the pool default to go back to the pool’s number.`;

const DOUBLE_WEEK_INFO =
  'A double week counts two picks in one gameweek. Both teams’ results score. Turning it on here uses one of the member’s double weeks.';

function AdminEditPicks({ route, navigation }) {
  const { poolId, targetUserId, targetUsername } = route.params;
  const styles = useStyles();
  const { colors, layout } = useTheme();
  const { fontScale: scale } = useWindowDimensions();
  const stacked = scale > layout.table.stackAbove;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pool, setPool] = useState(null);
  const [teams, setTeams] = useState([]);
  const [fixtures, setFixtures] = useState([]);
  const [targetPicks, setTargetPicks] = useState([]);
  const [gameweek, setGameweek] = useState(null);
  const [selection, setSelection] = useState([]);
  const [double, setDouble] = useState(false);
  // { allowance, used, is_custom } - points pools only
  const [memberDoubleWeeks, setMemberDoubleWeeks] = useState(null);
  const [loadError, setLoadError] = useState(null);

  const loadDoubleWeeks = useCallback(
    () =>
      apiService
        .getMemberDoubleWeeks(poolId)
        .then((members) => setMemberDoubleWeeks(members.find((m) => m.user_id === targetUserId) || null))
        .catch((error) => console.error('Error loading double weeks:', error)),
    [poolId, targetUserId]
  );

  const loadData = useCallback(async () => {
    try {
      // getHomeScreenData takes any member's id: with the target member's
      // it returns their picks for this pool.
      const data = await apiService.getHomeScreenData(targetUserId, poolId);
      setLoadError(null);
      setPool(data.pool);
      setTeams(data.teams);
      setFixtures(data.fixtures);
      setTargetPicks(data.userPicks);
      if (data.pool?.has_lives === false) loadDoubleWeeks();

      setGameweek((current) => {
        if (current) return current;
        const pickedGws = new Set(data.userPicks.map((p) => p.gameweek));
        const allGws = [...new Set(data.fixtures.map((f) => f.gameweek))].sort((a, b) => a - b);
        const firstMissing = allGws.find((gw) => gw < (data.currentGameweek ?? 0) && !pickedGws.has(gw));
        return firstMissing ?? data.currentGameweek ?? allGws[0] ?? 1;
      });
    } catch (error) {
      setLoadError(describeError(error));
    } finally {
      setLoading(false);
    }
  }, [targetUserId, poolId, loadDoubleWeeks]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const weekPicks = targetPicks.filter((p) => p.gameweek === gameweek && p.team_id);
  const alreadyDouble = weekPicks.length > 1;

  // A new gameweek (or fresh picks after saving) starts from what's saved.
  useEffect(() => {
    setSelection([]);
    setDouble(alreadyDouble);
  }, [gameweek, targetPicks, alreadyDouble]);

  const teamsById = Object.fromEntries(teams.map((t) => [t.id, t]));
  const nameOf = (teamId) => teamsById[teamId]?.name || 'TBD';
  const gameweekNumbers = [...new Set(fixtures.map((f) => f.gameweek))].sort((a, b) => a - b);
  const minGw = gameweekNumbers[0] || 1;
  const maxGw = gameweekNumbers[gameweekNumbers.length - 1] || 1;
  const hasLives = pool?.has_lives !== false;
  const doubleAvailable = canUseDoubleWeek({ hasLives: pool?.has_lives, memberDoubleWeeks, alreadyDouble });
  const needed = picksNeeded(double);
  const picks = adminPicksFor(selection, fixtures, gameweek, double);

  const handleSetDoubleWeeks = async (value) => {
    try {
      setMemberDoubleWeeks(await apiService.setMemberDoubleWeeks(poolId, targetUserId, value));
    } catch (error) {
      toast.error('Couldn’t save double weeks', { error });
    }
  };

  const handleToggleDouble = (on) => {
    setDouble(on);
    if (!on) {
      setSelection((current) => current.slice(0, 1));
      return;
    }
    // The week's single saved pick starts as one of the two, so the admin
    // only adds a second team (tap it to swap it out).
    setSelection((current) => (current.length === 0 && weekPicks.length === 1 ? [weekPicks[0].team_id] : current));
  };

  const handleSelect = (teamId) => {
    setSelection((current) =>
      needed === 1 ? (current[0] === teamId ? [] : [teamId]) : toggleDoubleSelection(current, teamId, needed)
    );
  };

  const handleSubmit = async () => {
    if (!picks) return;
    setSubmitting(true);
    try {
      const result = await apiService.adminSetUserPicks(poolId, targetUserId, picks);
      const points = plural(result.total_points, 'point', 'points');
      const lives = plural(result.lives_left, 'life', 'lives');
      toast.success(picks.length > 1 ? 'Picks saved' : 'Pick saved', {
        detail: hasLives ? `${targetUsername} now has ${points} and ${lives}.` : `${targetUsername} now has ${points}.`,
      });
      await loadData();
      if (!hasLives) loadDoubleWeeks();
    } catch (error) {
      toast.error(picks.length > 1 ? 'Couldn’t save the picks' : 'Couldn’t save the pick', { error });
    } finally {
      setSubmitting(false);
    }
  };

  const header = <ScreenHeader title={targetUsername} subtitle="Edit picks" onBack={() => navigation.goBack()} />;

  if (loading) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.centred}>
          <ActivityIndicator color={colors.textSecondary} />
        </View>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.screen}>
        {header}
        <EmptyState
          variant={loadError.kind === 'offline' ? 'offline' : 'error'}
          title={`Couldn’t load ${targetUsername}’s picks`}
          body={loadError.message}
          onRetry={() => {
            setLoading(true);
            loadData();
          }}
        />
      </View>
    );
  }

  // Caption under "Gameweek N": what's saved for that week.
  const savedNames = weekPicks.map((p) => nameOf(p.team_id));
  const caption = savedNames.length === 0 ? 'No pick' : alreadyDouble ? `Double week: ${savedNames.join(' and ')}` : `Picked ${savedNames[0]}`;

  const cellFor = (teamId, fixture) => {
    const team = teamsById[teamId] ?? { id: teamId, name: nameOf(teamId) };
    const selected = selection.includes(teamId);
    const saved = weekPicks.some((p) => p.team_id === teamId);
    const line2 = selected ? { text: 'Selected', tone: 'selected' } : saved ? { text: 'Current pick', tone: 'pick' } : null;
    const label = [
      team.name,
      versusSpoken(fixture, teamId, nameOf),
      formatDayTimeLong(fixture.kickoff_time),
      saved ? 'current pick' : null,
      selected ? 'selected' : null,
    ]
      .filter(Boolean)
      .join(', ');
    return {
      team,
      line2,
      selected,
      disabled: submitting,
      looksDisabled: false,
      onPress: () => handleSelect(teamId),
      label,
    };
  };

  const { days } = groupFixturesByDay(fixtures, gameweek, new Date(), nameOf);

  const selectedNames = selection.map(nameOf);
  const barLabel = picks
    ? saveLabel(selectedNames)
    : double && selection.length === 1
      ? 'Pick one more team'
      : saveLabel(selectedNames);

  // Under the double-week switch: what to do next, only while choosing.
  const doubleHint = double
    ? selection.length === 1
      ? 'Pick a second team.'
      : selection.length === 0 && !alreadyDouble
        ? 'Pick two teams.'
        : null
    : alreadyDouble
      ? 'Saving one team replaces both picks.'
      : null;

  // Survivor pools: only the double-week parts are hidden.
  const showDouble = pool?.has_lives === false;

  return (
    <View style={styles.screen}>
      {header}
      <ScrollView style={styles.scroll} contentContainerStyle={[styles.content, selection.length > 0 && styles.contentWithBar]}>
        {/* Heading */}
        <View style={styles.titleLine}>
          <Text accessibilityRole="header" maxFontSizeMultiplier={fontScale.body} style={styles.title}>
            Set a pick
          </Text>
          <InfoButton title="Editing picks" body={editingInfo(targetUsername)} style={styles.info} />
        </View>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.subtitle}>
          Deadlines and pick limits don’t apply.
        </Text>

        {/* Gameweek stepper */}
        <View style={styles.stepper}>
          <IconButton
            icon="back"
            label="Previous gameweek"
            disabled={gameweek <= minGw || submitting}
            onPress={() => setGameweek(Math.max(minGw, gameweek - 1))}
          />
          <View style={styles.stepperCentre} accessible accessibilityLabel={`Gameweek ${gameweek}, ${caption}`}>
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.stepperTitle}>
              Gameweek {gameweek}
            </Text>
            <Text numberOfLines={1} maxFontSizeMultiplier={fontScale.body} style={styles.stepperCaption}>
              {caption}
            </Text>
          </View>
          <IconButton
            icon="forward"
            label="Next gameweek"
            color="textPrimary"
            disabled={gameweek >= maxGw || submitting}
            onPress={() => setGameweek(Math.min(maxGw, gameweek + 1))}
          />
        </View>

        {/* Double-week switch for this gameweek */}
        {showDouble ? (
          <View style={[styles.card, double && styles.cardOn]}>
            <View style={styles.cardRow}>
              <Icon
                name="doubleWeek"
                size="md"
                weight={double ? 'fill' : 'regular'}
                color={doubleAvailable ? 'double' : 'textDisabled'}
              />
              <View style={styles.cardTitleLine}>
                <Text maxFontSizeMultiplier={fontScale.body} style={[styles.cardTitle, !doubleAvailable && styles.textDisabled]}>
                  Double week
                </Text>
                <InfoButton title="Double week" body={DOUBLE_WEEK_INFO} style={styles.info} />
              </View>
              {memberDoubleWeeks ? (
                <Text
                  maxFontSizeMultiplier={fontScale.body}
                  style={[styles.cardCount, !doubleAvailable && styles.textDisabled]}
                  accessibilityLabel={`${memberDoubleWeeks.used} of ${memberDoubleWeeks.allowance} used`}
                >
                  {memberDoubleWeeks.used}/{memberDoubleWeeks.allowance}
                </Text>
              ) : null}
              <Switch
                value={double}
                onValueChange={handleToggleDouble}
                disabled={!doubleAvailable || submitting}
                trackColor={{ false: colors.borderStrong, true: colors.double }}
                ios_backgroundColor={colors.borderStrong}
                thumbColor={colors.surfaceRaised}
                accessibilityLabel={`Double week, Gameweek ${gameweek}`}
                accessibilityHint={doubleAvailable ? undefined : `${targetUsername} has no double weeks left`}
                style={!doubleAvailable && styles.switchUsedUp}
              />
            </View>
            {doubleHint ? (
              <Text maxFontSizeMultiplier={fontScale.body} style={styles.cardHint}>
                {doubleHint}
              </Text>
            ) : null}
          </View>
        ) : null}

        {/* Matches */}
        {days.length === 0 ? (
          <ListGroup style={styles.group}>
            <EmptyState
              variant="inline"
              icon="deadline"
              title={`Gameweek ${gameweek} isn’t scheduled yet`}
              body="Matches appear here once the fixtures are confirmed."
            />
          </ListGroup>
        ) : null}
        {days.map((day) => (
          <ListGroup key={day.key} header={formatDayHeader(day.date)} style={styles.group}>
            {day.fixtures.map((f) => (
              <FixtureRow
                key={f.id}
                fixture={f}
                home={cellFor(f.home_team_id, f)}
                away={cellFor(f.away_team_id, f)}
                nameOf={nameOf}
                stacked={stacked}
                now={new Date()}
              />
            ))}
          </ListGroup>
        ))}

        {/* The member's double-week allowance (points pools) */}
        {showDouble && memberDoubleWeeks ? (
          <ListGroup
            header="Double weeks"
            headerTrailing={
              memberDoubleWeeks.is_custom ? (
                <Button variant="text" size="small" label="Use pool default" onPress={() => handleSetDoubleWeeks(null)} />
              ) : null
            }
            style={styles.group}
          >
            <StepperRow
              title={`For ${targetUsername}`}
              helper={`${memberDoubleWeeks.used} used${memberDoubleWeeks.is_custom ? '' : ', the pool default'}`}
              info={{ title: 'Double weeks', body: allowanceInfo(targetUsername) }}
              value={memberDoubleWeeks.allowance}
              min={memberDoubleWeeks.used}
              max={MAX_MEMBER_DOUBLE_WEEKS}
              onChange={handleSetDoubleWeeks}
              decreaseLabel="Fewer double weeks"
              increaseLabel="More double weeks"
              divider={false}
            />
          </ListGroup>
        ) : null}
      </ScrollView>

      {selection.length > 0 ? (
        <BottomBar>
          <Button label={barLabel} onPress={handleSubmit} disabled={!picks} loading={submitting} />
        </BottomBar>
      ) : null}
    </View>
  );
}

export default function AdminEditPicksScreen(props) {
  const league = usePoolLeague(props.route.params?.competitionId ?? null);
  return (
    <LeagueThemeProvider league={league}>
      <AdminEditPicks {...props} />
    </LeagueThemeProvider>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type, elevation }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  centred: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { flex: 1 },
  content: { paddingTop: space.lg, paddingHorizontal: layout.gutter, paddingBottom: space.xxxl },
  contentWithBar: { paddingBottom: space.xxxl * 3 },
  titleLine: { flexDirection: 'row', alignItems: 'center' },
  title: { ...type.title2, color: colors.textPrimary, flexShrink: 1 },
  // The 44pt hit area overlaps the text around it instead of growing the row.
  info: { marginVertical: -space.md, marginLeft: -space.xs },
  subtitle: { ...type.subhead, color: colors.textSecondary, marginTop: space.xs },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.pool.stepperRow,
    marginTop: space.lg,
    marginBottom: space.lg,
  },
  stepperCentre: { flex: 1, alignItems: 'center', minWidth: 0 },
  stepperTitle: { ...type.headline, ...tabular, color: colors.textPrimary },
  stepperCaption: { ...type.caption, color: colors.textSecondary },
  group: { marginBottom: space.xxl },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    marginBottom: space.lg,
    ...elevation.flat,
  },
  cardOn: { backgroundColor: colors.doubleSubtle },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  cardTitleLine: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center' },
  cardTitle: { ...type.headline, color: colors.textPrimary, flexShrink: 1 },
  cardCount: { ...type.subheadStrong, ...tabular, color: colors.textSecondary },
  cardHint: { ...type.subhead, color: colors.textSecondary, marginTop: space.sm },
  textDisabled: { color: colors.textDisabled },
  switchUsedUp: { opacity: opacity.disabledImage },
}));
