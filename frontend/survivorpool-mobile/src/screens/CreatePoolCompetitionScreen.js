// Create Pool, step 1: Which competition? (create-pool.md 5)
// Tapping a row chooses it and goes straight to step 2.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Image } from 'react-native';
import StepLayout from '../components/StepLayout';
import ListGroup from '../components/ListGroup';
import ListRow from '../components/ListRow';
import TextField from '../components/TextField';
import EmptyState from '../components/EmptyState';
import Icon from '../components/Icon';
import { Skeleton } from '../components/Skeleton';
import apiService from '../api/apiService';
import { createPoolDraft, useCreatePoolDraft } from '../context/createPoolDraft';
import {
  BETWEEN_SEASONS_NOTE,
  SEARCH_THRESHOLD,
  filterCompetitions,
  isBetweenSeasons,
  latestSeasonPerLeague,
  sortForCreatePool,
} from '../utils/createPool';
import { makeStyles, useTheme } from '../theme';
import { leagueLogoTint } from '../theme/leagues';
import { leagueLogoSource } from '../theme/leagueLogos';

function Crest({ source, tint }) {
  const styles = useStyles();
  const [failed, setFailed] = useState(false);
  if (!source || failed) return <Icon name="competition" size="lg" color="textTertiary" />;
  return (
    <Image
      source={source}
      style={[styles.crest, tint && { tintColor: tint }]}
      resizeMode="contain"
      onError={() => setFailed(true)}
    />
  );
}

export default function CreatePoolCompetitionScreen({ route, navigation }) {
  const { userId } = route.params ?? {};
  const styles = useStyles();
  const { isDark } = useTheme();
  const draft = useCreatePoolDraft();
  const [competitions, setCompetitions] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | loaded | error
  const [retrying, setRetrying] = useState(false);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    try {
      const data = await apiService.getCompetitions();
      setCompetitions(sortForCreatePool(latestSeasonPerLeague(data)));
      setStatus('loaded');
    } catch (error) {
      if (__DEV__) console.warn('Error fetching competitions:', error);
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const retry = async () => {
    setRetrying(true);
    await load();
    setRetrying(false);
  };

  const showSearch = competitions.length > SEARCH_THRESHOLD;
  const visible = useMemo(
    () => (showSearch ? filterCompetitions(competitions, query) : competitions),
    [competitions, query, showSearch]
  );

  const choose = (competition) => {
    createPoolDraft.selectCompetition(competition);
    navigation.navigate('CreatePoolFormat', { userId });
  };

  let body;
  if (status === 'loading') {
    body = (
      <Skeleton.Group>
        <ListGroup>
          {[0, 1, 2].map((i) => (
            <Skeleton.Row key={i} leadingSize={32} titleWidth={140} subtitleWidth={100} />
          ))}
        </ListGroup>
      </Skeleton.Group>
    );
  } else if (status === 'error') {
    body = (
      <EmptyState
        variant="error"
        inline
        title='Couldn’t load competitions'
        body="Check your connection and try again."
        action={{ label: 'Try again', onPress: retry, loading: retrying, variant: 'secondary' }}
      />
    );
  } else if (competitions.length === 0) {
    body = (
      <EmptyState
        variant="inline"
        icon="competition"
        title="No competitions are open right now"
        body="New seasons appear here before they start."
      />
    );
  } else {
    body = (
      <>
        {showSearch && (
          <TextField
            style={styles.search}
            placeholder="Search competitions"
            accessibilityLabel="Search competitions"
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            leading={<Icon name="search" size="sm" color="textSecondary" />}
          />
        )}
        {visible.length === 0 ? (
          <EmptyState
            variant="inline"
            icon="search"
            title={`No competitions match “${query.trim()}”`}
            body="Check the spelling, or clear the search."
            action={{ label: 'Clear search', onPress: () => setQuery(''), variant: 'text' }}
          />
        ) : (
          <ListGroup>
            {visible.map((competition) => {
              const chosen = draft.competition?.id === competition.id;
              // Between seasons: shown, so people know the league is
              // supported, but not selectable until next season's
              // fixtures are out.
              const between = isBetweenSeasons(competition);
              return (
                <ListRow
                  key={competition.id}
                  leading={
                    <Crest
                      source={leagueLogoSource(competition.external_id, competition.logo)}
                      tint={leagueLogoTint(competition.external_id, isDark)}
                    />
                  }
                  title={competition.name}
                  subtitle={between ? BETWEEN_SEASONS_NOTE : competition.country || undefined}
                  disabled={between}
                  strong={chosen}
                  chevron={!chosen && !between}
                  trailing={chosen ? <Icon name="radioOn" size="sm" weight="fill" /> : null}
                  accessibilityHint={chosen ? 'Chosen' : undefined}
                  onPress={() => choose(competition)}
                />
              );
            })}
          </ListGroup>
        )}
      </>
    );
  }

  return (
    <StepLayout step={1} total={3} title="Which competition?" onBack={() => navigation.goBack()}>
      {body}
    </StepLayout>
  );
}

const useStyles = makeStyles(({ space, layout }) => ({
  crest: { width: layout.crest.stacked, height: layout.crest.stacked },
  search: { marginBottom: space.lg },
}));
