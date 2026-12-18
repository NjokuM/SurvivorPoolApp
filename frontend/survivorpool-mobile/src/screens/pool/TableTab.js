// Pool screen, Table tab (internal-docs/design/specs/screens/table.md 2 to 4
// and 10). Players and Teams via SegmentedControl, rows on the shared
// TableRow grid.
//
// Players: the backend `rank` is shown, not the list position. Shared
// ranks show "=1" on every row that shares them. Survivor pools add the
// lives column and move players who are out to their own "Out" group.
// Teams: a plain position 1 to 20 in the backend's order, never "=".
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import { useConfirmSheet } from '../../components/feedback/ConfirmSheetProvider';
import LiveDot from '../../components/LiveDot';
import ListGroup from '../../components/ListGroup';
import SegmentedControl from '../../components/SegmentedControl';
import TableRow, { TableHeader } from '../../components/TableRow';
import { makeStyles, fontScale, useTheme } from '../../theme';
import { plural } from '../../utils/format';
import { isOut, isSharedRank, recordFor, tableStartsTitle, withLiveRecord } from '../../utils/pool';

const SEGMENTS = [
  { key: 'players', label: 'Players' },
  { key: 'teams', label: 'Teams' },
];

// Behind "How the table works" under each table (Michael, 2026-12-17:
// explanations go in a sheet, not paragraphs under the list).
const FOOTNOTE = {
  points: 'Ranked by points. Tie breaker: goal difference, then goals scored. A missed week counts as a loss.',
  survivor: 'Ranked by lives left, then points. Tie breaker: goal difference, then goals scored. A missed week costs a life.',
  teams: 'Points players have scored with each team. Tie breaker: goal difference, then times picked.',
};

export default function TableTab({
  pool,
  userId,
  view,
  onChangeView,
  leaderboard,
  liveLeaderboard,
  liveTeamLeaderboard,
  playerMovement,
  teamMovement,
  allPoolPicks,
  teamLeaderboard,
  teamBoardFailed,
  onRetry,
  onOpenPlayer,
  onOpenTeam,
}) {
  const styles = useStyles();
  const survivor = pool?.has_lives !== false;
  // Live or official table while picks are being played, like the Premier
  // League app's live table toggle (Michael, 2026-12-16). Live by default.
  const [liveView, setLiveView] = useState(true);
  const liveAvailable = view === 'players' ? !!liveLeaderboard : !!liveTeamLeaderboard;
  const showLive = liveAvailable && liveView;

  return (
    <>
      <SegmentedControl segments={SEGMENTS} value={view} onChange={onChangeView} />
      {liveAvailable ? <LiveToggle on={liveView} onChange={setLiveView} styles={styles} /> : null}
      {view === 'players' ? (
        <PlayersTable
          survivor={survivor}
          startGameweek={pool?.start_gameweek}
          userId={userId}
          leaderboard={showLive ? liveLeaderboard : leaderboard}
          live={showLive}
          hideCount={liveAvailable}
          movementOf={playerMovement}
          allPoolPicks={allPoolPicks}
          onOpenPlayer={onOpenPlayer}
          styles={styles}
        />
      ) : (
        <TeamsTable
          teamLeaderboard={showLive ? liveTeamLeaderboard : teamLeaderboard}
          hideCount={liveAvailable}
          movementOf={teamMovement}
          failed={teamBoardFailed}
          onRetry={onRetry}
          onOpenTeam={onOpenTeam}
          styles={styles}
        />
      )}
    </>
  );
}

function PlayersTable({ survivor, startGameweek, userId, leaderboard, live, hideCount, movementOf, allPoolPicks, onOpenPlayer, styles }) {
  const variant = survivor ? 'survivor' : 'points';
  const anyResults = allPoolPicks.some((p) => p.result);

  const movementSlot = !!movementOf && leaderboard.some((e) => movementOf(e) !== 0);
  const row = (entry) => {
    // Live view: picks being played count in P / W / D / L too.
    const record = withLiveRecord(
      recordFor(allPoolPicks.filter((p) => p.user_id === entry.user_id)),
      live ? entry.liveRecord : null
    );
    const out = isOut(entry, survivor);
    const shared = isSharedRank(leaderboard, entry);
    return (
      <TableRow
        key={entry.user_id}
        variant={variant}
        rank={entry.rank}
        shared={shared}
        name={entry.username}
        you={entry.user_id === userId}
        out={out}
        played={record.played}
        won={record.won}
        drawn={record.drawn}
        lost={record.lost}
        goalDifference={entry.goal_difference}
        points={entry.total_points || 0}
        lives={entry.lives_left || 0}
        movement={movementOf ? movementOf(entry) : 0}
        movementSlot={movementSlot}
        onPress={() => onOpenPlayer(entry, { record, shared })}
        accessibilityHint="Opens picks."
      />
    );
  };

  const stillIn = survivor ? leaderboard.filter((e) => !isOut(e, true)) : leaderboard;
  const outPlayers = survivor ? leaderboard.filter((e) => isOut(e, true)) : [];

  return (
    <>
      {hideCount ? null : <Count text={plural(leaderboard.length, 'player', 'players')} styles={styles} />}
      <ListGroup>
        {/* Column headings only once there's something under them. */}
        {anyResults ? <TableHeader variant={variant} movementSlot={movementSlot} divider={false} /> : null}
        {anyResults ? (
          stillIn.map(row)
        ) : (
          <EmptyState
            variant="inline"
            icon="table"
            duotoneColor="brand"
            title={tableStartsTitle(startGameweek)}
            body="Everyone is level until the first results come in."
          />
        )}
      </ListGroup>
      {anyResults && outPlayers.length ? (
        <ListGroup header="Out" style={styles.outGroup}>
          {outPlayers.map(row)}
        </ListGroup>
      ) : null}
      <Footnote text={survivor ? FOOTNOTE.survivor : FOOTNOTE.points} styles={styles} />
    </>
  );
}

