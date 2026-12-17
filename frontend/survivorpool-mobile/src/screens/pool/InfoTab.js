// Pool screen, Info tab. Today's content, lightly restyled with the shared
// components (the full Info redesign is a separate piece of work). Copy
// follows voice.md C9 and C10 where a label changed.
import { Text, View } from 'react-native';
import Avatar from '../../components/Avatar';
import Button from '../../components/Button';
import IconButton from '../../components/IconButton';
import InfoButton from '../../components/InfoButton';
import ListGroup from '../../components/ListGroup';
import ListRow from '../../components/ListRow';
import Pill from '../../components/Pill';
import { makeStyles, fontScale, tabular } from '../../theme';
import { plural } from '../../utils/format';

// Behind the "i" next to Double weeks (Michael, 2026-12-17: rows stay short).
const DOUBLE_WEEKS_ADMIN_INFO =
  'A double week lets a player pick two teams in one gameweek, and both results score. Set 0 to switch them off. Weeks already played stay scored.\n\nTo give one player their own number, use the edit button next to them in Players.';

const MAX_DOUBLE_WEEKS = 5; // today's stepper limit

export default function InfoTab({
  pool,
  leaderboard,
  doubleWeeks,
  isPoolCreator,
  adminDoubleWeeks,
  onChangeAdminDoubleWeeks,
  onSaveDoubleWeeks,
  onCopyCode,
  onEditPicks,
  onLeave,
  onDelete,
}) {
  const styles = useStyles();
  const isPointsPool = pool?.has_lives === false;
  const limit = pool?.max_picks_per_team || 2;
  const savedDoubleWeeks = pool?.double_weeks ?? 0;

  return (
    <>
      <ListGroup header="Rules">
        {!isPointsPool ? (
          <ListRow icon="lives" iconColor="lives" iconWeight="fill" title="Lives each" value={String(pool?.total_lives || 3)} />
        ) : null}
        <ListRow icon="timesPerTeam" title="Picks per team" value={String(limit)} />
        {isPointsPool ? (
          <ListRow
            icon="doubleWeek"
            iconColor="double"
            title="Double weeks"
            value={pool?.double_weeks ? `${pool.double_weeks} each, ${doubleWeeks.remaining} left for you` : 'Off'}
          />
        ) : null}
        <ListRow icon="players" title="Players" value={String(leaderboard.length)} />
      </ListGroup>

      {isPoolCreator && isPointsPool && adminDoubleWeeks !== null ? (
        <ListGroup
          header="Double weeks"
          headerTrailing={<InfoButton title="Double weeks" body={DOUBLE_WEEKS_ADMIN_INFO} />}
          style={styles.gap}
          footer="How many each player gets. 0 switches them off."
        >
          <View style={styles.stepperRow}>
            <IconButton
              icon="remove"
              variant="outlined"
              size="sm"
              label="Fewer double weeks"
              disabled={adminDoubleWeeks <= 0}
              onPress={() => onChangeAdminDoubleWeeks(Math.max(0, adminDoubleWeeks - 1))}
            />
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.stepperValue} accessibilityLabel={`${plural(adminDoubleWeeks, 'double week', 'double weeks')} each`}>
              {adminDoubleWeeks}
            </Text>
            <IconButton
              icon="add"
              variant="outlined"
              size="sm"
              label="More double weeks"
              disabled={adminDoubleWeeks >= MAX_DOUBLE_WEEKS}
              onPress={() => onChangeAdminDoubleWeeks(Math.min(MAX_DOUBLE_WEEKS, adminDoubleWeeks + 1))}
            />
            <View style={styles.flex} />
            <Button
              label="Save"
              variant="secondary"
              size="small"
              disabled={adminDoubleWeeks === savedDoubleWeeks}
              onPress={onSaveDoubleWeeks}
            />
          </View>
        </ListGroup>
      ) : null}

      <ListGroup header="Invite code" style={styles.gap} footer="Share this code to invite friends.">
        <ListRow
          icon="inviteCode"
          title={pool?.session_code ?? ''}
          accessibilityLabel={`Invite code, ${(pool?.session_code ?? '').split('').join(' ')}`}
          trailing={<IconButton icon="copy" size="sm" placement="inline" label="Copy invite code" onPress={onCopyCode} />}
          style={styles.codeRow}
        />
      </ListGroup>

      <ListGroup header="Players" style={styles.gap}>
        {leaderboard.map((entry) => {
          const admin = entry.user_id === pool?.created_by;
          return (
            <ListRow
              key={entry.user_id}
              title={entry.username}
              titleLines={1}
              leading={<Avatar name={entry.username} size="sm" />}
              accessibilityLabel={`${entry.username}${admin ? ', admin' : ''}`}
              trailing={
                <>
                  {admin ? <Pill tone="brand" icon="admin" label="Admin" style={styles.centerSelf} /> : null}
                  {isPoolCreator ? (
                    <IconButton
                      icon="edit"
                      size="sm"
                      placement="inline"
                      label={`Edit ${entry.username}’s picks`}
                      onPress={() => onEditPicks(entry)}
                    />
                  ) : null}
                </>
              }
            />
          );
        })}
      </ListGroup>

      <ListGroup style={styles.gap}>
        {isPoolCreator ? (
          <ListRow title="Delete pool" destructive onPress={onDelete} />
        ) : (
          <ListRow title="Leave pool" destructive onPress={onLeave} />
        )}
      </ListGroup>
    </>
  );
}

const useStyles = makeStyles(({ colors, space, layout, type }) => ({
  gap: { marginTop: space.xxl },
  flex: { flex: 1 },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: layout.rowMinHeight,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
  },
  stepperValue: { ...type.headline, ...tabular, color: colors.textPrimary, minWidth: layout.hitTarget, textAlign: 'center' },
  codeRow: { paddingVertical: space.xs },
  centerSelf: { alignSelf: 'center' },
}));
