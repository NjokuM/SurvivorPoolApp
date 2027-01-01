import { View, ScrollView, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { useState, useEffect } from 'react';
import apiService from '../api/apiService';
import Avatar from '../components/Avatar';
import Button from '../components/Button';
import ScreenHeader from '../components/ScreenHeader';
import TextField from '../components/TextField';
import useProfilePhoto from '../hooks/useProfilePhoto';
import { describeError } from '../api/errors';
import EmptyState from '../components/EmptyState';
import { toast } from '../components/feedback/toast';
import { useTheme, makeStyles } from '../theme';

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
  const styles = useStyles();
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [user, setUser] = useState(null);
  // Photo editing lives here, not on Profile (Michael, 2026-12-17).
  const photo = useProfilePhoto(user, setUser);
  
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
        toast.error('Couldn’t save your profile', { error });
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

  const header = <ScreenHeader title="Edit profile" onBack={() => navigation.goBack()} />;

  if (loading) {
    return (
      <View style={styles.screen}>
        {header}
        <View style={styles.centred}>
          <ActivityIndicator color={colors.textSecondary} />
        </View>
      </View>
    );
  }

  if (loadError) {
    return (
      <View style={styles.screen}>
        {header}
        <EmptyState
          variant={loadError.kind === 'offline' ? 'offline' : 'error'}
          title="Couldn’t load your profile"
          body={loadError.message}
          onRetry={() => {
            setLoading(true);
            loadUser();
          }}
        />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      {header}
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.avatar}>
            <Avatar name={firstName || username || '?'} uri={apiService.avatarUri(user)} size={88} />
            {/* The photo options float under this button (ContextMenu). */}
            <View ref={photo.anchorRef} collapsable={false}>
              <Button
                variant="text"
                size="small"
                label={user?.avatar_url ? 'Change photo' : 'Add photo'}
                onPress={photo.choose}
                loading={photo.busy}
                disabled={!user}
                style={styles.photoButton}
              />
            </View>
          </View>
          {photo.sheet}
          <View style={styles.nameRow}>
            <TextField
              style={styles.half}
              label="First name"
              value={firstName}
              onChangeText={setFirstName}
              editable={!saving}
              textContentType="givenName"
            />
            <TextField
              style={styles.half}
              label="Last name"
              value={lastName}
              onChangeText={setLastName}
              editable={!saving}
              textContentType="familyName"
            />
          </View>
          <TextField
            style={styles.fieldGap}
            label="Username"
            helper="Other players see this."
            value={username}
            onChangeText={(text) => {
              setUsername(text);
              setFieldError('username', null);
            }}
            onBlur={() => setFieldError('username', checkUsername(username))}
            error={errors.username}
            editable={!saving}
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="username"
          />
          <TextField
            style={styles.fieldGap}
            label="Email"
            value={email}
            onChangeText={(text) => {
              setEmail(text);
              setFieldError('email', null);
            }}
            onBlur={() => setFieldError('email', checkEmail(email))}
            error={errors.email}
            editable={!saving}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="emailAddress"
          />
          <View style={styles.beforeButton} />
          <Button label="Save" onPress={handleSave} loading={saving} disabled={!canSave} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, layout }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  centred: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { flexGrow: 1, paddingTop: space.lg, paddingHorizontal: layout.gutter, paddingBottom: space.xxxl },
  avatar: { alignItems: 'center', marginBottom: space.xl },
  photoButton: { marginTop: space.xs },
  nameRow: { flexDirection: 'row', gap: space.md },
  half: { flex: 1, minWidth: 0 },
  fieldGap: { marginTop: space.md },
  beforeButton: { height: space.xxl },
}));
