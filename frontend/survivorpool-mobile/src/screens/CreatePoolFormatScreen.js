// Create Pool, step 2: How do you want to play? (create-pool.md 6)
// Points is selected by default (Michael, 2026-12-13).
import { View } from 'react-native';
import StepLayout from '../components/StepLayout';
import OptionCard from '../components/OptionCard';
import Button from '../components/Button';
import { createPoolDraft, useCreatePoolDraft } from '../context/createPoolDraft';
import { seasonStarted } from '../utils/createPool';
import { makeStyles } from '../theme';

export default function CreatePoolFormatScreen({ route, navigation }) {
  const { userId } = route.params ?? {};
  const styles = useStyles();
  const draft = useCreatePoolDraft();
  const started = seasonStarted(draft.pickLimits);

  return (
    <StepLayout
      step={2}
      total={3}
      title="How do you want to play?"
      onBack={() => navigation.goBack()}
      bottom={<Button label="Continue" onPress={() => navigation.navigate('CreatePoolName', { userId })} />}
    >
      <View accessibilityRole="radiogroup" style={styles.cards}>
        <OptionCard
          icon="points"
          iconColor="textSecondary"
          duotoneColor="brand"
          title="Points"
          body="Pick one team each gameweek. 3 points for a win, 1 for a draw. Most points at the end of the season wins."
          example="Everyone plays every week, so nobody is knocked out."
          selected={!draft.hasLives}
          onPress={() => createPoolDraft.setHasLives(false)}
        />
        <OptionCard
          icon="survivor"
          title="Survivor"
          body="Pick one team each gameweek. A loss or a missed week costs a life. Last player standing wins."
          example="Players start with 3 lives. You can change this next."
          note={started ? 'The season has started, but everyone in the pool starts level.' : undefined}
          selected={draft.hasLives}
          onPress={() => createPoolDraft.setHasLives(true)}
        />
      </View>
    </StepLayout>
  );
}

const useStyles = makeStyles(({ space }) => ({
  cards: { gap: space.md },
}));
