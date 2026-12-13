import { View, Text, TextInput, TouchableOpacity, ScrollView, StatusBar, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/colors';
import apiService from '../api/apiService';
import { MIN_PASSWORD_LENGTH } from '../config/password';
import { createStyles } from './styles/ChangePasswordScreen.styles';
import { describeError } from '../api/errors';
import InlineError from '../components/feedback/InlineError';
import { toast } from '../components/feedback/toast';
import { space } from '../theme';

const fieldErrorStyle = { marginTop: space.xs };

// Field messages (voice.md 6.1). Each returns null when the value is fine.
const checkCurrent = (current) => (current ? null : 'Enter your current password.');
const checkNew = (next, current) => {
  if (!next) return 'Enter a new password.';
  if (next.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (current && next === current) return "Choose a password you haven't used here.";
  return null;
};
const checkConfirm = (confirm, next) => (confirm && confirm === next ? null : "Passwords don't match.");

export default function ChangePasswordScreen({ navigation }) {
  const { colors } = useTheme();
  const styles = createStyles(colors);
  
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
        toast.error("Couldn't change your password", { error });
      }
    } finally {
      setSaving(false);
    }
  };

  const canSubmit = currentPassword && newPassword && confirmPassword && isPasswordValid && newPassword === confirmPassword && newPassword !== currentPassword;

  return (
    <View style={styles.container}>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.background} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Change Password</Text>
        <View style={{ width: 40 }} />
      </View>

      <KeyboardAvoidingView 
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Security Icon */}
          <View style={styles.iconSection}>
            <View style={styles.iconContainer}>
              <Ionicons name="shield-checkmark" size={40} color={colors.accent} />
            </View>
            <Text style={styles.iconSubtitle}>
              Choose a strong password to protect your account
            </Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            {/* Current Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Current Password</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter current password"
                  placeholderTextColor={colors.placeholder}
                  value={currentPassword}
                  onChangeText={(text) => {
                    setCurrentPassword(text);
                    setFieldError('current', null);
                  }}
                  onBlur={() => setFieldError('current', checkCurrent(currentPassword))}
                  textContentType="password"
                  autoComplete="current-password"
                  secureTextEntry={!showCurrent}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity 
                  style={styles.eyeButton}
                  onPress={() => setShowCurrent(!showCurrent)}
                  accessibilityRole="button"
                  accessibilityLabel={showCurrent ? 'Hide password' : 'Show password'}
                >
                  <Ionicons 
                    name={showCurrent ? 'eye-off' : 'eye'} 
                    size={20} 
                    color={colors.textMuted} 
                  />
                </TouchableOpacity>
              </View>
              <InlineError message={errors.current} style={fieldErrorStyle} />
            </View>

            {/* New Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>New Password</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Enter new password"
                  placeholderTextColor={colors.placeholder}
                  value={newPassword}
                  onChangeText={(text) => {
                    setNewPassword(text);
                    setFieldError('next', null);
                  }}
                  onBlur={() => setFieldError('next', checkNew(newPassword, currentPassword))}
                  textContentType="newPassword"
                  autoComplete="new-password"
                  secureTextEntry={!showNew}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity 
                  style={styles.eyeButton}
                  onPress={() => setShowNew(!showNew)}
                  accessibilityRole="button"
                  accessibilityLabel={showNew ? 'Hide password' : 'Show password'}
                >
                  <Ionicons 
                    name={showNew ? 'eye-off' : 'eye'} 
                    size={20} 
                    color={colors.textMuted} 
                  />
                </TouchableOpacity>
              </View>
              <InlineError message={errors.next} style={fieldErrorStyle} />
            </View>

            {/* Password Requirements */}
            {newPassword.length > 0 && (
              <View style={styles.requirementsCard}>
                <Text style={styles.requirementsTitle}>Password requirements</Text>
                <View style={styles.requirementItem}>
                  <Ionicons 
                    name={passwordChecks.length ? 'checkmark-circle' : 'ellipse-outline'} 
                    size={18} 
                    color={passwordChecks.length ? colors.success : colors.textMuted} 
                  />
                  <Text style={[
                    styles.requirementText,
                    passwordChecks.length && styles.requirementMet
                  ]}>
                    At least {MIN_PASSWORD_LENGTH} characters
                  </Text>
                </View>
              </View>
            )}

            {/* Confirm Password */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirm New Password</Text>
              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  placeholder="Confirm new password"
                  placeholderTextColor={colors.placeholder}
                  value={confirmPassword}
                  onChangeText={(text) => {
                    setConfirmPassword(text);
                    setFieldError('confirm', null);
                  }}
                  onBlur={() => setFieldError('confirm', confirmPassword ? checkConfirm(confirmPassword, newPassword) : null)}
                  textContentType="newPassword"
                  autoComplete="new-password"
                  secureTextEntry={!showConfirm}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
                <TouchableOpacity 
                  style={styles.eyeButton}
                  onPress={() => setShowConfirm(!showConfirm)}
                  accessibilityRole="button"
                  accessibilityLabel={showConfirm ? 'Hide password' : 'Show password'}
                >
                  <Ionicons 
                    name={showConfirm ? 'eye-off' : 'eye'} 
                    size={20} 
                    color={colors.textMuted} 
                  />
                </TouchableOpacity>
              </View>
              <InlineError message={errors.confirm} style={fieldErrorStyle} />
            </View>
          </View>

          {/* Submit Button */}
          <TouchableOpacity 
            style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
            onPress={handleChangePassword}
            disabled={!canSubmit || saving}
          >
            {saving ? (
              <ActivityIndicator size="small" color={colors.textOnAccent} />
            ) : (
              <Text style={styles.submitButtonText}>Change Password</Text>
            )}
          </TouchableOpacity>

          {/* Security Note */}
          <View style={styles.securityNote}>
            <Ionicons name="information-circle" size={18} color={colors.textMuted} />
            <Text style={styles.securityNoteText}>
              You'll be logged out of all other devices after changing your password.
            </Text>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
