// InviteQrSheet: a pool's invite as a QR code (Michael, 2026-12-18: a pub
// puts the QR up, people scan it to get the app and join). Scanning opens
// the app's "Join <pool>?" screen, or the landing page with the store
// buttons if the app isn't installed.
//
// The code is always drawn dark on white, in light and dark mode: phone
// cameras need the contrast and a light quiet zone to read it.
//
// Props: visible, onClose, poolName, code
import { useState } from 'react';
import { Modal, Pressable, Share, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import apiService from '../api/apiService';
import { shareMessage } from '../utils/createPool';
import Button from './Button';
import { useTheme, makeStyles, fontScale } from '../theme';

const QR_SIZE = 220;

export default function InviteQrSheet({ visible, onClose, poolName, code }) {
  const styles = useStyles();
  const { colors, space } = useTheme();
  const insets = useSafeAreaInsets();
  const [sharing, setSharing] = useState(false);
  const link = code ? apiService.poolInviteLink(code) : '';

  const share = async () => {
    setSharing(true);
    try {
      // Dismissing the share sheet does nothing; no toast after sharing.
      await Share.share({ message: shareMessage(poolName, code, link) });
    } catch (error) {
      if (__DEV__) console.warn('Share failed:', error);
    } finally {
      setSharing(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.scrim} onPress={onClose} accessibilityLabel="Close" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + space.lg }]}>
        <Text accessibilityRole="header" numberOfLines={2} maxFontSizeMultiplier={fontScale.body} style={styles.title}>
          {poolName}
        </Text>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.body}>
          Scan to join. People without the app are taken to the App Store or Google Play first.
        </Text>
        <View
          style={styles.qrCard}
          accessible
          accessibilityRole="image"
          accessibilityLabel={`QR code to join ${poolName}`}
        >
          {link ? <QRCode value={link} size={QR_SIZE} color={colors.qrInk} backgroundColor={colors.qrPaper} ecl="M" /> : null}
        </View>
        <Text maxFontSizeMultiplier={fontScale.body} style={styles.codeLabel}>
          Invite code
        </Text>
        <Text selectable maxFontSizeMultiplier={fontScale.display} style={styles.code}>
          {code}
        </Text>
        <View style={styles.actions}>
          <Button label="Share invite" icon="share" onPress={share} loading={sharing} />
          <Button label="Done" variant="text" size="medium" onPress={onClose} />
        </View>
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
    paddingTop: space.xl,
    paddingHorizontal: layout.gutter,
    alignItems: 'center',
  },
  title: { ...type.title3, color: colors.textPrimary, textAlign: 'center' },
  body: { ...type.subhead, color: colors.textSecondary, textAlign: 'center', marginTop: space.xs, maxWidth: 320 },
  // White in both themes - see the note at the top.
  qrCard: { backgroundColor: colors.qrPaper, padding: space.lg, borderRadius: radius.lg, marginTop: space.xl },
  codeLabel: { ...type.footnoteStrong, color: colors.textSecondary, marginTop: space.lg },
  code: { ...type.code, color: colors.textPrimary, marginTop: space.xs },
  actions: { alignSelf: 'stretch', gap: space.sm, marginTop: space.xl },
}));
