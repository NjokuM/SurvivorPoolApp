// ConfirmSheet (specs/toast-and-confirm-sheet.md section 3). Only before
// destructive or irreversible actions. Opened through useConfirmSheet(),
// rendered once by ConfirmSheetProvider.
//
// Toasts can't show above an iOS Modal, so errors here are inline and the
// caller's success toast runs in onDone, after the sheet has closed.
import { useEffect, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
  findNodeHandle,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Button from '../Button';
import TextField from '../TextField';
import InlineError from './InlineError';
import { describeError } from '../../api/errors';
import { useTheme, makeStyles, fontScale } from '../../theme';

const DEFAULT_MISMATCH = 'Type your username exactly as shown.';
const PERMANENT_HINT = "Can't be undone";

export default function ConfirmSheet({ request, onClosed }) {
  const {
    title,
    body,
    confirmLabel,
    requireText,
    requireTextLabel,
    requireTextMismatch = DEFAULT_MISMATCH,
    errorTitle,
    permanent = false,
    onConfirm,
  } = request;

  const { colors, isDark, layout, motion, space } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const [typed, setTyped] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [sheetHeight, setSheetHeight] = useState(height);
  const [reduceMotion, setReduceMotion] = useState(false);
  const progress = useRef(new Animated.Value(0)).current;
  const titleRef = useRef(null);
  const closing = useRef(false);

  const matches = !requireText || typed.trim() === requireText;
  const wide = width > layout.maxContentWidth;

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      if (!alive) return;
      setReduceMotion(on);
      Animated.timing(progress, {
        toValue: 1,
        duration: motion.base,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start(() => {
        const node = titleRef.current && findNodeHandle(titleRef.current);
        if (node) AccessibilityInfo.setAccessibilityFocus(node);
      });
    });
    return () => {
      alive = false;
    };
  }, [progress, motion.base]);

  const close = (result) => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(progress, {
      toValue: 0,
      duration: motion.sheetOut,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => onClosed(result));
  };

  const cancel = () => {
    if (!loading) close('cancelled');
  };

  const confirm = async () => {
    if (loading) return;
    if (!matches) {
      setError(requireTextMismatch);
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await onConfirm?.();
      setLoading(false);
      close('confirmed');
    } catch (e) {
      setLoading(false);
      setError(`${errorTitle} ${describeError(e).message}`);
    }
  };

  const translateY = reduceMotion
    ? 0
    : progress.interpolate({ inputRange: [0, 1], outputRange: [sheetHeight, 0] });

  const bottomPad = Math.max(insets.bottom, space.lg) + space.lg;

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent onRequestClose={cancel}>
      <Animated.View style={[styles.scrim, { opacity: progress }]}>
        <Pressable
          style={styles.fill}
          onPress={cancel}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
          importantForAccessibility="no"
          accessible={false}
        />
      </Animated.View>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.anchor}
        pointerEvents="box-none"
      >
        <Animated.View
          accessibilityViewIsModal
          onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)}
          style={[
            styles.sheet,
            wide ? styles.sheetWide : null,
            {
              paddingBottom: wide ? space.xxl : bottomPad,
              marginBottom: wide ? space.xxl : 0,
              maxHeight: height - insets.top - space.xxl,
              borderTopWidth: isDark ? 1 : 0,
              borderColor: colors.border,
              opacity: reduceMotion ? progress : 1,
              transform: [{ translateY }],
            },
          ]}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            bounces={false}
            style={styles.scroll}
            contentContainerStyle={styles.content}
          >
            <Text ref={titleRef} style={styles.title} accessibilityRole="header" maxFontSizeMultiplier={fontScale.body}>
              {title}
            </Text>
            {body ? (
              <Text style={styles.body} maxFontSizeMultiplier={fontScale.body}>
                {body}
              </Text>
            ) : null}
            {requireText ? (
              <TextField
                label={requireTextLabel}
                value={typed}
                onChangeText={(text) => {
                  setTyped(text);
                  if (error === requireTextMismatch) setError(null);
                }}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="off"
                editable={!loading}
                returnKeyType="go"
                onSubmitEditing={confirm}
                style={styles.field}
              />
            ) : null}
            {error ? <InlineError message={error} style={styles.error} /> : null}
          </ScrollView>
          <View style={styles.buttons}>
            <Button
              variant="destructive"
              label={confirmLabel}
              onPress={confirm}
              loading={loading}
              disabled={!matches}
              accessibilityHint={permanent ? PERMANENT_HINT : undefined}
            />
            <Button variant="secondary" label="Cancel" onPress={cancel} disabled={loading} />
          </View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = makeStyles(({ colors, space, radius, type, layout, elevation }) => ({
  fill: { flex: 1 },
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: colors.overlay },
  anchor: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    ...elevation.raised,
    backgroundColor: colors.surfaceRaised,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingTop: space.xxl,
    paddingHorizontal: space.xl,
  },
  sheetWide: {
    width: layout.sheetMaxWidth,
    alignSelf: 'center',
    borderRadius: radius.lg,
  },
  scroll: { flexGrow: 0 },
  content: { flexGrow: 0 },
  title: { ...type.title3, color: colors.textPrimary },
  body: { ...type.body, color: colors.textSecondary, marginTop: space.sm },
  field: { marginTop: space.lg },
  error: { marginTop: space.lg },
  buttons: { marginTop: space.xxl, gap: space.sm },
}));
