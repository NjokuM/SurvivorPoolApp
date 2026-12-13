// "+3" / "0" / "-2" - the sign makes goal difference readable at a glance.
export const formatGoalDifference = (gd) => {
  const value = gd || 0;
  return value > 0 ? `+${value}` : `${value}`;
};

// Signed number for goal difference and deltas in the redesigned UI:
// "+21", "0", "−3" with a real minus sign (U+2212, design-system.md 2).
// formatGoalDifference above stays as it is for the screens that use it.
export const MINUS = '−';
export const formatSigned = (n) => {
  const value = Number(n) || 0;
  if (value > 0) return `+${value}`;
  if (value < 0) return `${MINUS}${Math.abs(value)}`;
  return '0';
};

// "1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "101st".
export const ordinal = (n) => {
  const value = Math.trunc(Number(n));
  const mod100 = Math.abs(value) % 100;
  const mod10 = Math.abs(value) % 10;
  if (mod100 >= 11 && mod100 <= 13) return `${value}th`;
  if (mod10 === 1) return `${value}st`;
  if (mod10 === 2) return `${value}nd`;
  if (mod10 === 3) return `${value}rd`;
  return `${value}th`;
};

// A rank as a position only (Michael, 2026-12-13): "1st", or "=1st" when
// the position is shared. Never "1st of 8". Empty string when unknown, so
// the caller can hide the stat rather than show a dash.
export const formatRank = (rank, shared = false) => {
  if (rank === null || rank === undefined || rank === '' || Number.isNaN(Number(rank))) return '';
  return `${shared ? '=' : ''}${ordinal(rank)}`;
};

// The rank column in tables: "1", or "=1" when shared. Teams never pass
// shared (they show plain positions even when level).
export const formatTableRank = (rank, shared = false) => {
  if (rank === null || rank === undefined || rank === '' || Number.isNaN(Number(rank))) return '';
  return `${shared ? '=' : ''}${Math.trunc(Number(rank))}`;
};

// Spoken form of a rank for accessibility labels: "equal 1st" / "1st".
export const spokenRank = (rank, shared = false) => {
  const text = formatRank(rank, false);
  return text && shared ? `equal ${text}` : text;
};

// Spoken signed number: "plus 21", "minus 3", "0".
export const spokenSigned = (n) => {
  const value = Number(n) || 0;
  if (value > 0) return `plus ${value}`;
  if (value < 0) return `minus ${Math.abs(value)}`;
  return '0';
};