function TeamsTable({ teamLeaderboard, hideCount, movementOf, failed, onRetry, onOpenTeam, styles }) {
  const anyPicked = teamLeaderboard.some((t) => t.times_picked > 0);
  const moved = (team, index) => (movementOf && team.times_picked ? movementOf(team.team_id, index + 1) : 0);
  const movementSlot = teamLeaderboard.some((t, i) => moved(t, i) !== 0);

  let content;
  if (failed) {
    content = <EmptyState variant="error" inline title="Couldn’t load the teams" onRetry={onRetry} />;
  } else if (!anyPicked) {
    content = (
      <EmptyState
        variant="inline"
        icon="table"
        duotoneColor="brand"
        title="No teams picked yet"
        body="Teams appear here once players have picked them."
      />
    );
  }

  return (
    <>
      {hideCount ? null : <Count text={failed ? '' : plural(teamLeaderboard.length, 'team', 'teams')} styles={styles} />}
      <ListGroup>
        <TableHeader variant="teams" movementSlot={movementSlot} divider={false} />
        {content ??
          teamLeaderboard.map((team, index) => {
            const notPicked = !team.times_picked;
            return (
              <TableRow
                key={team.team_id}
                variant="teams"
                rank={index + 1}
                team={{ id: team.team_id, name: team.team_name, short_name: team.short_name, logo: team.logo }}
                played={team.wins + team.draws + team.losses}
                won={team.wins}
                drawn={team.draws}
                lost={team.losses}
                goalDifference={team.goal_difference}
                points={team.total_points}
                notPicked={notPicked}
                movement={moved(team, index)}
                movementSlot={movementSlot}
                onPress={notPicked ? undefined : () => onOpenTeam(team)}
                accessibilityHint={notPicked ? undefined : 'Opens who picked them.'}
              />
            );
          })}
      </ListGroup>
      {content ? null : <Footnote text={FOOTNOTE.teams} styles={styles} />}
    </>
  );
}

// "Live table" switch, shown only while picks are being played.
function LiveToggle({ on, onChange, styles }) {
  const { colors } = useTheme();
  return (
    <View style={styles.liveLine}>
      <LiveDot animated={on} />
      <View style={styles.liveTextWrap}>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.liveText}>
          Live table
        </Text>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.liveCaption}>
          {on ? 'Including the matches being played' : 'Finished matches only'}
        </Text>
      </View>
      <Switch
        value={on}
        onValueChange={onChange}
        trackColor={{ false: colors.borderStrong, true: colors.live }}
        ios_backgroundColor={colors.borderStrong}
        thumbColor={colors.surfaceRaised}
        accessibilityLabel="Live table"
        accessibilityHint="Includes the matches being played in the table"
      />
    </View>
  );
}

function Count({ text, styles }) {
  return (
    <Text maxFontSizeMultiplier={fontScale.body} style={styles.count}>
      {text}
    </Text>
  );
}

function Footnote({ text, styles }) {
  const confirm = useConfirmSheet();
  return (
    <Button
      variant="text"
      size="small"
      icon="note"
      label="How the table works"
      onPress={() => confirm({ variant: 'info', title: 'How the table works', body: text })}
      style={styles.footnote}
    />
  );
}

const useStyles = makeStyles(({ colors, space, type }) => ({
  count: {
    ...type.footnote,
    color: colors.textSecondary,
    paddingHorizontal: space.lg,
    marginTop: space.lg,
    marginBottom: space.sm,
    minHeight: type.footnote.lineHeight,
  },
  liveLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
    marginTop: space.lg,
    marginBottom: space.sm,
  },
  liveTextWrap: { flex: 1, minWidth: 0 },
  liveText: { ...type.footnoteStrong, color: colors.liveText },
  liveCaption: { ...type.caption, color: colors.textSecondary },
  outGroup: { marginTop: space.lg },
  footnote: { alignSelf: 'flex-start', marginTop: space.sm, marginLeft: space.sm },
}));
