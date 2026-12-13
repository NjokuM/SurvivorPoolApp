// Raw colour scales (design-system.md section 1.2).
// Only tokens.js imports this file. Screens and components use the semantic
// tokens from useTheme(), never these values.

export const purple = {
  950: '#110C15',
  900: '#2C0734',
  850: '#3A0F45',
  800: '#3D0A49', // brand
  700: '#4E1A5B',
  600: '#66297A',
  300: '#D3B3E2',
  200: '#D9C8E0',
  100: '#F1EAF5',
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
  950: '#0E3322',
  960: '#10301F',
};

export const neutralLight = {
  0: '#FFFFFF',
  25: '#F6F4F8',
  50: '#EFECF3',
  75: '#ECEAF0',
  100: '#E9E6EE',
  150: '#E4E0EA',
  200: '#C9C2D3',
  400: '#ADA6B8',
  500: '#6B6378',
  600: '#5C5468',
  900: '#1B1422',
};

export const neutralDark = {
  0: '#0B080E',
  50: '#110C15',
  100: '#1B1520',
  150: '#241D2A',
  175: '#2A2431',
  200: '#2E2735',
  250: '#342C3B',
  300: '#423A4B',
  500: '#5B5465',
  600: '#928A9E',
  700: '#B8AFC3',
  750: '#C9C1D3',
  900: '#F5F2F8',
};

export const red = {
  300: '#FF7A8B',
  600: '#C8243A',
  700: '#B01F33',
  100: '#FBE5E8',
  950: '#3A1620',
};

// Lives
export const crimson = {
  300: '#FF6E93',
  400: '#FF4D7D',
  600: '#D7144E',
  700: '#B30E40',
  100: '#FCE4EC',
  950: '#3D1424',
};

// Draw
export const amber = {
  400: '#FFC233',
  500: '#F2B01E',
  700: '#8A5A00',
  100: '#FDF1D6',
  950: '#3A2C0C',
  ink: '#2B1A00',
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
  brandSubtleDark: '#2A2033',
  skeletonLight: '#ECE8F0',
  skeletonDark: '#251E2B',
  onAccent: '#22062A',
  toastBgLight: '#2A2230',
  shadow: '#120A18',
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
