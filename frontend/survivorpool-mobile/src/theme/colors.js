// Compatibility shim during the redesign (design-system.md section 5).
//
// Unmigrated screens import useTheme from here and read the old colour keys
// (colors.background, colors.textMuted, ...). Those keys now map onto the new
// semantic tokens, so every screen picks up the new palette without changes.
// New code imports from '../theme' instead. Delete this file once nothing
// imports it.
import { useMemo } from 'react';
import { ThemeProvider, useTheme as useNewTheme } from './ThemeProvider';
import { light, dark, space, radius } from './tokens';

export { ThemeProvider };

// Legacy key -> new token (table in design-system.md section 5). Legacy keys
// win where a name exists in both sets (only `warning`, which used to be
// the text colour), so old screens keep their meaning.
const withLegacyKeys = (t) => ({
  ...t,
  primary: t.brand,
  primaryDark: t.brand,
  primaryLight: t.brandText,
  accent: t.accent,
  accentDark: t.accent,
  accentLight: t.accent,
  secondary: t.lives,
  heart: t.lives,
  heartEmpty: t.textTertiary,
  background: t.bg,
  backgroundLight: t.surface,
  backgroundCard: t.surface,
  surface: t.surface,
  textMuted: t.textTertiary,
  textOnAccent: t.onAccent,
  success: t.winText,
  warning: t.warningText,
  error: t.dangerText,
  info: t.brandText,
  highlight: t.brandText,
  border: t.border,
  borderLight: t.border,
  borderFocus: t.brandText,
  inputBackground: t.surfaceSunken,
  inputBackgroundFocus: t.surfaceSunken,
  placeholder: t.textTertiary,
  overlay: t.overlay,
  overlayLight: t.overlay,
});

export const lightColors = withLegacyKeys(light);
export const darkColors = withLegacyKeys(dark);

// Legacy export for backwards compatibility
export const colors = lightColors;

// Legacy hook: the new theme plus the old keys and the old toggle API.
export const useTheme = () => {
  const theme = useNewTheme();
  const { isDark, setPreference } = theme;
  return useMemo(
    () => ({
      ...theme,
      colors: isDark ? darkColors : lightColors,
      toggleTheme: () => setPreference(isDark ? 'light' : 'dark'),
      setTheme: (name) => setPreference(name),
      isLoaded: true,
    }),
    [theme, isDark, setPreference]
  );
};

// Standings rank medals. Kept until the table is rebuilt; ranks then become
// plain tabular numbers (K2) and this goes.
export const medals = {
  gold: '#FFD700',
  silver: '#C0C0C0',
  bronze: '#CD7F32',
};

// Shadow presets (theme-aware). Kept until their screens are migrated to
// elevation.flat / elevation.raised.
export const getShadows = (isDark) => ({
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: isDark ? 0.2 : 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.25 : 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  large: {
    shadowColor: isDark ? '#00ff85' : '#37003c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: isDark ? 0.15 : 0.12,
    shadowRadius: 20,
    elevation: 8,
  },
  glow: {
    shadowColor: isDark ? '#00ff85' : '#37003c',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
});

// Legacy shadows export
export const shadows = getShadows(true);

// Legacy radius and spacing presets
export const borderRadius = {
  small: 8,
  medium: 12,
  large: 16,
  xl: 20,
  round: 9999,
};

export const spacing = {
  xs: space.xs,
  sm: space.sm,
  md: space.md,
  lg: space.lg,
  xl: space.xl,
  xxl: space.xxl,
  xxxl: space.xxxl,
};

export { radius };

export default { colors, shadows, borderRadius, spacing };
