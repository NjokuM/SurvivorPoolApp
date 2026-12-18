// Create account. Rebuilt on the Sign in screen's parts (Michael,
// 2026-12-17): TextFields with labels above, one primary button, a text
// link back to Sign in. Copy per voice.md (sentence case, "Create account").
import { useRef, useState } from 'react';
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

export default function SignupScreen({ navigation }) {
  const styles = useStyles();
  const [firstname, setFirstname] = useState('');
  const [lastname, setLastname] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  const lastRef = useRef(null);
  const userRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmRef = useRef(null);

  const handleSignup = async () => {
    setError(null);
    if (!email.trim() || !username.trim() || !password || !firstname.trim() || !lastname.trim()) {
      setError('Fill in every field.');
      return;
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(PASSWORD_TOO_SHORT);
      return;
    }
    if (password !== confirmPassword) {
      setError('The passwords don’t match.');
      return;
    }

    setIsLoading(true);
    try {
      const result = await apiService.signup({
        userName: username.trim(),
        email: email.trim(),
        password,
        firstName: firstname.trim(),
        lastName: lastname.trim(),
      });
      navigation.reset({ index: 0, routes: [{ name: 'Main', params: { userId: result.user_id } }] });
    } catch (e) {
      setError(describeError(e).message);
    } finally {
      setIsLoading(false);
    }
  };

  const eye = (
    <IconButton
      icon={showPassword ? 'hidePassword' : 'showPassword'}
      label={showPassword ? 'Hide password' : 'Show password'}
      size="sm"
      placement="inline"
      onPress={() => setShowPassword((v) => !v)}
    />
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Create account" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.column}>
            <View style={styles.nameRow}>
              <TextField
                style={styles.half}
                label="First name"
                value={firstname}
                onChangeText={setFirstname}
                editable={!isLoading}
                textContentType="givenName"
                autoComplete="name-given"
                returnKeyType="next"
                blurOnSubmit={false}
                onSubmitEditing={() => lastRef.current?.focus()}
              />
              <TextField
                ref={lastRef}
                style={styles.half}
                label="Last name"
                value={lastname}
                onChangeText={setLastname}
                editable={!isLoading}
                textContentType="familyName"
                autoComplete="name-family"
                returnKeyType="next"
                blurOnSubmit={false}
                onSubmitEditing={() => userRef.current?.focus()}
              />
            </View>
            <TextField
              ref={userRef}
              style={styles.fieldGap}
              label="Username"
              helper="Other players see this."
              value={username}
              onChangeText={setUsername}
              editable={!isLoading}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="username"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => emailRef.current?.focus()}
            />
            <TextField
              ref={emailRef}
              style={styles.fieldGap}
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
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => passwordRef.current?.focus()}
            />
            <TextField
              ref={passwordRef}
              style={styles.fieldGap}
              label="Password"
              helper={`At least ${MIN_PASSWORD_LENGTH} characters.`}
              value={password}
              onChangeText={setPassword}
              editable={!isLoading}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="newPassword"
              autoComplete="new-password"
              returnKeyType="next"
              blurOnSubmit={false}
              onSubmitEditing={() => confirmRef.current?.focus()}
              trailing={eye}
            />
            <TextField
              ref={confirmRef}
              style={styles.fieldGap}
              label="Confirm password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              editable={!isLoading}
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="newPassword"
              returnKeyType="go"
              onSubmitEditing={handleSignup}
            />

            <View style={styles.beforeButton} />
            <InlineError message={error} style={styles.formError} />
            <Button label="Create account" onPress={handleSignup} loading={isLoading} />

            <View style={styles.footer}>
              <Text maxFontSizeMultiplier={fontScale.body} style={styles.footerText}>
                Already have an account?
              </Text>
              <Button variant="text" size="small" label="Sign in" onPress={() => navigation.navigate('Login')} disabled={isLoading} />
            </View>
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
  nameRow: { flexDirection: 'row', gap: space.md },
  half: { flex: 1, minWidth: 0 },
  fieldGap: { marginTop: space.md },
  beforeButton: { height: space.xxl },
  formError: { marginBottom: space.sm },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap', marginTop: space.lg },
  footerText: { ...type.subhead, color: colors.textSecondary },
}));
