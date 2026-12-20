// Pool screen, Summary tab (internal-docs/design/specs/screens/pool-summary.md,
// including section 9 and "Change 2": one TeamResultChip per pick).
//
// The hero always shows the current gameweek; the stepper only changes the
// Picks list. All data comes from PoolDetailScreen's existing load.
import { Pressable, StyleSheet, Text, View } from 'react-native';
import apiService from '../../api/apiService';
import Avatar from '../../components/Avatar';
import Button from '../../components/Button';
import EmptyState from '../../components/EmptyState';
import Icon from '../../components/Icon';
import IconButton from '../../components/IconButton';
import ListGroup from '../../components/ListGroup';
import ListRow from '../../components/ListRow';
import LiveDot from '../../components/LiveDot';
import Pill from '../../components/Pill';
import ResultBadge from '../../components/ResultBadge';
import StatBlock, { LivesHearts } from '../../components/StatBlock';
import TeamLabel from '../../components/TeamLabel';
import TeamResultChip from '../../components/TeamResultChip';
import { BrandColorProvider, heroColorFor, useTheme, makeStyles, fontScale, tabular } from '../../theme';
import { dark } from '../../theme/tokens';
import {
  formatDayTime,
  formatDayTimeLong,
  formatRank,
  formatScore,
  formatSigned,
  formatStartsLabel,
  plural,
} from '../../utils/format';
import {
  fixtureState,
  firstKickoff,
  hasKickedOff,
  isOut,
  isSharedRank,
  pickResult,
  provisionalResult,
  pickScore,
  recordFor,
  RESULT_WORD,
  withLiveRecord,
  versusSpoken,
  versusText,
} from '../../utils/pool';

const DAY_MS = 24 * 60 * 60 * 1000;

// Spoken result for the picks rows' composed labels.
const SPOKEN = { win: 'won', draw: 'drew', loss: 'lost', missed: 'missed pick', live: 'playing now', waiting: 'not played yet' };

export default function SummaryTab({
  pool,
  userId,
  userStats,
  leaderboard,
  allPoolPicks,
  fixtures,
  fixturesById,
  teamsById,
  nameOf,
  currentGameweek,
  summaryWeek,
  firstGameweek,
  onChangeWeek,
  onOpenPick,
  onOpenPlayer,
  now,
}) {
  const styles = useStyles();
  const { isDark } = useTheme();
  const hasLives = pool?.has_lives !== false;
  const me = leaderboard.find((e) => e.user_id === userId);
  const myPicks = allPoolPicks
    .filter((p) => p.user_id === userId && p.gameweek === currentGameweek)
    .sort((a, b) => a.id - b.id);
  // The card takes the picked team's colour (Michael, 2026-12-16), slate in
  // a double week (2026-12-17); the league colour until a pick is made or
  // for an unlisted team.
  const heroColor = heroColorFor(myPicks, teamsById, isDark);

  return (
    <>
      <BrandColorProvider color={heroColor}>
      <Hero
        pool={pool}
        me={me}
        userStats={userStats}
        leaderboard={leaderboard}
        myPicks={myPicks}
        fixtures={fixtures}
        fixturesById={fixturesById}
        teamsById={teamsById}
        nameOf={nameOf}
        gameweek={currentGameweek}
        hasLives={hasLives}
        onOpenPick={onOpenPick}
        now={now}
      />
      </BrandColorProvider>
      <View style={styles.sectionGap} />
      <PicksList
        userId={userId}
        leaderboard={leaderboard}
        allPoolPicks={allPoolPicks}
        fixtures={fixtures}
        fixturesById={fixturesById}
        teamsById={teamsById}
        hasLives={hasLives}
        week={summaryWeek}
        currentGameweek={currentGameweek}
        firstGameweek={firstGameweek}
        onChangeWeek={onChangeWeek}
        onOpenPlayer={onOpenPlayer}
        now={now}
      />
    </>
  );
}

// ---------------------------------------------------------------------------
// Hero ("This gameweek", pool-summary.md 2.3.A and 3.1)

