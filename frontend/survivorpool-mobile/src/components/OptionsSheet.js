// OptionsSheet: a short list of choices from the bottom of the screen, for
// Android where there's no system action sheet (iOS uses ActionSheetIOS).
// First use: the profile photo's Take / Choose / Remove (Michael,
// 2026-12-17).
//
// Props:
//   visible, onClose
//   title     small header text
//   options   [{ label, onPress, destructive }]
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ListGroup from './ListGroup';
import ListRow from './ListRow';
import { makeStyles, fontScale } from '../theme';

export default function OptionsSheet({ visible, onClose, title, options = [] }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        {title ? (
          <Text maxFontSizeMultiplier={fontScale.body} style={styles.title}>
            {title}
          </Text>
        ) : null}
        <ListGroup>
          {options.map((o) => (
            <ListRow
              key={o.label}
              title={o.label}
              destructive={o.destructive}
              onPress={() => {
                onClose();
                o.onPress();
              }}
            />
          ))}
        </ListGroup>
        <ListGroup style={styles.cancel}>
          <ListRow title="Cancel" strong onPress={onClose} />
        </ListGroup>
      </View>
    </Modal>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type }) => ({
  scrim: { flex: 1, backgroundColor: colors.overlay },
  sheet: {
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: space.lg,
    paddingHorizontal: layout.gutter,
  },
  title: { ...type.footnoteStrong, color: colors.textSecondary, textAlign: 'center', marginBottom: space.md },
  cancel: { marginTop: space.sm },
}));
