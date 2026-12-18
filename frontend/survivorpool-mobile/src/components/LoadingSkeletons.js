// Loading skeletons for whole screens (design-system.md 7.17), built from
// the primitives in Skeleton.js. Each is one Skeleton.Group ("Loading",
// busy) with the shapes hidden from accessibility.
//
//   PoolCardSkeleton   My pools card
//   TableSkeleton      { variant: 'points' | 'survivor' | 'teams', rows = 8 }
//   PickListSkeleton   { rows = 6 }
//   SummarySkeleton    { rows = 8 }
//   ProfileSkeleton
import { StyleSheet, View } from 'react-native';
import ListGroup from './ListGroup';
import Skeleton from './Skeleton';
import { TableHeader } from './TableRow';
import { useTheme, makeStyles } from '../theme';

const { Bar, Circle, Row, Group } = Skeleton;

// My pools card (not specced in detail yet): title, subtitle, status pill.
export function PoolCardSkeleton({ style }) {
  const styles = useStyles();
  const { layout } = useTheme();
  return (
    <Group style={[styles.card, style]}>
      <View style={styles.cardTop}>
        <Bar width={140} height={16} />
        <Bar width={72} height={layout.pillHeight} radius="full" />
      </View>
      <Bar width={160} height={12} />
      <View style={styles.cardBottom}>
        <Bar width={96} height={12} />
        <Bar width={64} height={12} />
      </View>
    </Group>
  );
}

// table.md 4: header row drawn for real, 8 rows of rank / name / right bars.
export function TableSkeleton({ variant = 'points', rows = 8, style }) {
  const styles = useStyles();
  return (
    <Group style={style}>
      <View style={styles.tableContainer}>
        <TableHeader variant={variant} />
        {Array.from({ length: rows }, (_, i) => (
          <View key={i} style={[styles.tableRow, i < rows - 1 && styles.tableDivider]}>
            <Bar width={16} height={14} />
            <Bar width={96} height={16} />
            <View style={styles.flex} />
            <Bar width={120} height={14} />
          </View>
        ))}
      </View>
    </Group>
  );
}

// make-pick.md 3: a day-header bar, then 6 fixture rows.
export function PickListSkeleton({ rows = 6, style }) {
  const styles = useStyles();
  return (
    <Group style={style}>
      <View style={styles.dayHeader}>
        <Bar width={120} height={12} />
      </View>
      <View style={styles.groupContainer}>
        {Array.from({ length: rows }, (_, i) => (
          <View key={i} style={[styles.fixtureRow, i < rows - 1 && styles.fixtureDivider]}>
            <View style={styles.fixtureSide}>
              <Circle size={24} />
              <Bar width={72} height={14} />
            </View>
            <Bar width={32} height={14} />
            <View style={[styles.fixtureSide, styles.fixtureSideEnd]}>
              <Bar width={72} height={14} />
              <Circle size={24} />
            </View>
          </View>
        ))}
      </View>
    </Group>
  );
}

// pool-summary.md 3.2: brand hero with light bars, then 8 player rows. The
// trailing shape is the TeamResultChip (Michael's Change 2), not a bar.
export function SummarySkeleton({ rows = 8, style }) {
  const styles = useStyles();
  const { layout, space } = useTheme();
  return (
    <Group style={style}>
      <View style={styles.hero}>
        <View style={styles.heroPick}>
          <Circle size={layout.crest.hero} tone="onBrand" />
          <View style={styles.heroText}>
            <Bar width={140} height={20} tone="onBrand" />
            <Bar width={100} height={14} tone="onBrand" />
          </View>
        </View>
        <View style={styles.heroDivider} />
        <View style={styles.heroStats}>
          {[0, 1].map((i) => (
            <View key={i} style={styles.heroStat}>
              <Bar width={48} height={22} tone="onBrand" />
              <Bar width={40} height={12} tone="onBrand" />
            </View>
          ))}
        </View>
      </View>
      <View style={{ height: space.xxl }} />
      <ListGroup>
        {Array.from({ length: rows }, (_, i) => (
          <Row
            key={i}
            leadingSize={layout.avatar.sm}
            subtitleWidth={0}
            trailingWidth={layout.chip.minWidth}
            trailingHeight={layout.chip.height}
            trailingRadius="inner"
          />
        ))}
      </ListGroup>
    </Group>
  );
}

// Profile: avatar 64, name and email bars, then a settings group.
export function ProfileSkeleton({ style }) {
  const styles = useStyles();
  const { layout } = useTheme();
  return (
    <Group style={style}>
      <View style={styles.profileTop}>
        <Circle size={layout.avatar.lg} />
        <Bar width={120} height={20} />
        <Bar width={160} height={12} />
      </View>
      <ListGroup>
        {[0, 1, 2, 3].map((i) => (
          <Row key={i} leadingSize={layout.squircle} subtitleWidth={0} titleWidth={140} />
        ))}
      </ListGroup>
    </Group>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, elevation }) => ({
  flex: { flex: 1 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.md,
    ...elevation.flat,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  groupContainer: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...elevation.flat,
  },
  tableContainer: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...elevation.flat,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    minHeight: layout.rowMinHeight,
    paddingHorizontal: layout.table.rowPadding,
  },
  tableDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  dayHeader: { paddingHorizontal: space.lg, paddingBottom: space.sm },
  fixtureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: layout.rowMinHeightWithSubtitle,
    paddingHorizontal: space.md,
  },
  fixtureDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  fixtureSide: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  fixtureSideEnd: { justifyContent: 'flex-end' },
  hero: { backgroundColor: colors.brand, borderRadius: radius.lg, padding: space.lg },
  heroPick: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  heroText: { gap: space.sm },
  heroDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.onBrandDivider,
    marginVertical: space.md,
  },
  heroStats: { flexDirection: 'row', gap: space.lg },
  heroStat: { flex: 1, gap: space.xs },
  profileTop: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl },
}));
