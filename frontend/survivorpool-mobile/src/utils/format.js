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

// ---- Dates and times (voice.md 4: "Sat 14 Dec", "Saturday at 12:30") ----
// Day and month words are written out here so the copy reads the same on
// every device; the clock follows the device locale's 12/24-hour style.
const DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const toDate = (value) => (value instanceof Date ? value : new Date(value));

// "15:00" (or "3:00 PM" where the locale uses a 12-hour clock).
export const formatTime = (value) =>
  toDate(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

// "Sat 15:00"
export const formatDayTime = (value) => {
  const d = toDate(value);
  return `${DAYS_SHORT[d.getDay()]} ${formatTime(d)}`;
};

// "Saturday 15:00" (accessibility labels)
export const formatDayTimeLong = (value) => {
  const d = toDate(value);
  return `${DAYS_LONG[d.getDay()]} ${formatTime(d)}`;
};

// "Fri 19 Dec"
export const formatShortDate = (value) => {
  const d = toDate(value);
  return `${DAYS_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}`;
};

// "Saturday 12 December" (Make Pick day headers)
export const formatDayHeader = (value) => {
  const d = toDate(value);
  return `${DAYS_LONG[d.getDay()]} ${d.getDate()} ${MONTHS_LONG[d.getMonth()]}`;
};

// Local calendar day, for grouping: "2026-12-12"
export const dayKey = (value) => {
  const d = toDate(value);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

// Whole calendar days from `now` to `value` (0 today, 1 tomorrow).
export const calendarDaysBetween = (now, value) =>
  Math.round((startOfDay(toDate(value)) - startOfDay(toDate(now))) / DAY_MS);

// The gameweek start line on the Summary hero (pool-summary.md 3.1, 4):
// under 24 hours "Starts today at 12:30" / "Starts tomorrow at 12:30",
// otherwise "Starts Sat 12:30", or "Starts Sat 19 Dec" a week or more out.
export const formatStartsLabel = (kickoff, now = new Date()) => {
  const k = toDate(kickoff);
  const n = toDate(now);
  const days = calendarDaysBetween(n, k);
  if (k - n < DAY_MS) {
    if (days <= 0) return `Starts today at ${formatTime(k)}`;
    if (days === 1) return `Starts tomorrow at ${formatTime(k)}`;
  }
  if (days >= 7) return `Starts ${formatShortDate(k)}`;
  return `Starts ${formatDayTime(k)}`;
};

// "2–1" (en dash, no spaces; voice.md 4)
export const formatScore = (a, b) => `${a}–${b}`;

// "1 life" / "2 lives"
export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
