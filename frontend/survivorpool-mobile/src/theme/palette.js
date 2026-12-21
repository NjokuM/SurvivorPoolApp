// Raw colour scales (design-system.md section 1.2).
// Only tokens.js imports this file. Screens and components use the semantic
// tokens from useTheme(), never these values.

// The app's own brand (outside a league-themed pool): a deep pitch green.
export const pitch = {
  950: '#071F14',
  900: '#0A2C1C',
  800: '#0B3D27', // brand
  700: '#0F5236',
  300: '#7FD9A8',
  200: '#BFE6CF',
  100: '#E2F3E9',
};

export const green = {
  400: '#3DF59A',
  450: '#4ADE8B',
  500: '#00F07D',
  550: '#00D66F',
  600: '#00BD61',
  650: '#00D16C',
  700: '#0E8345',
  750: '#0A713A',
  800: '#007A3D',
  850: '#006E37',
  100: '#DDF7E9',
  120: '#E0F4E8',
  200: '#B9F0D0', // light-mode win chip (Michael, 2026-12-20)
  950: '#0E3322',
  960: '#10301F',
};

// Greys with a faint green cast to sit with the green brand (Michael,
// 2026-12-16: "white and green, a bit more distinct").
export const neutralLight = {
  0: '#FFFFFF',
  25: '#F6F8F7',
  50: '#EEF2F0',
  75: '#EBEFED',
  100: '#E6EBE8',
  150: '#E1E6E3',
  175: '#D5DBD7', // light-mode draw chip
  200: '#C6CEC9',
  400: '#A5AEA8',
  500: '#64706A',
  600: '#53605A',
  900: '#111A15',
};

// Dark neutrals: plain greys, close to iOS's own dark mode (Michael,
// 2026-12-18: the old green-tinted scale read as a green background on the
// phone). Same brightness steps as before, so contrast is unchanged.
export const neutralDark = {
  0: '#08080A',
  50: '#0E0E10',
  100: '#161618',
  150: '#1D1D20',
  175: '#232326',
  200: '#29292C',
  250: '#2F2F33',
  300: '#3E3E43',
  500: '#5A5A60',
  600: '#8E8E93',
  700: '#B5B5BA',
  750: '#C8C8CD',
  900: '#F2F2F4',
};

export const red = {
  300: '#FF7A8B',
  600: '#C8243A',
  700: '#B01F33',
  100: '#FBE5E8',
  200: '#FAD3D9', // light-mode loss chip (5:1 with lossText)
  950: '#3A1620',
};

// Lives
export const crimson = {
  300: '#FF6E93',
  400: '#FF4D7D',
  // Dark-mode hearts: a true red, not pink, and apart from dangerText
  // (design review 2026-12-18).
  // Lives text in dark mode (lighter than the hearts, for 4.5:1 on pills)
  450: '#FF5C78',
  500: '#F0304F',
  600: '#D7144E',
  700: '#B30E40',
  100: '#FCE4EC',
  950: '#3D1424',
};

// Warning
export const orange = {
  400: '#F7A54A',
  600: '#C25E0A',
  700: '#9A4405',
  100: '#FEF3E2',
  950: '#3A2510',
};

// Double week
export const blue = {
  300: '#9DBEFF',
  400: '#7AA7FF',
  600: '#2563EB',
  700: '#1D4FC4',
  100: '#E3ECFD',
  950: '#14213D',
};

// One-off values from the token table (section 1.3) that sit between the
// scale steps. Kept here so tokens.js stays free of literals.
export const extra = {
  brandSubtleDark: '#12301F',
  skeletonLight: '#E8EDEA',
  skeletonDark: '#1F1F22', // plain grey, like the dark neutrals (2026-12-18)
  onAccent: '#04210F',
  toastBgLight: '#1C2620',
  shadow: '#08120C',
  black: '#000000',
  white: '#FFFFFF',
};

// Third-party brand marks drawn in code, in the owner's fixed brand colours.
// Used for the Google "G" on Sign in and nothing else.
export const brandMarks = {
  google: {
    blue: '#4285F4',
    green: '#34A853',
    yellow: '#FBBC05',
    red: '#EA4335',
  },
};
