// Shared chrome for a multi-step flow (create-pool.md 4): a 44pt header with
// Back and "Step n of N", a 4pt progress bar, the step title, the content
// and an optional sticky bottom bar that rises with the keyboard.
//
// <StepLayout
//   step={2} total={3}
//   title="How do you want to play?"
//   onBack={...} backDisabled
//   bottom={<Button ... />}      optional; rendered inside a BottomBar
//   scrollRef                    optional ref to the content ScrollView
// >
//   ...content
// </StepLayout>
import { useEffect, useRef } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import ScreenHeader from './ScreenHeader';
import BottomBar from './BottomBar';
import useReduceMotion from '../hooks/useReduceMotion';
import useKeyboardShown from '../hooks/useKeyboardShown';
import { useTheme, makeStyles, fontScale } from '../theme';

function ProgressBar({ step, total }) {
  const { motion } = useTheme();
  const styles = useStyles();
  const reduceMotion = useReduceMotion();
  // Grows from the previous step's width to this one's.
  const progress = useRef(new Animated.Value(Math.max(step - 1, 0) / total)).current;

  useEffect(() => {
    const to = step / total;
    if (reduceMotion) {
      progress.setValue(to);
      return;
    }
    Animated.timing(progress, {
      toValue: to,
      duration: motion.base,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [step, total, reduceMotion, progress, motion.base]);

  const width = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });

  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: step }}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Animated.View style={[styles.fill, { width }]} />
    </View>
  );
}

export default function StepLayout({ step, total, title, onBack, backDisabled = false, bottom, scrollRef, children }) {
  const styles = useStyles();
  const keyboardShown = useKeyboardShown();
  const caption = `Step ${step} of ${total}`;

  return (
    <View style={styles.screen}>
      <ScreenHeader step={caption} onBack={backDisabled ? () => {} : onBack} />
      <ProgressBar step={step} total={total} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView
          ref={scrollRef}
          style={styles.flex}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.column}>
            {/* Read as one: "Step 2 of 3, How do you want to play?" */}
            <Text
              accessibilityRole="header"
              accessibilityLabel={`${caption}, ${title}`}
              maxFontSizeMultiplier={fontScale.body}
              numberOfLines={2}
              style={styles.title}
            >
              {title}
            </Text>
            {children}
          </View>
        </ScrollView>
        {bottom ? <BottomBar safeArea={!keyboardShown}>{bottom}</BottomBar> : null}
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  track: {
    height: layout.progressHeight,
    marginHorizontal: layout.gutter,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceSunken,
    overflow: 'hidden',
  },
  fill: { height: layout.progressHeight, borderRadius: radius.full, backgroundColor: colors.brandText },
  content: { flexGrow: 1, paddingHorizontal: layout.gutter, paddingTop: space.lg, paddingBottom: space.xxl },
  column: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  title: { ...type.title2, color: colors.textPrimary, marginBottom: space.lg },
}));
