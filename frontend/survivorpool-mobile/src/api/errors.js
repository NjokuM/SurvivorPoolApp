// Turns any API error into copy users can read (voice.md section 6.2).
//
// describeError(error) -> { kind, message, field }
// - Works on axios errors (error.response.status / .data.detail) and on the
//   Error objects apiService throws (error.status / error.detail, with the
//   old error.message kept for older call sites).
// - Never returns raw server text, status codes or "[object Object]".
// - `field` names the form input a message belongs under: 'email',
//   'username', 'currentPassword', 'newPassword', 'code', 'inviteCode',
//   'doubleWeeks'. Otherwise it is undefined (form error or toast).
// - The raw error is logged in development only.

const OFFLINE = "Check your connection and try again.";
export const UNKNOWN_MESSAGE = 'Something went wrong. Try again.';

const BY_STATUS = [
  { test: (s) => s === 401, kind: 'session', message: 'Your session has expired. Sign in again.' },
  { test: (s) => s === 403, kind: 'forbidden', message: "You don't have access to that any more." },
  { test: (s) => s === 404, kind: 'notFound', message: "That's no longer available." },
  { test: (s) => s === 422, kind: 'invalid', message: "Something in that form isn't right. Check it and try again." },
  { test: (s) => s === 429, kind: 'rateLimited', message: 'Too many tries. Wait a minute and try again.' },
  { test: (s) => s >= 500 && s <= 599, kind: 'server', message: 'Something went wrong on our side. Try again in a minute.' },
];

// Known backend `detail` strings, matched case-insensitively. `message` may
// be a function of the regex match for captured numbers.
const KNOWN = [
  { re: /^invalid session code/, message: "That code doesn't match a pool. Check it and try again.", field: 'inviteCode' },
  // Join a pool you're already in (audit, Create Pool copy, Join).
  { re: /^user already joined this pool/, message: "You're already in this pool.", field: 'inviteCode' },
  { re: /^invalid credentials/, message: 'Email or password is wrong.' },
  { re: /signed up with google and has no password/, message: 'This account uses Google. Choose Continue with Google.' },
  { re: /^current password is incorrect/, message: "That's not your current password.", field: 'currentPassword' },
  { re: /^email already in use/, message: 'An account already uses this email. Sign in instead.', field: 'email' },
  { re: /^username already taken/, message: 'That username is taken. Try another.', field: 'username' },
  { re: /^username can't be empty/, message: 'Enter a username.', field: 'username' },
  { re: /^use at least (\d+) characters/, message: (m) => `Use at least ${m[1]} characters.`, field: 'newPassword' },
  { re: /^invalid or expired code/, message: 'That code is wrong or has expired. Request a new one.', field: 'code' },
  { re: /couldn't send the reset email/, message: "We couldn't send the email. Try again in a minute." },
  { re: /password reset is temporarily unavailable/, message: "Password reset isn't available right now. Try again later." },
  {
    re: /^(google|apple) email is not verified/,
    message: (m) => `Verify your email with ${m[1] === 'apple' ? 'Apple' : 'Google'} first, then try again.`,
  },
  { re: /^apple did not provide an email/, message: "Apple didn't share an email. Try again, or sign in with email." },
  { re: /^invalid (google|apple) token/, message: "Sign-in didn't complete. Try again." },
  {
    re: /^cannot (pick a fixture that has already started|pick for a fixture that has already started|update pick after the fixture has started)/,
    message: 'That match has already kicked off. Pick another team.',
  },
  {
    re: /^you've already picked this team (?:the maximum of )?(\d+) times/,
    message: (m) => `You've already picked this team ${m[1]} times. Pick another team.`,
  },
  {
    re: /^you(?: already have a|'ve already made a) pick for gameweek (\d+)/,
    message: (m) => `You already have a pick for Gameweek ${m[1]}.`,
  },
  {
    re: /(your double week picks must be from different matches|^gameweek \d+'s two picks must be from different matches)/,
    message: 'Pick two teams from different matches.',
  },
  { re: /^a double week needs exactly two picks/, message: 'Pick two teams for a double week.' },
  { re: /^you have no double weeks left in this pool/, message: "You've used all your double weeks." },
  {
    re: /^double week is already on for gameweek (\d+)/,
    message: (m) => `Double week is already on for Gameweek ${m[1]}.`,
  },
  {
    re: /^both of this week's picks have already kicked off/,
    message: "Both matches have kicked off, so this double week can't be changed.",
  },
  {
    re: /^gameweek (\d+) has already finished picking/,
    message: (m) => `Gameweek ${m[1]} has already started.`,
  },
  { re: /^user has no lives left in this pool/, message: "You're out of this pool, so you can't pick." },
  { re: /^(you are|user is) not a member of this pool/, message: "You're not in this pool any more.", kind: 'forbidden' },
  { re: /^pool not found/, message: 'This pool no longer exists.', kind: 'notFound' },
  { re: /^this member has no double weeks left/, message: "They've used all their double weeks." },
  {
    re: /^(?:they've|a member has) already used (\d+) double weeks/,
    message: (m) => `They've already used ${m[1]} double weeks. Set ${m[1]} or more.`,
    field: 'doubleWeeks',
  },
  {
    re: /^a (?:pool|member) can have at most (\d+) double weeks/,
    message: (m) => `The most allowed is ${m[1]}.`,
    field: 'doubleWeeks',
  },
];

const NETWORK_CODES = ['ERR_NETWORK', 'ECONNABORTED', 'ETIMEDOUT'];

const statusOf = (error) => error?.response?.status ?? error?.status;

const detailOf = (error) => {
  const data = error?.response?.data;
  const detail = data?.detail ?? error?.detail ?? data?.message;
  return typeof detail === 'string' ? detail : undefined;
};

const isOffline = (error) => {
  if (!error || statusOf(error)) return false;
  if (NETWORK_CODES.includes(error.code)) return true;
  if (error.isAxiosError && !error.response) return true;
  return typeof error.message === 'string' && /network error|timeout/i.test(error.message);
};

const matchKnown = (text) => {
  if (!text) return null;
  const normalised = text.trim().toLowerCase();
  for (const known of KNOWN) {
    const m = normalised.match(known.re);
    if (m) {
      return {
        kind: known.kind ?? 'invalid',
        message: typeof known.message === 'function' ? known.message(m) : known.message,
        field: known.field,
      };
    }
  }
  return null;
};

export function describeError(error, { fallback } = {}) {
  if (typeof __DEV__ !== 'undefined' && __DEV__ && error) {
    console.warn('API error:', statusOf(error) ?? '', detailOf(error) ?? error?.message ?? error);
  }

  const status = statusOf(error);

  // A known server message wins over the generic status mapping.
  const known = matchKnown(detailOf(error));
  if (known) return known;

  // Errors thrown without a status (mock mode, older code paths) can still
  // carry a known message.
  if (!status && !isOffline(error)) {
    const fromMessage = matchKnown(typeof error?.message === 'string' ? error.message : undefined);
    if (fromMessage) return fromMessage;
  }

  if (isOffline(error)) return { kind: 'offline', message: OFFLINE, field: undefined };

  const byStatus = status ? BY_STATUS.find((s) => s.test(status)) : null;
  if (byStatus) return { kind: byStatus.kind, message: byStatus.message, field: undefined };

  return { kind: 'unknown', message: fallback ?? UNKNOWN_MESSAGE, field: undefined };
}

export default describeError;
