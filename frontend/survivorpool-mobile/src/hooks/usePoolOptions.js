// What holding a pool card on Home opens (Michael, 2027-01-01: "it should
// give you options of what to do... a lot of people are oblivious to things
// like that"). A menu that names each action, rather than the hold doing
// something on its own. Only Pin / Unpin for now; more options go here.
//
// const options = usePoolOptions({ onTogglePin });
// options.open(pool)   the system action sheet on iOS, OptionsSheet on Android
// options.sheet        render it somewhere (Android)
import { useState } from 'react';
import { ActionSheetIOS, Platform } from 'react-native';
import OptionsSheet from '../components/OptionsSheet';

export default function usePoolOptions({ onTogglePin }) {
  const [android, setAndroid] = useState(null); // { title, options }

  const open = (pool) => {
    const title = pool.name;
    const options = [{ label: pool.pinned_at ? 'Unpin from Home' : 'Pin to Home', run: () => onTogglePin(pool) }];
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        { options: [...options.map((o) => o.label), 'Cancel'], cancelButtonIndex: options.length, title },
        (index) => options[index]?.run()
      );
    } else {
      setAndroid({ title, options });
    }
  };

  const sheet = (
    <OptionsSheet
      visible={Boolean(android)}
      onClose={() => setAndroid(null)}
      title={android?.title}
      options={(android?.options ?? []).map((o) => ({ label: o.label, onPress: o.run }))}
    />
  );

  return { open, sheet };
}
