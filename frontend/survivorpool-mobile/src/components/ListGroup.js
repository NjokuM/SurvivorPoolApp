// ListGroup (design-system.md 7.5). One grouped container for anything that
// is a list: settings, players, picks, rules, members. Not a card per item.
//
// Props:
//   header          section header text (footnote semibold, sentence case)
//   headerTrailing  node at the right of the header row (e.g. a gameweek
//                   stepper or an "Adjust rules" text button). The header
//                   row is then 44 tall.
//   footer          footnote text under the container
//   children        rows. Every row except the last gets a divider: rows
//                   that take a `divider` prop (ListRow, TableRow,
//                   Skeleton.Row) receive divider={false} when last, unless
//                   the caller set it explicitly.
//   style, containerStyle
import { Children, cloneElement, isValidElement } from 'react';
import { Text, View } from 'react-native';
import { makeStyles, fontScale } from '../theme';

export default function ListGroup({ header, headerTrailing, footer, children, style, containerStyle, testID }) {
  const styles = useStyles();
  const rows = Children.toArray(children).filter(Boolean);

  return (
    <View style={style} testID={testID}>
      {(header || headerTrailing) && (
        <View style={headerTrailing ? styles.headerRow : styles.headerPlain}>
          {header ? (
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={fontScale.body}
              style={[styles.header, headerTrailing && styles.headerFlex]}
            >
              {header}
            </Text>
          ) : (
            <View style={styles.headerFlex} />
          )}
          {headerTrailing}
        </View>
      )}
      <View style={[styles.container, containerStyle]}>
        {rows.map((row, i) => {
          if (!isValidElement(row) || row.props.divider !== undefined) return row;
          return cloneElement(row, { divider: i < rows.length - 1 });
        })}
      </View>
      {footer ? (
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.footer}>
          {footer}
        </Text>
      ) : null}
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type, elevation }) => ({
  headerPlain: { paddingHorizontal: space.lg, paddingBottom: space.sm },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: layout.sectionHeaderHeight,
    paddingLeft: space.lg,
  },
  header: { ...type.footnoteStrong, color: colors.textSecondary },
  headerFlex: { flex: 1 },
  container: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    overflow: 'hidden',
    ...elevation.flat,
  },
  footer: {
    ...type.footnote,
    color: colors.textSecondary,
    paddingHorizontal: space.lg,
    paddingTop: space.sm,
  },
}));
