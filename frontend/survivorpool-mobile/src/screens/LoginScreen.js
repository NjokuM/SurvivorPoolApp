// Sign in (internal-docs/design/specs/screens/sign-in.md).
// Root of the signed-out stack: login mark, wordmark, tagline, email and
// password, form error, Sign in, then Apple (iOS) and Google, and the footer.
// Appearance follows the system / Profile; there is no theme toggle here.
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GoogleSignin, isSuccessResponse, isErrorWithCode, statusCodes } from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import { useTheme, makeStyles, fontScale, weight } from '../theme';
import apiService from '../api/apiService';
import { describeError } from '../api/errors';
import Button from '../components/Button';
import TextField from '../components/TextField';
import IconButton from '../components/IconButton';
import GoogleSignInButton from '../components/GoogleSignInButton';
import InlineError from '../components/feedback/InlineError';
import { toast } from '../components/feedback/toast';

const LOGIN_MARK = require('../../assets/brand/login-mark.png');

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_INVALID = 'Enter a valid email, like name@example.com.';
const WRONG_CREDENTIALS = 'Email or password is wrong.';
const SOCIAL_FALLBACK = 'Sign-in didn’t complete. Try again.';

export default function LoginScreen({ navigation, route }) {
  const { colors, isDark, layout, space, radius, type } = useTheme();
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();

  const [email, setEmail] = useState(route?.params?.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailError, setEmailError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isAppleLoading, setIsAppleLoading] = useState(false);
  // One form-level message above Sign in, for every sign-in method.
  const [formError, setFormError] = useState(null);
  const passwordRef = useRef(null);

  const busy = isLoading || isGoogleLoading || isAppleLoading;
  const emailValid = EMAIL_PATTERN.test(email.trim());
  const canSignIn = emailValid && password.length > 0;

  // Signed out after the session expired: say so once on arrival.
  useEffect(() => {
    if (route?.params?.sessionExpired) {
      toast.info('You’ve been signed out', { detail: 'Your session has expired. Sign in again.' });
    }
  }, [route?.params?.sessionExpired]);

  const goToMain = (userId) => {
    navigation.reset({
      index: 0,
      routes: [{ name: 'Main', params: { userId } }],
    });
  };

  const handleLogin = async () => {
    if (!canSignIn || busy) return;

    setFormError(null);
    setIsLoading(true);

    try {
      const response = await apiService.login(email, password);

      if (response.success) {
        goToMain(response.user.id);
      } else {
        setFormError(describeError({ detail: response.message }, { fallback: WRONG_CREDENTIALS }).message);
      }
    } catch (error) {
      setFormError(describeError(error).message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setIsGoogleLoading(true);
    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();

      if (!isSuccessResponse(response)) {
        // User cancelled the flow.
        return;
      }

      const result = await apiService.loginWithGoogle(response.data.idToken);
      if (result.success) {
        goToMain(result.user.id);
      } else {
        setFormError(describeError({ detail: result.message }, { fallback: SOCIAL_FALLBACK }).message);
      }
    } catch (error) {
      if (!isErrorWithCode(error) || error.code !== statusCodes.SIGN_IN_CANCELLED) {
        setFormError(describeError(error, { fallback: SOCIAL_FALLBACK }).message);
      }
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleAppleSignIn = async () => {
    if (busy) return;
    setFormError(null);
    setIsAppleLoading(true);
    try {
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });

      const result = await apiService.loginWithApple(
        credential.identityToken,
        credential.email,
        credential.fullName?.givenName,
        credential.fullName?.familyName
      );
      if (result.success) {
        goToMain(result.user.id);
      } else {
        setFormError(describeError({ detail: result.message }, { fallback: SOCIAL_FALLBACK }).message);
      }
    } catch (error) {
      if (error.code !== 'ERR_REQUEST_CANCELED') {
        setFormError(describeError(error, { fallback: SOCIAL_FALLBACK }).message);
      }
    } finally {
      setIsAppleLoading(false);
    }
  };

  const markGap = height >= layout.tallScreen ? space.huge : space.xxxl;
  // "Forgot password?" sits at its text height in the label row; the slop
  // takes its touch area to 44.
  const linkSlop = (layout.hitTarget - type.footnote.lineHeight) / 2;
  const inlineLinkHitSlop = { top: linkSlop, bottom: linkSlop, left: space.sm, right: space.sm };

  return (
    <View style={styles.screen}>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.bg} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: insets.top + space.lg, paddingBottom: insets.bottom + space.lg },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.column}>
            {/* Brand block */}
            <View style={styles.brand}>
              <View style={styles.mark} accessible={false} importantForAccessibility="no-hide-descendants">
                <Image source={LOGIN_MARK} style={styles.markImage} />
                {isDark && <View pointerEvents="none" style={styles.markHairline} />}
              </View>
              <Text accessibilityRole="header" maxFontSizeMultiplier={fontScale.body} style={styles.wordmark}>
                Survivor Pool
              </Text>
              <Text maxFontSizeMultiplier={fontScale.body} style={styles.tagline}>
                Pick a team each week. Outlast your mates.
              </Text>
            </View>

            <View style={{ height: markGap }} />

            {/* Form */}
            <TextField
              label="Email"
              placeholder="name@example.com"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                setEmailError(null);
                setFormError(null);
              }}
              onBlur={() => {
                if (email.trim() && !EMAIL_PATTERN.test(email.trim())) setEmailError(EMAIL_INVALID);
              }}
              error={emailError}
              editable={!busy}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="emailAddress"
              autoComplete="email"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => passwordRef.current?.focus()}
            />

            <TextField
              ref={passwordRef}
              style={styles.fieldGap}
              label="Password"
              labelAccessory={
                <Button
                  variant="text"
                  size="small"
                  label="Forgot password?"
                  disabled={busy}
                  onPress={() => navigation.navigate('ForgotPassword', { email })}
                  style={styles.inlineLink}
                  hitSlop={inlineLinkHitSlop}
                />
              }
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                setFormError(null);
              }}
              editable={!busy}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="password"
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={handleLogin}
              trailing={
                <IconButton
                  icon={showPassword ? 'hidePassword' : 'showPassword'}
                  label={showPassword ? 'Hide password' : 'Show password'}
                  size="sm"
                  placement="inline"
                  onPress={() => setShowPassword((v) => !v)}
                />
              }
            />

            <View style={styles.beforeButton} />
            <InlineError message={formError} style={styles.formError} />

            <Button
              label="Sign in"
              onPress={handleLogin}
              loading={isLoading}
              disabled={!canSignIn || (busy && !isLoading)}
            />

            <View style={styles.divider} accessible={false} importantForAccessibility="no-hide-descendants">
              <View style={styles.dividerLine} />
              <Text maxFontSizeMultiplier={fontScale.body} style={styles.dividerText}>
                or
              </Text>
              <View style={styles.dividerLine} />
            </View>

            {Platform.OS === 'ios' && (
              <View style={styles.socialGap} pointerEvents={busy ? 'none' : 'auto'}>
                {isAppleLoading ? (
                  // Same-size box with a spinner: the native button can't show one.
                  <View
                    style={[styles.appleButton, styles.applePlaceholder]}
                    accessible
                    accessibilityRole="button"
                    accessibilityLabel="Continue with Apple"
                    accessibilityState={{ busy: true, disabled: true }}
                  >
                    <ActivityIndicator color={colors.textPrimary} />
                  </View>
                ) : (
                  <AppleAuthentication.AppleAuthenticationButton
                    buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
                    buttonStyle={
                      isDark
                        ? AppleAuthentication.AppleAuthenticationButtonStyle.WHITE
                        : AppleAuthentication.AppleAuthenticationButtonStyle.BLACK
                    }
                    cornerRadius={radius.md}
                    style={styles.appleButton}
                    onPress={handleAppleSignIn}
                  />
                )}
              </View>
            )}

            <GoogleSignInButton onPress={handleGoogleSignIn} loading={isGoogleLoading} disabled={busy && !isGoogleLoading} />

            <View style={styles.footer}>
              <Text maxFontSizeMultiplier={fontScale.body} style={styles.footerText}>
                New to Survivor Pool?
              </Text>
              <Button
                variant="text"
                size="medium"
                label="Create account"
                disabled={busy}
                onPress={() => navigation.navigate('Signup')}
                style={styles.footerLink}
              />
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, radius, layout, type }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  // Vertically centred when the content is shorter than the screen.
  scroll: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: layout.gutter },
  column: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },

  brand: { alignItems: 'center' },
  mark: {
    width: layout.loginMark,
    height: layout.loginMark,
    borderRadius: radius.loginMark,
    overflow: 'hidden',
  },
  markImage: { width: layout.loginMark, height: layout.loginMark },
  // Dark mode only: the navy top edge disappears into bg (4.6).
  markHairline: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: radius.loginMark,
    borderWidth: 1,
    borderColor: colors.border,
  },
  wordmark: {
    ...type.title1,
    fontWeight: weight.semibold, // title1 size at semibold (4.6)
    color: colors.brandText,
    textAlign: 'center',
    marginTop: space.md,
  },
  tagline: { ...type.subhead, color: colors.textSecondary, textAlign: 'center', marginTop: space.xs },

  fieldGap: { marginTop: space.md },
  inlineLink: { minHeight: type.footnote.lineHeight, paddingHorizontal: 0 },
  beforeButton: { height: space.xxl },
  formError: { marginBottom: space.sm },

  divider: { flexDirection: 'row', alignItems: 'center', marginVertical: space.lg },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  dividerText: { ...type.footnote, color: colors.textSecondary, marginHorizontal: space.md },

  socialGap: { marginBottom: space.sm },
  appleButton: { height: layout.socialButtonHeight, width: '100%', borderRadius: radius.md },
  applePlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    overflow: 'hidden',
  },

  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: space.xs,
  },
  footerText: { ...type.subhead, color: colors.textSecondary },
  footerLink: { paddingHorizontal: space.xs },
}));
