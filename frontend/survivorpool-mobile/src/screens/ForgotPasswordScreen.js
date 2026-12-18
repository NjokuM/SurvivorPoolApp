// Reset password, reached from Sign in. Two steps on one screen: email,
// then the emailed 6-digit code and a new password. Rebuilt on the Sign in
// screen's parts (Michael, 2026-12-17).
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, View } from 'react-native';
import apiService from '../api/apiService';
import { describeError } from '../api/errors';
import Button from '../components/Button';
import IconButton from '../components/IconButton';
import ScreenHeader from '../components/ScreenHeader';
import TextField from '../components/TextField';
import InlineError from '../components/feedback/InlineError';
import { MIN_PASSWORD_LENGTH, PASSWORD_TOO_SHORT } from '../config/password';
import { makeStyles, fontScale } from '../theme';

export default function ForgotPasswordScreen({ route, navigation }) {
  const styles = useStyles();
  const [step, setStep] = useState('email'); // 'email' -> 'reset'
  const [email, setEmail] = useState(route.params?.email || '');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const sendCode = async () => {
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email, like name@example.com.');
      return;
    }
    setIsLoading(true);
    try {
      await apiService.forgotPassword(email.trim());
      setStep('reset');
    } catch (e) {
      setError(describeError(e).message);
    } finally {
      setIsLoading(false);
    }
  };

  const resetPassword = async () => {
    setError(null);
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit code from the email.');
      return;
    }
    if (newPassword.length < MIN_PASSWORD_LENGTH) {
      setError(PASSWORD_TOO_SHORT);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The passwords don’t match.');
      return;
    }
    setIsLoading(true);
    try {
      const result = await apiService.resetPassword(email.trim(), code.trim(), newPassword);
      navigation.reset({ index: 0, routes: [{ name: 'Main', params: { userId: result.user.id } }] });
    } catch (e) {
      setError(describeError(e).message);
    } finally {
      setIsLoading(false);
    }
  };

  const isEmailStep = step === 'email';

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Reset password" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.column}>
            <Text accessibilityRole="header" maxFontSizeMultiplier={fontScale.body} style={styles.title}>
              {isEmailStep ? 'Forgot your password?' : 'Check your email'}
            </Text>
            <Text maxFontSizeMultiplier={fontScale.body} style={styles.body}>
              {isEmailStep
                ? 'We’ll email you a code to reset it.'
                : `If there’s an account for ${email.trim()}, we’ve sent it a 6-digit code. It expires in 15 minutes.`}
            </Text>

            {isEmailStep ? (
              <TextField
                style={styles.firstField}
                label="Email"
                placeholder="name@example.com"
                value={email}
                onChangeText={setEmail}
                editable={!isLoading}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                textContentType="emailAddress"
                autoComplete="email"
                returnKeyType="send"
                onSubmitEditing={sendCode}
              />
            ) : (
              <>
                <TextField
                  style={styles.firstField}
                  label="Code"
                  value={code}
                  onChangeText={setCode}
                  editable={!isLoading}
                  keyboardType="number-pad"
                  maxLength={6}
                  textContentType="oneTimeCode"
                  autoComplete="one-time-code"
                />
                <TextField
                  style={styles.fieldGap}
                  label="New password"
                  helper={`At least ${MIN_PASSWORD_LENGTH} characters.`}
                  value={newPassword}
                  onChangeText={setNewPassword}
                  editable={!isLoading}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  autoComplete="new-password"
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
                <TextField
                  style={styles.fieldGap}
                  label="Confirm new password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  editable={!isLoading}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  textContentType="newPassword"
                  returnKeyType="go"
                  onSubmitEditing={resetPassword}
                />
              </>
            )}

            <View style={styles.beforeButton} />
            <InlineError message={error} style={styles.formError} />
            <Button
              label={isEmailStep ? 'Send code' : 'Reset password'}
              onPress={isEmailStep ? sendCode : resetPassword}
              loading={isLoading}
            />
            {!isEmailStep ? (
              <Button variant="text" size="small" label="Send a new code" onPress={sendCode} disabled={isLoading} style={styles.secondary} />
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, layout, type }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingTop: space.lg, paddingHorizontal: layout.gutter, paddingBottom: space.xxxl },
  column: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
  title: { ...type.title2, color: colors.textPrimary },
  body: { ...type.subhead, color: colors.textSecondary, marginTop: space.xs },
  firstField: { marginTop: space.xl },
  fieldGap: { marginTop: space.md },
  beforeButton: { height: space.xxl },
  formError: { marginBottom: space.sm },
  secondary: { alignSelf: 'center', marginTop: space.md },
}));