function Hero({ pool, me, userStats, leaderboard, myPicks, fixtures, fixturesById, teamsById, nameOf, gameweek, hasLives, onOpenPick, now }) {
  const styles = useStyles();
  const { layout } = useTheme();
  const teamPicks = myPicks.filter((p) => p.team_id);
  const out = isOut(me, hasLives);
  const gwFixtures = fixtures.filter((f) => f.gameweek === gameweek);
  const anyLive = gwFixtures.some((f) => fixtureState(f, now) === 'live');
  const allKickedOff = gwFixtures.length > 0 && gwFixtures.every((f) => hasKickedOff(f, now));
  const start = firstKickoff(fixtures, gameweek);
  const livesLeft = me?.lives_left ?? userStats?.lives_left ?? 0;

  // Top line, right side
  let status = null;
  if (!out) {
    if (teamPicks.length > 1) {
      status = <Pill onBrand tone="double" icon="doubleWeek" label="Double week" />;
    } else if (teamPicks.some((p) => pickResult(p, fixturesById[p.fixture_id], now) === 'live') || (teamPicks.length === 0 && anyLive)) {
      status = (
        <View style={styles.status}>
          <LiveDot tone="onBrand" />
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.statusLive}>
            Live
          </Text>
        </View>
      );
    } else if (teamPicks.length === 0 && start && start > now) {
      const soon = start - now < DAY_MS;
      const color = soon ? dark.warning : 'onBrandSecondary';
      status = (
        <View style={styles.status}>
          <Icon name="deadline" size="xs" color={color} />
          <Text maxFontSizeMultiplier={fontScale.body} style={[styles.statusText, soon && styles.statusWarning]}>
            {formatStartsLabel(start, now)}
          </Text>
        </View>
      );
    }
  }

  let body;
  if (out) {
    // H11
    const outWeek = me?.eliminated_gameweek;
    body = (
      <View style={styles.pickLine} accessible accessibilityLabel={`You’re out. ${outWeek ? `Out in Gameweek ${outWeek}. ` : ''}You can still follow the table.`}>
        <Icon name="lifeLost" size={layout.crest.hero} weight="fill" color={dark.lives} />
        <View style={styles.pickText}>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.heroTitle}>
            You’re out
          </Text>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.heroBody}>
            {outWeek ? `Out in Gameweek ${outWeek}. ` : ''}You can still follow the table.
          </Text>
        </View>
      </View>
    );
  } else if (teamPicks.length === 0 && allKickedOff) {
    // H9
    body = (
      <View style={styles.pickLine} accessible accessibilityLabel={`You missed Gameweek ${gameweek}. ${hasLives ? `You lose a life. ${livesLeft} left.` : 'No points this week.'}`}>
        <View style={styles.pickText}>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.heroTitle}>
            You missed Gameweek {gameweek}
          </Text>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.heroBody}>
            {hasLives ? `You lose a life. ${livesLeft} left.` : 'No points this week.'}
          </Text>
        </View>
        <ResultBadge result="missed" size="lg" accessible={false} />
      </View>
    );
  } else if (teamPicks.length === 0) {
    // H2, H3, H4
    const started = gwFixtures.some((f) => hasKickedOff(f, now));
    body = (
      <View style={styles.needed}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={fontScale.body} style={styles.heroTitle}>
          You haven’t picked yet
        </Text>
        {started ? (
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.heroBody}>
            Gameweek {gameweek} has started. Teams that haven’t kicked off can still be picked.
          </Text>
        ) : null}
        <Button label="Make your pick" variant="primary" size="medium" onPress={onOpenPick} style={styles.stretch} />
      </View>
    );
  } else {
    // H1, H5 to H8, H10
    body = teamPicks.map((pick, i) => (
      <View key={pick.id}>
        {i > 0 && <View style={styles.pickDivider} />}
        <PickLine
          pick={pick}
          fixture={fixturesById[pick.fixture_id]}
          team={teamsById[pick.team_id]}
          nameOf={nameOf}
          gameweek={gameweek}
          hasLives={hasLives}
          onPress={onOpenPick}
          now={now}
        />
      </View>
    ));
  }

  // Stats row
  const shared = isSharedRank(leaderboard, me);
  const rank = me ? formatRank(me.rank, shared) : '';
  const totalLives = pool?.total_lives || 3;
  const livesLabel = livesLeft === 0 ? 'No lives left' : `${plural(livesLeft, 'life', 'lives')} left`;
  const stillIn = leaderboard.filter((e) => !isOut(e, true)).length;

  return (
    <View style={styles.hero}>
      <View style={styles.topLine}>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.gameweek}>
          Gameweek {gameweek}
        </Text>
        {status}
      </View>
      <View style={styles.heroBodyGap}>{body}</View>
      <View style={styles.heroDivider} />
      <StatBlock.Row tone="onBrand" style={styles.inset}>
        {hasLives ? (
          <StatBlock
            variant="onBrand"
            value={<LivesHearts left={livesLeft} total={totalLives} tone="onBrand" />}
            valueLabel={livesLabel}
            label={livesLabel}
          />
        ) : (
          <StatBlock variant="onBrand" value={me?.total_points ?? userStats?.total_points ?? 0} label="Points" />
        )}
        <StatBlock variant="onBrand" value={rank} valueLabel={shared ? `equal ${formatRank(me?.rank)}` : undefined} label="Rank" />
        {hasLives ? (
          <StatBlock variant="onBrand" value={`${stillIn} of ${leaderboard.length}`} label="Still in" />
        ) : null}
      </StatBlock.Row>
    </View>
  );
}

