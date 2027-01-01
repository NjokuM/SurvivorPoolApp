// Pool screen, Info tab. Today's content, lightly restyled with the shared
// components (the full Info redesign is a separate piece of work). Copy
// follows voice.md C9 and C10 where a label changed.
import { useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import apiService from '../../api/apiService';
import TintIcon from '../../components/TintIcon';
import Button from '../../components/Button';
import IconButton from '../../components/IconButton';
import InviteQrSheet from '../../components/InviteQrSheet';
import InfoButton from '../../components/InfoButton';
import ListGroup from '../../components/ListGroup';
import ListRow from '../../components/ListRow';
import Pill from '../../components/Pill';
import PoolMark from '../../components/PoolMark';
import usePoolPicture from '../../hooks/usePoolPicture';
import useReportPicture from '../../hooks/useReportPicture';
import { HoldToViewAvatar } from '../../components/AvatarViewer';
import StepperRow from '../../components/StepperRow';
import { makeStyles, fontScale, tabular, iconSize, useTheme } from '../../theme';
import { plural } from '../../utils/format';
import { doubleWeeksSummary, livesSummary, LIVES_INFO, timesPerTeamSummary, TIMES_PER_TEAM_INFO } from '../../utils/createPool';

// Behind the "i" next to Double weeks (Michael, 2026-12-17: rows stay short).
const DOUBLE_WEEKS_ADMIN_INFO =
  'A double week lets a player pick two teams in one gameweek, and both results score. Set 0 to switch them off. Weeks already played stay scored.\n\nTo give one player their own number, use the edit button next to them in Players.';

const POINTS_RULES_INFO =
  `Pick one team each gameweek. A win scores 3 points and a draw 1. A missed week counts as a loss.\n\n${TIMES_PER_TEAM_INFO}`;
const SURVIVOR_RULES_INFO = `Pick one team each gameweek. ${LIVES_INFO}\n\n${TIMES_PER_TEAM_INFO}`;

const MAX_DOUBLE_WEEKS = 5; // today's stepper limit
// The fallback glyph in the Pool picture row matches the TintIcon glyphs
// below it (26 in a 32 box); a picture fills the 32.
const POOL_GLYPH = 26;

export default function InfoTab({
  pool,
  leaderboard,
  doubleWeeks,
  isPoolCreator,
  userId,
  adminDoubleWeeks,
  onChangeAdminDoubleWeeks,
  onSaveDoubleWeeks,
  onCopyCode,
  onEditPicks,
  onLeave,
  onDelete,
  onPoolImage,
}) {
  const styles = useStyles();
  const { colors } = useTheme();
  const [qrOpen, setQrOpen] = useState(false);
  const isPointsPool = pool?.has_lives === false;
  const limit = pool?.max_picks_per_team || 2;
  const savedDoubleWeeks = pool?.double_weeks ?? 0;
  const picture = usePoolPicture(pool, (imageUrl) => onPoolImage?.(imageUrl));
  const hasPicture = Boolean(pool?.image_url);
  const report = useReportPicture();

  return (
    <>
      <ListGroup
        header="Rules"
        headerTrailing={<InfoButton title="How this pool works" body={isPointsPool ? POINTS_RULES_INFO : SURVIVOR_RULES_INFO} />}
      >
        {isPointsPool ? (
          <ListRow leading={<TintIcon name="points" />} title="3 for a win, 1 for a draw" />
        ) : (
          <ListRow leading={<TintIcon name="lives" tone="lives" weight="fill" />} title={livesSummary(pool?.total_lives || 3)} />
        )}
        <ListRow leading={<TintIcon name="timesPerTeam" />} title={timesPerTeamSummary(limit)} />
        {isPointsPool ? (
          <ListRow
            leading={<TintIcon name="doubleWeek" tone="double" weight="fill" />}
            title={doubleWeeksSummary(pool?.double_weeks ?? 0)}
            value={pool?.double_weeks ? `${doubleWeeks.remaining} left` : undefined}
          />
        ) : null}
      </ListGroup>

      {isPoolCreator && isPointsPool && adminDoubleWeeks !== null ? (
        <ListGroup
          header="Double weeks"
          headerTrailing={
            <Button
              label="Save"
              variant="text"
              size="small"
              disabled={adminDoubleWeeks === savedDoubleWeeks}
              onPress={onSaveDoubleWeeks}
            />
          }
          style={styles.gap}
        >
          <StepperRow
            title="Each player gets"
            info={{ title: 'Double weeks', body: DOUBLE_WEEKS_ADMIN_INFO }}
            value={adminDoubleWeeks}
            min={0}
            max={MAX_DOUBLE_WEEKS}
            onChange={onChangeAdminDoubleWeeks}
            decreaseLabel="Fewer double weeks"
            increaseLabel="More double weeks"
            divider={false}
          />
        </ListGroup>
      ) : null}

      {/* Admin only (Michael, 2027-01-01): the picture that stands for the
          pool on Home and in lists, instead of the format icon. */}
      {isPoolCreator && onPoolImage ? (
        <ListGroup header="Pool picture" style={styles.gap} footer="Everyone in the pool sees it next to the pool’s name.">
          {/* The picture options float under this row (ContextMenu). */}
          <View ref={picture.anchorRef} collapsable={false}>
            <ListRow
              leading={<PoolMark survivor={!isPointsPool} uri={apiService.poolImageUri(pool)} size={iconSize.lg} glyphSize={POOL_GLYPH} />}
              title={hasPicture ? 'Change picture' : 'Add picture'}
              onPress={picture.choose}
              chevron={!picture.busy}
              trailing={picture.busy ? <ActivityIndicator color={colors.textTertiary} /> : undefined}
              accessibilityLabel={picture.busy ? 'Pool picture, saving' : undefined}
              divider={false}
            />
          </View>
        </ListGroup>
      ) : null}
      {picture.sheet}

      <ListGroup
        header="Invite code"
        style={styles.gap}
        footer="Share the code, or show the QR code to people nearby."
      >
        <ListRow
          leading={<TintIcon name="inviteCode" />}
          title={pool?.session_code ?? ''}
          accessibilityLabel={`Invite code, ${(pool?.session_code ?? '').split('').join(' ')}`}
          trailing={<IconButton icon="copy" size="sm" placement="inline" label="Copy invite code" onPress={onCopyCode} />}
          style={styles.codeRow}
        />
        <ListRow
          leading={<TintIcon name="qrCode" />}
          title="Show QR code"
          chevron
          onPress={() => setQrOpen(true)}
        />
      </ListGroup>
      <InviteQrSheet
        visible={qrOpen}
        onClose={() => setQrOpen(false)}
        poolName={pool?.name ?? ''}
        code={pool?.session_code ?? ''}
      />

      <ListGroup header={plural(leaderboard.length, 'player', 'players')} style={styles.gap}>
        {leaderboard.map((entry) => {
          const admin = entry.user_id === pool?.created_by;
          return (
            <ListRow
              key={entry.user_id}
              title={entry.username}
              titleLines={1}
              leading={
                // Hold to see the photo; other players' photos can be reported from there.
                <HoldToViewAvatar
                  name={entry.username}
                  uri={apiService.avatarUri(entry)}
                  size="sm"
                  onReport={
                    entry.user_id !== userId
                      ? () => report({ kind: 'avatar', userId: entry.user_id, name: entry.username })
                      : undefined
                  }
                />
              }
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
          <ListRow leading={<TintIcon name="deleteAccount" tone="danger" />} title="Delete pool" destructive onPress={onDelete} />
        ) : (
          <>
            {/* Members can report the pool's picture (App Store guideline 1.2,
                2027-01-01), next to Leave pool, as group-info screens do. */}
            {hasPicture ? (
              <ListRow
                leading={<TintIcon name="report" />}
                title="Report pool picture"
                onPress={() => report({ kind: 'pool_image', poolId: pool.id })}
              />
            ) : null}
            <ListRow leading={<TintIcon name="signOut" tone="danger" />} title="Leave pool" destructive onPress={onLeave} />
          </>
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
