import { View, Text, TextInput, TouchableOpacity, ScrollView, StatusBar, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/colors';
import apiService from '../api/apiService';
import { createStyles } from './styles/EditProfileScreen.styles';
import { describeError } from '../api/errors';
import { EmptyState } from '../components/EmptyState';
import InlineError from '../components/feedback/InlineError';
import { toast } from '../components/feedback/toast';
import { space } from '../theme';

const fieldErrorStyle = { marginTop: space.xs };

// Field messages (voice.md 6.1). Each returns null when the value is fine.
const checkUsername = (value) => (value.trim() ? null : 'Enter a username.');
const checkEmail = (value) => {
  if (!value.trim()) return 'Enter your email.';
  if (!value.includes('@')) return 'Enter a valid email, like name@example.com.';
  return null;
};

export default function EditProfileScreen({ route, navigation }) {
  const { userId } = route.params;
  const { colors } = useTheme();
  const styles = createStyles(colors);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState(null);
  
  // Form fields
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  // { kind, message } when the profile couldn't load
  const [loadError, setLoadError] = useState(null);
  // Shown on blur or submit, cleared as soon as the value changes.
  const [errors, setErrors] = useState({});
  const setFieldError = (field, message) => setErrors((prev) => ({ ...prev, [field]: message }));

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    setLoadError(null);
    try {
      const userData = await apiService.getUser(userId);
      setUser(userData);
      setUsername(userData.userName || '');
      setEmail(userData.email || '');
      setFirstName(userData.firstName || '');
      setLastName(userData.lastName || '');
    } catch (error) {
      setLoadError(describeError(error));
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    const nextErrors = { username: checkUsername(username), email: checkEmail(email) };
    setErrors(nextErrors);
    if (nextErrors.username || nextErrors.email) return;

    setSaving(true);
    try {
      const updated = await apiService.updateProfile({
        userName: username.trim(),
        email: email.trim(),
        firstName: firstName.trim(),
        lastName: lastName.trim(),
      });
      setUser(updated);
      navigation.goBack();
      toast.success('Profile saved');
    } catch (error) {
      const described = describeError(error);
      if (described.field === 'username' || described.field === 'email') {
        setFieldError(described.field, described.message);
      } else {
        toast.error("Couldn't save your profile", { error });
      }
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = () => {
    if (!user) return false;
    return (
      username !== (user.userName || '') ||
      email !== (user.email || '') ||
      firstName !== (user.firstName || '') ||
      lastName !== (user.lastName || '')
    );
  };

  const canSave = hasChanges() && username.trim().length > 0 && email.trim().length > 0;

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <StatusBar barStyle={colors.statusBar} backgroundColor={colors.background} />
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle={colors.statusBar} backgroundColor={colors.background} />
      
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Edit Profile</Text>
        <TouchableOpacity 
          style={[styles.saveButton, !canSave && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={!canSave || saving || !!loadError}
          accessibilityRole="button"
          accessibilityState={{ disabled: !canSave || saving, busy: saving }}
        >
          {saving ? (
            <ActivityIndicator size="small" color={colors.accent} />
          ) : (
            <Text style={[styles.saveButtonText, !canSave && styles.saveButtonTextDisabled]}>
              Save
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {loadError ? (
        <EmptyState
          type={loadError.kind === 'offline' ? 'offline' : 'error'}
          title="Couldn't load your profile"
          subtitle={loadError.message}
          actionLabel="Try again"
          onAction={() => {
            setLoading(true);
            loadUser();
          }}
        />
      ) : (
      <KeyboardAvoidingView 
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView 
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Avatar Section */}
          <View style={styles.avatarSection}>
            <View style={styles.avatarContainer}>
              <Text style={styles.avatarText}>
                {(username || 'U')[0].toUpperCase()}
              </Text>
            </View>
            <TouchableOpacity style={styles.changeAvatarButton}>
              <Ionicons name="camera" size={16} color={colors.accent} />
              <Text style={styles.changeAvatarText}>Change Photo</Text>
            </TouchableOpacity>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Username</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter username"
                placeholderTextColor={colors.placeholder}
                value={username}
                onChangeText={(text) => {
                  setUsername(text);
                  setFieldError('username', null);
                }}
                onBlur={() => setFieldError('username', checkUsername(username))}
                textContentType="username"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <InlineError message={errors.username} style={fieldErrorStyle} />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Email</Text>
              <TextInput
                style={styles.input}
                placeholder="Enter email"
                placeholderTextColor={colors.placeholder}
                value={email}
                onChangeText={(text) => {
                  setEmail(text);
                  setFieldError('email', null);
                }}
                onBlur={() => setFieldError('email', checkEmail(email))}
                textContentType="emailAddress"
                autoComplete="email"
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <InlineError message={errors.email} style={fieldErrorStyle} />
            </View>

            <View style={styles.inputRow}>
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>First name (optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="First name"
                  placeholderTextColor={colors.placeholder}
                  value={firstName}
                  onChangeText={setFirstName}
                />
              </View>
              <View style={{ width: 12 }} />
              <View style={[styles.inputGroup, { flex: 1 }]}>
                <Text style={styles.label}>Last name (optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Last name"
                  placeholderTextColor={colors.placeholder}
                  value={lastName}
                  onChangeText={setLastName}
                />
              </View>
            </View>
          </View>

          {/* Info Card */}
          <View style={styles.infoCard}>
            <Ionicons name="information-circle" size={20} color={colors.accent} />
            <Text style={styles.infoText}>
              Your username is visible to other players in your pools.
            </Text>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
      )}
    </View>
  );
}