// One pick line in the hero (two stacked in a double week).
function PickLine({ pick, fixture, team, nameOf, gameweek, hasLives, onPress, now }) {
  const styles = useStyles();
  const result = pickResult(pick, fixture, now);
  const state = fixtureState(fixture, now);
  const score = pickScore(pick, fixture);
  const vs = versusText(fixture, pick.team_id, nameOf);

  let line = vs;
  let trailing = null;
  let spoken = '';
  if (result === 'win' || result === 'draw' || result === 'loss') {
    const scoreText = score ? `${formatScore(score[0], score[1])} ` : '';
    line = `${RESULT_WORD[result]} ${scoreText}${vs}`;
    if (result === 'loss' && hasLives) line += '. You lose a life.';
    trailing = (
      <View style={styles.trailing}>
        {result === 'loss' && hasLives ? (
          <Icon name="lifeLost" size="sm" weight="fill" color={dark.lives} />
        ) : (
          <Text maxFontSizeMultiplier={fontScale.compact} style={styles.trailingText}>
            {formatSigned(pick.points ?? 0)}
          </Text>
        )}
        <ResultBadge result={result} size="lg" accessible={false} />
      </View>
    );
    spoken = `${line}, ${plural(pick.points ?? 0, 'point', 'points')}`;
  } else if (state === 'postponed') {
    line = `${vs} · Postponed`;
    spoken = `${versusSpoken(fixture, pick.team_id, nameOf)}, postponed`;
  } else if (state === 'live' || state === 'finished') {
    trailing = score ? (
      <Text maxFontSizeMultiplier={fontScale.compact} style={styles.trailingText}>
        {formatScore(score[0], score[1])}
      </Text>
    ) : null;
    spoken = `${versusSpoken(fixture, pick.team_id, nameOf)}${state === 'live' ? ', live' : ''}${score ? `, ${score[0]} ${score[1]}` : ''}`;
  } else if (fixture) {
    // H1: picked, not started
    line = `${vs} · ${formatDayTime(fixture.kickoff_time)}`;
    trailing = <Icon name="forward" size="xs" color="onBrandSecondary" />;
    spoken = `${versusSpoken(fixture, pick.team_id, nameOf)}, ${formatDayTimeLong(fixture.kickoff_time)}`;
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Your pick for Gameweek ${gameweek}, ${team?.name ?? ''}${spoken ? `, ${spoken}` : ''}`}
      accessibilityHint="Opens the Pick tab."
      style={({ pressed }) => [styles.pickLine, styles.pickPressable, pressed && styles.pickPressed]}
    >
      <TeamLabel team={team} form="name" variant="hero" tone="onBrand" subtitle={line} accessible={false} style={styles.pickText} />
      {trailing}
    </Pressable>
  );
}

// ---------------------------------------------------------------------------
// Picks list (pool-summary.md 2.3.C with Change 2)

const STANDING_WORD = { win: 'winning', draw: 'drawing', loss: 'losing' };

function PicksList({ userId, leaderboard, allPoolPicks, fixtures, fixturesById, teamsById, hasLives, week, currentGameweek, firstGameweek, onChangeWeek, onOpenPlayer, now }) {
  const styles = useStyles();
  const weekPicks = allPoolPicks.filter((p) => p.gameweek === week);
  const nobodyPicked = !weekPicks.some((p) => p.team_id);
  const weekFixtures = fixtures.filter((f) => f.gameweek === week);
  const weekOver = weekFixtures.length > 0 && weekFixtures.every((f) => hasKickedOff(f, now));

  let someoneWaiting = false;
  const rows = leaderboard.map((entry) => {
    const isMe = entry.user_id === userId;
    const out = isOut(entry, hasLives);
    const picks = weekPicks.filter((p) => p.user_id === entry.user_id);
    const teamPicks = picks.filter((p) => p.team_id).sort((a, b) => a.id - b.id);
    const chips = teamPicks.map((p) => {
      const fixture = fixturesById[p.fixture_id];
      return {
        team: teamsById[p.team_id] ?? { id: p.team_id, name: '' },
        result: pickResult(p, fixture, now),
        fixture,
        // How it stands while being played: no score yet reads as 0-0.
        standing: provisionalResult(p, fixture, now) ?? 'draw',
      };
    });
    const outBefore = out && (entry.eliminated_gameweek == null || week > entry.eliminated_gameweek);

    let trailing;
    let spoken;
    if (chips.length === 1) {
      trailing = <TeamResultChip team={chips[0].team} result={chips[0].result} standing={chips[0].standing} accessible={false} />;
    } else if (chips.length > 1) {
      trailing = <TeamResultChip.Double picks={chips} accessible={false} />;
    } else if (outBefore) {
      trailing = <Pill tone="loss" icon="eliminated" label="Out" style={styles.centerSelf} />;
      spoken = 'out';
    } else if (weekOver || picks.some((p) => p.result === 'NP')) {
      trailing = (
        <View style={styles.missed}>
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.missedText}>
            Missed
          </Text>
          <ResultBadge result="missed" size="sm" accessible={false} />
        </View>
      );
      spoken = 'missed pick, counts as a loss';
    } else {
      someoneWaiting = true;
      trailing = (
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.noPick}>
          No pick yet
        </Text>
      );
      spoken = 'no pick yet';
    }

    if (chips.length) {
      spoken = [
        chips.length > 1 ? 'double week' : null,
        ...chips.map((c) =>
          [c.team.name, c.result === 'waiting' && c.fixture ? formatDayTimeLong(c.fixture.kickoff_time) : null, c.result === 'live' ? `playing now, ${STANDING_WORD[c.standing]}` : SPOKEN[c.result]]
            .filter(Boolean)
            .join(', ')
        ),
      ]
        .filter(Boolean)
        .join(', ');
    }

    return (
      <ListRow
        key={entry.user_id}
        title={entry.username}
        titleLines={1}
        you={isMe}
        muted={out}
        leading={<Avatar name={entry.username} uri={apiService.avatarUri(entry)} size="sm" onSubtle={isMe} />}
        trailing={trailing}
        accessibilityLabel={`${entry.username}${isMe ? ', you' : ''}, ${spoken}`}
        // Another way into a player's picks, as from the table (Michael,
        // 2026-12-20).
        onPress={
          onOpenPlayer
            ? () =>
                onOpenPlayer(entry, {
                  // Matches being played count too, as from the live table.
                  record: withLiveRecord(
                    recordFor(allPoolPicks.filter((p) => p.user_id === entry.user_id)),
                    entry.liveRecord ?? null
                  ),
                  shared: entry.rank != null && isSharedRank(leaderboard, entry),
                })
            : undefined
        }
        accessibilityHint={onOpenPlayer ? 'Opens picks.' : undefined}
      />
    );
  });

  const isCurrent = week === currentGameweek;
  const stepper = (
    <View style={styles.stepper}>
      <IconButton
        icon="back"
        size="sm"
        placement="inline"
        label="Previous gameweek"
        disabled={week <= firstGameweek}
        onPress={() => onChangeWeek(Math.max(firstGameweek, week - 1))}
      />
      <Text maxFontSizeMultiplier={fontScale.body} style={styles.stepperText}>
        Gameweek {week}
      </Text>
      <IconButton
        icon="forward"
        size="sm"
        placement="inline"
        label="Next gameweek"
        disabled={week >= currentGameweek}
        onPress={() => onChangeWeek(Math.min(currentGameweek, week + 1))}
      />
    </View>
  );

  return (
    <ListGroup
      header="Picks"
      headerTrailing={stepper}
    >
      {nobodyPicked ? (
        <EmptyState
          variant="inline"
          icon="tabPick"
          duotoneColor="brand"
          title={isCurrent ? 'Nobody has picked yet' : `No picks in Gameweek ${week}`}
          body={isCurrent ? `Picks for Gameweek ${week} appear here once players make them.` : undefined}
        />
      ) : (
        rows
      )}
    </ListGroup>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type }) => ({
  sectionGap: { height: space.xxl },
  // Horizontal padding is split (8 on the hero, 8 on each part) so the pick
  // line's pressed overlay can bleed 8pt into the padding without negative
  // margins (2.3.A).
  hero: {
    backgroundColor: colors.brand,
    borderRadius: radius.lg,
    paddingVertical: space.lg,
    paddingHorizontal: space.sm,
  },
  inset: { paddingHorizontal: space.sm },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: space.sm,
    minHeight: layout.pool.heroTopLine,
    paddingHorizontal: space.sm,
  },
  gameweek: { ...type.footnoteStrong, ...tabular, color: colors.onBrandSecondary },
  status: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flexShrink: 1 },
  statusText: { ...type.footnote, color: colors.onBrandSecondary, flexShrink: 1 },
  statusWarning: { color: dark.warning },
  statusLive: { ...type.footnote, color: colors.onBrand },
  heroBodyGap: { marginTop: space.md },
  pickLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    minHeight: layout.pool.heroPickLine,
    paddingHorizontal: space.sm,
  },
  pickPressable: { borderRadius: radius.md },
  pickPressed: { backgroundColor: colors.onBrandPressed },
  pickText: { flex: 1, minWidth: 0 },
  pickDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.onBrandDivider,
    marginVertical: space.sm,
    marginHorizontal: space.sm,
  },
  heroTitle: { ...type.title3, color: colors.onBrand },
  heroBody: { ...type.subhead, color: colors.onBrandSecondary, marginTop: space.xxs },
  needed: { gap: space.md, paddingHorizontal: space.sm },
  stretch: { alignSelf: 'stretch' },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  trailingText: { ...type.headline, ...tabular, color: colors.onBrand },
  heroDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.onBrandDivider,
    marginVertical: space.md,
    marginHorizontal: space.sm,
  },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  stepperText: { ...type.subheadStrong, ...tabular, color: colors.textPrimary, minWidth: layout.pool.stepperLabel, textAlign: 'center' },
  centerSelf: { alignSelf: 'center' },
  missed: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  missedText: { ...type.subhead, color: colors.lossText },
  noPick: { ...type.subhead, color: colors.textTertiary },
}));
