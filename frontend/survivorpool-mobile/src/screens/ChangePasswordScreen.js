import { View, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import apiService from '../api/apiService';
import { MIN_PASSWORD_LENGTH } from '../config/password';
import Button from '../components/Button';
import IconButton from '../components/IconButton';
import ScreenHeader from '../components/ScreenHeader';
import TextField from '../components/TextField';
import { describeError } from '../api/errors';
import { toast } from '../components/feedback/toast';
import { makeStyles } from '../theme';

// Field messages (voice.md 6.1). Each returns null when the value is fine.
const checkCurrent = (current) => (current ? null : 'Enter your current password.');
const checkNew = (next, current) => {
  if (!next) return 'Enter a new password.';
  if (next.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (current && next === current) return 'Choose a password you haven’t used here.';
  return null;
};
const checkConfirm = (confirm, next) => (confirm && confirm === next ? null : 'The passwords don’t match.');

export default function ChangePasswordScreen({ navigation }) {
  const styles = useStyles();
  
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Password visibility toggles
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Shown on blur or submit, cleared as soon as the value changes.
  const [errors, setErrors] = useState({});
  const setFieldError = (field, message) => setErrors((prev) => ({ ...prev, [field]: message }));

  const validatePassword = (password) => {
    const checks = {
      length: password.length >= MIN_PASSWORD_LENGTH,
    };
    return checks;
  };

  const passwordChecks = validatePassword(newPassword);
  const isPasswordValid = Object.values(passwordChecks).every(Boolean);

  const handleChangePassword = async () => {
    const nextErrors = {
      current: checkCurrent(currentPassword),
      next: checkNew(newPassword, currentPassword),
      confirm: checkConfirm(confirmPassword, newPassword),
    };
    setErrors(nextErrors);
    if (nextErrors.current || nextErrors.next || nextErrors.confirm) return;

    setSaving(true);
    try {
      await apiService.changePassword(currentPassword, newPassword);
      navigation.goBack();
      toast.success('Password changed');
    } catch (error) {
      const described = describeError(error);
      if (described.field === 'currentPassword') {
        setFieldError('current', described.message);
      } else {
        toast.error('Couldn’t change your password', { error });
      }
    } finally {
      setSaving(false);
    }
  };

  const canSubmit = currentPassword && newPassword && confirmPassword && isPasswordValid && newPassword === confirmPassword && newPassword !== currentPassword;

  const eye = (shown, toggle) => (
    <IconButton
      icon={shown ? 'hidePassword' : 'showPassword'}
      label={shown ? 'Hide password' : 'Show password'}
      size="sm"
      placement="inline"
      onPress={toggle}
    />
  );

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Change password" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <TextField
            label="Current password"
            value={currentPassword}
            onChangeText={(text) => {
              setCurrentPassword(text);
              setFieldError('current', null);
            }}
            onBlur={() => setFieldError('current', checkCurrent(currentPassword))}
            error={errors.current}
            editable={!saving}
            textContentType="password"
            autoComplete="current-password"
            secureTextEntry={!showCurrent}
            autoCapitalize="none"
            autoCorrect={false}
            trailing={eye(showCurrent, () => setShowCurrent((v) => !v))}
          />
          <TextField
            style={styles.fieldGap}
            label="New password"
            helper={`At least ${MIN_PASSWORD_LENGTH} characters.`}
            value={newPassword}
            onChangeText={(text) => {
              setNewPassword(text);
              setFieldError('next', null);
            }}
            onBlur={() => newPassword && setFieldError('next', checkNew(newPassword, currentPassword))}
            error={errors.next}
            editable={!saving}
            textContentType="newPassword"
            autoComplete="new-password"
            secureTextEntry={!showNew}
            autoCapitalize="none"
            autoCorrect={false}
            trailing={eye(showNew, () => setShowNew((v) => !v))}
          />
          <TextField
            style={styles.fieldGap}
            label="Confirm new password"
            value={confirmPassword}
            onChangeText={(text) => {
              setConfirmPassword(text);
              setFieldError('confirm', null);
            }}
            onBlur={() => confirmPassword && setFieldError('confirm', checkConfirm(confirmPassword, newPassword))}
            error={errors.confirm}
            editable={!saving}
            textContentType="newPassword"
            secureTextEntry={!showConfirm}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={handleChangePassword}
            trailing={eye(showConfirm, () => setShowConfirm((v) => !v))}
          />
          <View style={styles.beforeButton} />
          <Button label="Change password" onPress={handleChangePassword} loading={saving} disabled={!canSubmit} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, layout }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { flexGrow: 1, paddingTop: space.lg, paddingHorizontal: layout.gutter, paddingBottom: space.xxxl },
  fieldGap: { marginTop: space.md },
  beforeButton: { height: space.xxl },
}));
