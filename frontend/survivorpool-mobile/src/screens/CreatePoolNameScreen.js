// Create Pool, step 3: Name your pool (create-pool.md 7).
// A name field and the rules as a summary, with "Adjust rules" turning the
// adjustable ones into steppers. Creates the pool, then hands over to the
// success screen on the New pool tab.
import { useEffect, useState } from 'react';
import StepLayout from '../components/StepLayout';
import TextField from '../components/TextField';
import ListGroup from '../components/ListGroup';
import ListRow from '../components/ListRow';
import StepperRow from '../components/StepperRow';
import Button from '../components/Button';
import { toast } from '../components/feedback/toast';
import apiService from '../api/apiService';
import { createPoolDraft, useCreatePoolDraft } from '../context/createPoolDraft';
import {
  DOUBLE_WEEKS_MAX,
  LIVES_MAX,
  LIVES_MIN,
  buildCreatePoolRequest,
  doubleWeeksSummary,
  DOUBLE_WEEKS_INFO,
  LIVES_INFO,
  TIMES_PER_TEAM_INFO,
  livesSummary,
  seasonStarted,
  timesPerTeamHelper,
  timesPerTeamRange,
  timesPerTeamSummary,
} from '../utils/createPool';
import { makeStyles } from '../theme';

const NAME_REQUIRED = 'Give your pool a name.';

export default function CreatePoolNameScreen({ route, navigation }) {
  const { userId } = route.params ?? {};
  const styles = useStyles();
  const draft = useCreatePoolDraft();
  const [nameError, setNameError] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [creating, setCreating] = useState(false);

  const { hasLives, name, totalLives, maxPicks, doubleWeeks, minPicks, pickLimits } = draft;
  const { max: maxPicksCeiling } = timesPerTeamRange(pickLimits);
  const started = seasonStarted(pickLimits);
  const canCreate = name.trim().length > 0 && Boolean(draft.competition);

  // No swipe-back while the pool is being created.
  useEffect(() => {
    navigation.setOptions({ gestureEnabled: !creating });
  }, [navigation, creating]);

  const handleCreate = async () => {
    if (!name.trim()) {
      setNameError(NAME_REQUIRED);
      return;
    }
    if (!canCreate || creating) return;

    setCreating(true);
    try {
      const newPool = await apiService.createPool(
        buildCreatePoolRequest({
          name,
          competitionId: draft.competition.id,
          hasLives,
          totalLives,
          maxPicks,
          doubleWeeks,
          userId,
        })
      );
      const code = newPool.session_code || newPool.sessionCode || newPool.code;
      const created = { id: newPool.id, name: newPool.name || name, code };
      createPoolDraft.reset();
      // Success lives on the New pool tab: pop the flow and show it there.
      navigation.popTo('Main', { userId, screen: 'JoinCreate', params: { userId, created } });
    } catch (error) {
      toast.error("Couldn't create the pool", { error });
      setCreating(false);
    }
  };

  const timesTitle = 'Picks per team'; // shortened from "Times each team can be picked" (Michael, 2026-12-16)
  const doubleWeeksNote = started ? 'The season has started, so double weeks are off unless you add them.' : undefined;

  const rows = hasLives
    ? [
        expanded ? (
          <StepperRow
            key="lives"
            title="Lives"
            helper="1 to 5."
            info={{ body: LIVES_INFO }}
            value={totalLives}
            min={LIVES_MIN}
            max={LIVES_MAX}
            onChange={createPoolDraft.setTotalLives}
            decreaseLabel="Fewer lives"
            increaseLabel="More lives"
            disabled={creating}
          />
        ) : (
          <ListRow key="lives" icon="survivor" iconColor="lives" title={livesSummary(totalLives)} />
        ),
        expanded ? (
          <StepperRow
            key="times"
            title={timesTitle}
            helper={timesPerTeamHelper(minPicks)}
            info={{ body: TIMES_PER_TEAM_INFO }}
            value={maxPicks}
            min={minPicks}
            max={maxPicksCeiling}
            onChange={createPoolDraft.setMaxPicks}
            decreaseLabel="Fewer times per team"
            increaseLabel="More times per team"
            disabled={creating}
          />
        ) : (
          <ListRow key="times" icon="timesPerTeam" title={timesPerTeamSummary(maxPicks)} />
        ),
        <ListRow key="loss" icon="missed" iconColor="textSecondary" title="A loss or a missed week costs a life." />,
        <ListRow key="join" icon="players" title="Anyone with the invite code can join" />,
      ]
    : [
        <ListRow key="points" icon="points" title="3 for a win, 1 for a draw" />,
        expanded ? (
          <StepperRow
            key="times"
            title={timesTitle}
            helper={timesPerTeamHelper(minPicks)}
            info={{ body: TIMES_PER_TEAM_INFO }}
            value={maxPicks}
            min={minPicks}
            max={maxPicksCeiling}
            onChange={createPoolDraft.setMaxPicks}
            decreaseLabel="Fewer times per team"
            increaseLabel="More times per team"
            disabled={creating}
          />
        ) : (
          <ListRow key="times" icon="timesPerTeam" title={timesPerTeamSummary(maxPicks)} />
        ),
        expanded ? (
          <StepperRow
            key="double"
            title="Double weeks"
            helper="Pick two teams in one week."
            info={{ body: DOUBLE_WEEKS_INFO }}
            note={doubleWeeksNote}
            value={doubleWeeks}
            min={0}
            max={DOUBLE_WEEKS_MAX}
            onChange={createPoolDraft.setDoubleWeeks}
            decreaseLabel="Fewer double weeks"
            increaseLabel="More double weeks"
            disabled={creating}
          />
        ) : (
          <ListRow
            key="double"
            icon="doubleWeek"
            iconColor={doubleWeeks > 0 ? 'double' : 'textTertiary'}
            title={doubleWeeksSummary(doubleWeeks)}
          />
        ),
        <ListRow key="join" icon="players" title="Anyone with the invite code can join" />,
      ];

  return (
    <StepLayout
      step={3}
      total={3}
      title="Name your pool"
      onBack={() => navigation.goBack()}
      backDisabled={creating}
      bottom={<Button label="Create pool" onPress={handleCreate} disabled={!canCreate} loading={creating} />}
    >
      <TextField
        label="Pool name"
        placeholder="Office league"
        helper="Everyone in the pool sees this name."
        error={nameError}
        value={name}
        editable={!creating}
        autoFocus
        autoCapitalize="sentences"
        returnKeyType="done"
        onChangeText={(text) => {
          createPoolDraft.setName(text);
          setNameError(null);
        }}
        onBlur={() => {
          if (!name.trim()) setNameError(NAME_REQUIRED);
        }}
      />

      <ListGroup
        style={styles.rules}
        header="Rules"
        headerTrailing={
          <Button
            variant="text"
            size="small"
            label={expanded ? 'Done' : 'Adjust rules'}
            disabled={creating}
            onPress={() => setExpanded((v) => !v)}
          />
        }
      >
        {rows}
      </ListGroup>
    </StepLayout>
  );
}

const useStyles = makeStyles(({ space }) => ({
  rules: { marginTop: space.xxl },
}));
