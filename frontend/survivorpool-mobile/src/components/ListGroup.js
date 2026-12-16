// ListGroup (design-system.md 7.5). One grouped container for anything that
// is a list: settings, players, picks, rules, members. Not a card per item.
//
// Props:
//   header          section header text (footnote semibold, sentence case)
//   headerTrailing  node at the right of the header row (e.g. a gameweek
//                   stepper or an "Adjust rules" text button). The header
//                   row is then 44 tall.
//   footer          footnote text under the container
//   collapsed, onToggle  make the section collapsible: the whole header
//                   row toggles it, with a caret that turns; collapsed hides
//                   the rows and footer. `summary` shows in the header while
//                   collapsed (e.g. "12 gameweeks").
//   children        rows. Every row except the last gets a divider: rows
//                   that take a `divider` prop (ListRow, TableRow,
//                   Skeleton.Row) receive divider={false} when last, unless
//                   the caller set it explicitly.
//   style, containerStyle
import { Children, cloneElement, isValidElement } from 'react';
import { Pressable, Text, View } from 'react-native';
import Icon from './Icon';
import { makeStyles, fontScale } from '../theme';

export default function ListGroup({
  header,
  headerTrailing,
  footer,
  children,
  style,
  containerStyle,
  testID,
  collapsed = false,
  onToggle,
  summary,
}) {
  const styles = useStyles();
  const rows = Children.toArray(children).filter(Boolean);

  if (onToggle) {
    return (
      <View style={style} testID={testID}>
        <Pressable
          onPress={onToggle}
          accessibilityRole="button"
          accessibilityLabel={header}
          accessibilityState={{ expanded: !collapsed }}
          style={({ pressed }) => [styles.headerRow, styles.toggleRow, pressed && styles.togglePressed]}
        >
          <Text maxFontSizeMultiplier={fontScale.body} style={[styles.header, styles.headerFlex]}>
            {header}
          </Text>
          {collapsed && summary ? (
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.summary}>
              {summary}
            </Text>
          ) : null}
          <Icon name="expand" size="sm" style={collapsed ? styles.caretCollapsed : null} />
        </Pressable>
        {collapsed ? null : (
          <>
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
          </>
        )}
      </View>
    );
  }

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
  toggleRow: { paddingRight: space.lg, gap: space.sm, borderRadius: radius.md },
  togglePressed: { backgroundColor: colors.pressed },
  summary: { ...type.footnote, color: colors.textTertiary },
  caretCollapsed: { transform: [{ rotate: '-90deg' }] },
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
