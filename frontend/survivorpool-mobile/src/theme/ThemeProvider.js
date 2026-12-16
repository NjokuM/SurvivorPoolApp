// Theme context (design-system.md section 5).
// preference: 'system' | 'light' | 'dark'. The AsyncStorage key stays `theme`
// so the 'light' / 'dark' values saved by older app versions still apply.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { light, dark, space, radius, elevation, layout, motion, iconSize, opacity } from './tokens';
import { type } from './typography';
import { leagueThemeFor } from './leagues';

export const THEME_STORAGE_KEY = 'theme';
const PREFERENCES = ['system', 'light', 'dark'];

// TODO(design-system.md section 5): the default becomes 'system' once the
// dark screens have been checked. That ships together with app.json
// `userInterfaceStyle: "automatic"` (a native build); until then the OS
// always reports light, so 'system' would change nothing anyway. Today's
// behaviour is kept: light unless the user chose dark.
export const DEFAULT_PREFERENCE = 'light';

const buildTheme = (isDark, preference, setPreference) => ({
  colors: isDark ? dark : light,
  isDark,
  // Identifies the colour set for makeStyles' cache: 'app' or 'league:<id>'.
  themeKey: 'app',
  preference,
  setPreference,
  type,
  space,
  radius,
  elevation: elevation(isDark),
  layout,
  motion,
  iconSize,
  opacity,
});

const ThemeContext = createContext(buildTheme(false, DEFAULT_PREFERENCE, () => {}));

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState(DEFAULT_PREFERENCE);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (!cancelled && PREFERENCES.includes(saved)) setPreferenceState(saved);
      })
      .catch((e) => {
        if (__DEV__) console.warn('Error loading theme:', e);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setPreference = useCallback((next) => {
    if (!PREFERENCES.includes(next)) return;
    setPreferenceState(next);
    AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch((e) => {
      if (__DEV__) console.warn('Error saving theme:', e);
    });
  }, []);

  const isDark = preference === 'system' ? systemScheme === 'dark' : preference === 'dark';

  const value = useMemo(
    () => buildTheme(isDark, preference, setPreference),
    [isDark, preference, setPreference]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);

// A single card in another brand colour (the Summary card in the picked
// team's colour). Text on it stays white; secondary text is white at 78%.
export function BrandColorProvider({ color, children }) {
  const parent = useContext(ThemeContext);
  const value = useMemo(() => {
    if (!color) return parent;
    return {
      ...parent,
      colors: { ...parent.colors, brand: color, onBrand: '#FFFFFF', onBrandSecondary: 'rgba(255,255,255,0.78)' },
      themeKey: `${parent.themeKey}|brand:${color}`,
    };
  }, [parent, color]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Inside a pool: swaps the brand and accent colours for the pool's league
// (theme/leagues.js). `league` is the API-Football league id; unknown
// leagues and null keep the app's own colours.
export function LeagueThemeProvider({ league, children }) {
  const parent = useContext(ThemeContext);
  const value = useMemo(() => {
    const overrides = leagueThemeFor(league, parent.isDark);
    if (!overrides) return parent;
    return { ...parent, colors: { ...parent.colors, ...overrides }, themeKey: `league:${league}` };
  }, [parent, league]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

// Builds a style hook from a factory. Styles are created once per scheme
// (and league theme) and
// shared by every component that uses the hook, so screens stop creating
// styles on each render.
export function makeStyles(factory) {
  const cache = {};
  return function useStyles() {
    const theme = useTheme();
    const key = `${theme.isDark ? 'dark' : 'light'}:${theme.themeKey ?? 'app'}`;
    if (!cache[key]) cache[key] = StyleSheet.create(factory(theme));
    return cache[key];
  };
}
