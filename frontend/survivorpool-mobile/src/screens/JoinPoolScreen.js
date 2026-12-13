// Join a pool (audit Create Pool "Join" copy, voice.md 6.1 and C7).
// One field: the 6-character invite code. Same join API as before.
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import ScreenHeader from '../components/ScreenHeader';
import TextField from '../components/TextField';
import Button from '../components/Button';
import BottomBar from '../components/BottomBar';
import { toast } from '../components/feedback/toast';
import apiService from '../api/apiService';
import { describeError } from '../api/errors';
import useKeyboardShown from '../hooks/useKeyboardShown';
import { makeStyles } from '../theme';

const INVITE_CODE_LENGTH = 6;
const CODE_TOO_SHORT = 'Invite codes have 6 letters and numbers.';

export default function JoinPoolScreen({ route, navigation }) {
  const { userId } = route.params ?? {};
  const styles = useStyles();
  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState(null);
  const [joining, setJoining] = useState(false);
  const keyboardShown = useKeyboardShown();

  const canJoin = code.trim().length === INVITE_CODE_LENGTH;

  const handleJoin = async () => {
    if (!canJoin || joining) return;
    setCodeError(null);
    setJoining(true);
    try {
      const result = await apiService.joinPoolByCode(code.trim(), userId);
      // The join response has no pool name today; use it if it ever does.
      const joinedName = result.pool?.name || result.pool_name;
      toast.success(joinedName ? `You joined ${joinedName}` : 'You joined the pool');
      // Back from the pool returns to the New pool chooser, not this form.
      navigation.replace('PoolDetail', {
        poolId: result.pool_id,
        userId,
        poolName: joinedName || 'Pool', // loaded in PoolDetail
      });
    } catch (error) {
      const described = describeError(error);
      if (described.field === 'inviteCode') {
        setCodeError(described.message);
      } else {
        toast.error("Couldn't join the pool", { error });
      }
    } finally {
      setJoining(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Join a pool" onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.flex}>
        <ScrollView style={styles.flex} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <View style={styles.column}>
            <TextField
              variant="code"
              label="Invite code"
              helper="6 letters and numbers, from the person who set up the pool"
              error={codeError}
              value={code}
              editable={!joining}
              autoFocus
              autoComplete="off"
              textContentType="none"
              returnKeyType="go"
              onChangeText={(text) => {
                setCode(text.toUpperCase().replace(/\s/g, ''));
                setCodeError(null);
              }}
              onBlur={() => {
                const length = code.trim().length;
                if (length > 0 && length < INVITE_CODE_LENGTH) setCodeError(CODE_TOO_SHORT);
              }}
              onSubmitEditing={handleJoin}
            />
          </View>
        </ScrollView>
        <BottomBar safeArea={!keyboardShown}>
          <Button label="Join pool" onPress={handleJoin} disabled={!canJoin} loading={joining} />
        </BottomBar>
      </KeyboardAvoidingView>
    </View>
  );
}

const useStyles = makeStyles(({ colors, space, layout }) => ({
  screen: { flex: 1, backgroundColor: colors.bg },
  flex: { flex: 1 },
  content: { paddingHorizontal: layout.gutter, paddingTop: space.lg, paddingBottom: space.xxl },
  column: { width: '100%', maxWidth: layout.maxContentWidth, alignSelf: 'center' },
}));
