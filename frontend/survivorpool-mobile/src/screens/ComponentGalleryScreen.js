// Dev-only gallery of the shared components in every state, for checking on
// a phone in light and dark and at large text sizes. Only registered when
// FEATURES.componentGallery is on (App.js); never shipped switched on.
import { useRef, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import EmptyState from '../components/EmptyState';
import IconButton from '../components/IconButton';
import ListGroup from '../components/ListGroup';
import ListRow from '../components/ListRow';
import LiveDot from '../components/LiveDot';
import Pill, { PILL_TONES } from '../components/Pill';
import PoolTabBar from '../components/PoolTabBar';
import ResultBadge from '../components/ResultBadge';
import ScreenHeader from '../components/ScreenHeader';
import SegmentedControl from '../components/SegmentedControl';
import Skeleton from '../components/Skeleton';
import {
  PickListSkeleton,
  PoolCardSkeleton,
  ProfileSkeleton,
  SummarySkeleton,
  TableSkeleton,
} from '../components/LoadingSkeletons';
import StatBlock, { LivesHearts } from '../components/StatBlock';
import TableRow, { TableHeader } from '../components/TableRow';
import TeamLabel from '../components/TeamLabel';
import TeamResultChip from '../components/TeamResultChip';
import { useTheme, makeStyles } from '../theme';
import { formatRank } from '../utils/format';

// Sample data from the screen specs. Crest URLs are left out on purpose so
// the missing-crest state shows; one team has a broken URL for the error
// path.
const NEW = { id: 1, name: 'Newcastle', short_name: 'NEW' };
const MUN = { id: 2, name: 'Manchester United', short_name: 'MUN' };
const AST = { id: 3, name: 'Aston Villa', short_name: 'AST' };
const ARS = { id: 4, name: 'Arsenal', short_name: 'ARS' };
const BAD = { id: 5, name: 'Nottingham Forest', short_name: 'NOT', logo: 'https://invalid.example/crest.png' };

const PLAYERS = [
  { rank: 1, shared: true, name: 'Joku', you: true, p: 17, w: 11, d: 4, l: 2, gd: 21, pts: 37 },
  { rank: 1, shared: true, name: 'nosa', p: 15, w: 11, d: 4, l: 0, gd: 21, pts: 37 },
  { rank: 3, name: 'davidnjoku12', p: 13, w: 11, d: 0, l: 2, gd: 14, pts: 33 },
  { rank: 8, name: 'Hanz', p: 14, w: 5, d: 3, l: 6, gd: -3, pts: 18 },
];

const SURVIVORS = [
  { rank: 1, name: 'nosa', p: 14, w: 10, d: 4, l: 0, pts: 34, lives: 3 },
  { rank: 2, name: 'Joku', you: true, p: 14, w: 11, d: 2, l: 1, pts: 35, lives: 2 },
  { rank: 6, name: 'umeh', p: 12, w: 7, d: 2, l: 3, pts: 23, out: true },
];

function Section({ title, children }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function ComponentGalleryScreen({ navigation, route }) {
  const { isDark, setPreference } = useTheme();
  const styles = useStyles();
  const scrollY = useRef(new Animated.Value(0)).current;
  const [segment, setSegment] = useState('Players');
  const [tab, setTab] = useState('summary');
  const [toggle, setToggle] = useState(true);
  const [retrying, setRetrying] = useState(false);

  const close = () => {
    const next = route.params?.next ?? 'Login';
    navigation.reset({ index: 0, routes: [{ name: next, params: route.params?.nextParams }] });
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader
        variant="large"
        title="Components"
        scrollY={scrollY}
        actions={[
          { icon: 'appearance', label: isDark ? 'Light mode' : 'Dark mode', onPress: () => setPreference(isDark ? 'light' : 'dark') },
          { icon: 'close', label: 'Close gallery', onPress: close },
        ]}
      />
      <Animated.ScrollView
        contentContainerStyle={styles.content}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
      >
        <ScreenHeader.LargeTitle title="Components" />

        <Section title="ScreenHeader standard">
          <ScreenHeader safeArea={false} title="PL POOL" subtitle="Premier League · Points" onBack={() => {}} />
          <ScreenHeader safeArea={false} titleLoading subtitle="" onBack={() => {}} scrolled />
          <ScreenHeader safeArea={false} step="Step 1 of 3" onBack={() => {}} />
          <ScreenHeader
            safeArea={false}
            title="A very long pool name that has to truncate"
            onBack={() => {}}
            actions={[
              { icon: 'share', label: 'Share invite' },
              { icon: 'edit', label: 'Edit pool' },
            ]}
          />
        </Section>

        <Section title="PoolTabBar">
          <PoolTabBar activeKey={tab} onChange={setTab} />
          <View style={styles.gap} />
          <PoolTabBar activeKey="table" onChange={setTab} attention={{ pick: 'waiting' }} />
          <View style={styles.gap} />
          <PoolTabBar activeKey="summary" onChange={setTab} attention={{ pick: 'warning' }} />
        </Section>

        <Section title="SegmentedControl">
          <SegmentedControl segments={['Players', 'Teams']} value={segment} onChange={setSegment} />
          <View style={styles.gap} />
          <SegmentedControl segments={['One', 'Two', 'Three']} value="Two" onChange={() => {}} disabled />
        </Section>

        <Section title="IconButton">
          <View style={styles.wrapRow}>
            <IconButton icon="back" label="Back" onPress={() => {}} />
            <IconButton icon="back" label="Previous gameweek" size="sm" placement="inline" onPress={() => {}} />
            <IconButton icon="forward" label="Next gameweek" size="sm" placement="inline" disabled />
            <IconButton icon="remove" label="Fewer lives" variant="outlined" size="sm" onPress={() => {}} />
            <IconButton icon="add" label="More lives" variant="outlined" size="sm" disabled />
          </View>
        </Section>

        <Section title="Pill">
          <View style={styles.wrapRow}>
            {PILL_TONES.map((t) => (
              <Pill key={t} tone={t} label={t} />
            ))}
          </View>
          <View style={styles.wrapRow}>
            <Pill tone="waiting" icon="pickNeeded" iconWeight="bold" label="Pick needed" />
            <Pill tone="win" icon="picked" label="Picked" />
            <Pill tone="brand" icon="admin" label="Admin" />
            <Pill tone="loss" icon="eliminated" label="Out" />
            <Pill tone="lives" icon="lives" label="2 lives" />
            <Pill tone="double" icon="doubleWeek" label="Double week" />
            <Pill tone="warning" icon="deadline" iconWeight="bold" label="Starts in 3h" />
          </View>
          <View style={styles.wrapRow}>
            {PILL_TONES.map((t, i) => (
              <Pill key={t} tone={t} count={i * 7} />
            ))}
          </View>
        </Section>

        <Section title="ResultBadge">
          {['sm', 'md', 'lg'].map((size) => (
            <View key={size} style={styles.wrapRow}>
              {['win', 'draw', 'loss', 'missed', 'waiting', 'live'].map((r) => (
                <ResultBadge key={r} result={r} size={size} />
              ))}
            </View>
          ))}
        </Section>

        <Section title="TeamResultChip">
          <View style={styles.wrapRow}>
            <TeamResultChip team={NEW} result="win" />
            <TeamResultChip team={NEW} result="draw" />
            <TeamResultChip team={NEW} result="loss" />
            <TeamResultChip team={NEW} result="missed" />
            <TeamResultChip team={NEW} result="waiting" />
            <TeamResultChip team={NEW} result="live" />
          </View>
          <TeamResultChip.Double
            picks={[
              { team: AST, result: 'waiting' },
              { team: ARS, result: 'win' },
            ]}
          />
        </Section>

        <Section title="LiveDot">
          <View style={styles.wrapRow}>
            <LiveDot />
            <Text style={styles.note}>Live</Text>
            <LiveDot animated={false} />
            <Text style={styles.note}>static</Text>
          </View>
        </Section>

        <Section title="Avatar">
          <View style={styles.wrapRow}>
            <Avatar name="Joku" size="xs" />
            <Avatar name="nosa" size="sm" />
            <Avatar name="davidnjoku12" size="md" />
            <Avatar name="Hanz" size="lg" decorative={false} />
            <Avatar name="x" size="md" loading />
          </View>
        </Section>

        <Section title="TeamLabel">
          <TeamLabel team={MUN} variant="inline" />
          <TeamLabel team={MUN} variant="compact" form="code" strong />
          <TeamLabel team={BAD} variant="inline" subtitle="vs Sunderland (A) · Mon 20:00" />
          <TeamLabel team={AST} variant="stacked" form="code" />
          <TeamLabel team={NEW} variant="inline" disabled />
          <View style={styles.hero}>
            <TeamLabel team={NEW} variant="hero" tone="onBrand" subtitle="vs Ipswich (A) · Sat 15:00" />
          </View>
        </Section>

        <Section title="StatBlock">
          <View style={styles.card}>
            <StatBlock.Row>
              <StatBlock value={37} label="Points" />
              <StatBlock value={formatRank(2)} label="Rank" delta={{ direction: 'up', text: '2 places' }} />
              <StatBlock value="+21" label="Goal difference" />
              <StatBlock value={null} label="Hidden when unknown" />
            </StatBlock.Row>
          </View>
          <View style={styles.hero}>
            <StatBlock.Row tone="onBrand">
              <StatBlock
                variant="onBrand"
                value={<LivesHearts left={2} total={3} tone="onBrand" />}
                valueLabel="2 lives left"
                label="2 lives left"
              />
              <StatBlock variant="onBrand" value={formatRank(1, true)} label="Rank" />
              <StatBlock variant="onBrand" value="5 of 8" label="Still in" />
            </StatBlock.Row>
          </View>
          <View style={styles.card}>
            <StatBlock.Row>
              <StatBlock variant="hero" value={0} label="Points" />
              <StatBlock loading label="Rank" />
            </StatBlock.Row>
          </View>
        </Section>

        <Section title="ListGroup and ListRow">
          <ListGroup header="Settings" footer="Footer text explains the group.">
            <ListRow squircle="brand" icon="editProfile" title="Edit profile" chevron onPress={() => {}} />
            <ListRow
              squircle="brand"
              icon="reminders"
              title="Deadline reminders"
              subtitle="Get reminded before a gameweek starts"
              switchValue={toggle}
              onSwitchChange={setToggle}
            />
            <ListRow icon="signOut" title="Sign out" onPress={() => {}} />
            <ListRow squircle="danger" icon="deleteAccount" title="Delete account" destructive onPress={() => {}} />
          </ListGroup>
          <View style={styles.gap} />
          <ListGroup
            header="Picks"
            headerTrailing={
              <View style={styles.stepper}>
                <IconButton icon="back" label="Previous gameweek" size="sm" placement="inline" />
                <Text style={styles.note}>Gameweek 15</Text>
                <IconButton icon="forward" label="Next gameweek" size="sm" placement="inline" disabled />
              </View>
            }
          >
            <ListRow leading={<Avatar name="Joku" onSubtle />} title="Joku" you trailing={<TeamResultChip team={NEW} result="win" accessible={false} />} />
            <ListRow leading={<Avatar name="nosa" />} title="nosa" trailing={<TeamResultChip team={BAD} result="waiting" accessible={false} />} />
            <ListRow
              leading={<Avatar name="Buta" />}
              title="Buta"
              trailing={<TeamResultChip.Double accessible={false} picks={[{ team: AST, result: 'loss' }, { team: ARS, result: 'draw' }]} />}
            />
            <ListRow leading={<Avatar name="umeh" />} title="umeh" muted trailing={<Pill tone="loss" icon="eliminated" label="Out" style={styles.centerSelf} />} />
            <ListRow leading={<Avatar name="Hanz" />} title="Hanz" value="No pick yet" />
          </ListGroup>
          <View style={styles.gap} />
          <ListGroup header="Rules">
            <ListRow icon="points" title="3 for a win, 1 for a draw" />
            <ListRow icon="timesPerTeam" title="Each team up to 2 times" />
            <ListRow icon="doubleWeek" iconColor="double" title="2 double weeks each" />
            <ListRow icon="players" title="Anyone with the invite code can join" />
            <ListRow icon="inviteCode" iconSize="md" title="Join a pool" subtitle="Enter an invite code from a friend" chevron onPress={() => {}} />
            <ListRow title="Premier League" selected onPress={() => {}} />
            <ListRow title="Disabled row" disabled onPress={() => {}} />
          </ListGroup>
        </Section>

        <Section title="TableRow points (tie)">
          <ListGroup footer="Level on points: goal difference, then goals scored. A missed week counts as a loss.">
            <TableHeader variant="points" divider={false} />
            {PLAYERS.map((p) => (
              <TableRow
                key={p.name}
                variant="points"
                rank={p.rank}
                shared={p.shared}
                name={p.name}
                you={p.you}
                played={p.p}
                won={p.w}
                drawn={p.d}
                lost={p.l}
                goalDifference={p.gd}
                points={p.pts}
                onPress={() => {}}
                accessibilityHint="Opens picks"
              />
            ))}
          </ListGroup>
        </Section>

        <Section title="TableRow survivor">
          <ListGroup>
            <TableHeader variant="survivor" divider={false} />
            {SURVIVORS.map((p) => (
              <TableRow
                key={p.name}
                variant="survivor"
                rank={p.rank}
                name={p.name}
                you={p.you}
                out={p.out}
                played={p.p}
                won={p.w}
                drawn={p.d}
                lost={p.l}
                points={p.pts}
                lives={p.lives}
                onPress={() => {}}
              />
            ))}
          </ListGroup>
        </Section>

        <Section title="TableRow teams">
          <ListGroup>
            <TableHeader variant="teams" divider={false} />
            <TableRow variant="teams" rank={1} shared team={MUN} played={5} won={2} drawn={1} lost={2} goalDifference={0} points={7} onPress={() => {}} />
            <TableRow variant="teams" rank={2} team={NEW} played={5} won={2} drawn={1} lost={2} goalDifference={-2} points={7} onPress={() => {}} />
            <TableRow variant="teams" rank={20} team={ARS} notPicked />
          </ListGroup>
        </Section>

        <Section title="EmptyState">
          <ListGroup>
            <EmptyState
              variant="inline"
              icon="tabPick"
              title="Nobody has picked yet"
              body="Picks for Gameweek 15 appear here once players make them."
            />
          </ListGroup>
          <View style={styles.gap} />
          <ListGroup>
            <EmptyState
              variant="error"
              inline
              title="Couldn’t load competitions"
              body="Check your connection and try again."
              action={{ label: 'Try again', variant: 'secondary', onPress: () => {} }}
            />
          </ListGroup>
          <View style={styles.box}>
            <EmptyState
              variant="error"
              title="Couldn’t load PL POOL"
              onRetry={() => {
                setRetrying(true);
                setTimeout(() => setRetrying(false), 1500);
              }}
              retrying={retrying}
            />
          </View>
          <View style={styles.box}>
            <EmptyState variant="offline" onRetry={() => {}} />
          </View>
          <View style={styles.box}>
            <EmptyState type="noPools" actionLabel="Join or Create Pool" onAction={() => {}} />
          </View>
          <View style={styles.box}>
            <EmptyState icon="archive-outline" title="Legacy props" subtitle="Old Ionicons name maps to Phosphor." />
          </View>
        </Section>

        <Section title="Skeletons">
          <Skeleton.Group>
            <View style={styles.wrapRow}>
              <Skeleton.Bar width={120} height={16} />
              <Skeleton.Bar width={80} height={12} />
              <Skeleton.Circle size={32} />
            </View>
          </Skeleton.Group>
          <View style={styles.gap} />
          <PoolCardSkeleton />
          <View style={styles.gap} />
          <TableSkeleton rows={3} />
          <View style={styles.gap} />
          <PickListSkeleton rows={3} />
          <View style={styles.gap} />
          <SummarySkeleton rows={3} />
          <View style={styles.gap} />
          <ProfileSkeleton />
        </Section>

        <Section title="Buttons (existing)">
          <Button label="Make your pick" size="medium" onPress={() => {}} />
        </Section>
      </Animated.ScrollView>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type, elevation }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  content: { paddingBottom: space.huge },
  section: { paddingHorizontal: layout.gutter, paddingTop: space.xxl, gap: space.sm },
  sectionTitle: { ...type.footnoteStrong, color: colors.textSecondary },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  gap: { height: space.lg },
  note: { ...type.subhead, color: colors.textPrimary },
  hero: { backgroundColor: colors.brand, borderRadius: radius.lg, padding: space.lg },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, padding: space.lg, ...elevation.flat },
  box: {
    height: 360,
    marginTop: space.sm,
    backgroundColor: colors.bg,
    borderRadius: radius.lg,
    ...elevation.flat,
  },
  stepper: { flexDirection: 'row', alignItems: 'center' },
  centerSelf: { alignSelf: 'center' },
}));
