import { describeError } from '../src/api/errors';

const axiosError = (status, detail, extra = {}) => ({
  message: `Request failed with status code ${status}`,
  isAxiosError: true,
  response: { status, data: { detail } },
  ...extra,
});

// The shape apiService throws: the old message plus status/detail/code.
const apiError = (status, detail, message = detail) =>
  Object.assign(new Error(message), { status, detail });

describe('describeError', () => {
  describe('generic cases', () => {
    it('maps a network failure with no response to offline', () => {
      const result = describeError({ message: 'Network Error', isAxiosError: true, code: 'ERR_NETWORK' });
      expect(result).toEqual({ kind: 'offline', message: 'Check your connection and try again.', field: undefined });
    });

    it('maps an apiService error thrown while offline', () => {
      const error = Object.assign(new Error('Network Error'), { code: 'ERR_NETWORK' });
      expect(describeError(error).kind).toBe('offline');
    });

    it.each([
      [401, 'session', 'Your session has expired. Sign in again.'],
      [403, 'forbidden', 'You don’t have access to that any more.'],
      [404, 'notFound', 'That’s no longer available.'],
      [429, 'rateLimited', 'Too many tries. Wait a minute and try again.'],
      [500, 'server', 'Something went wrong on our side. Try again in a minute.'],
      [503, 'server', 'Something went wrong on our side. Try again in a minute.'],
    ])('maps status %i to %s', (status, kind, message) => {
      expect(describeError(axiosError(status, 'some raw server text'))).toEqual({ kind, message, field: undefined });
    });

    it('maps a 422 with an array detail without stringifying it', () => {
      const error = axiosError(422, [{ loc: ['body', 'email'], msg: 'field required' }]);
      const result = describeError(error);
      expect(result.kind).toBe('invalid');
      expect(result.message).toBe('Something in that form isn’t right. Check it and try again.');
      expect(result.message).not.toMatch(/object/);
    });

    it('never passes through an unknown 400 detail', () => {
      const result = describeError(apiError(400, 'Database error: duplicate key'));
      expect(result).toEqual({ kind: 'unknown', message: 'Something went wrong. Try again.', field: undefined });
    });

    it('uses the caller fallback for unknown errors', () => {
      const result = describeError(apiError(400, 'weird'), { fallback: 'Google sign-in didn’t complete. Try again.' });
      expect(result.message).toBe('Google sign-in didn’t complete. Try again.');
    });
  });

  describe('known server messages', () => {
    it.each([
      ['Invalid session code', 'That code doesn’t match a pool. Check it and try again.', 'inviteCode'],
      ['User already joined this pool', 'You’re already in this pool.', 'inviteCode'],
      ['Current password is incorrect', 'That’s not your current password.', 'currentPassword'],
      ['Email already in use', 'An account already uses this email. Sign in instead.', 'email'],
      ['Username already taken', 'That username is taken. Try another.', 'username'],
      ['Invalid or expired code', 'That code is wrong or has expired. Request a new one.', 'code'],
      ["They've already used 3 double weeks - set at least 3", 'They’ve already used 3 double weeks. Set 3 or more.', 'doubleWeeks'],
    ])('maps "%s" to a field message', (detail, message, field) => {
      expect(describeError(axiosError(400, detail))).toMatchObject({ message, field });
    });

    it.each([
      ['Cannot pick a fixture that has already started', 'That match has already kicked off. Pick another team.'],
      ['Cannot update pick after the fixture has started', 'That match has already kicked off. Pick another team.'],
      ["You've already picked this team the maximum of 2 times in this pool.", 'You’ve already picked this team 2 times. Pick another team.'],
      ['You already have a pick for gameweek 15', 'You already have a pick for Gameweek 15.'],
      ["Gameweek 15's two picks must be from different matches", 'Pick two teams from different matches.'],
      ['Double week is already on for gameweek 9', 'Double week is already on for Gameweek 9.'],
      ['Gameweek 12 has already finished picking', 'Gameweek 12 has already started.'],
      ['Apple email is not verified', 'Verify your email with Apple first, then try again.'],
      ['Invalid Google token', 'Sign-in didn’t complete. Try again.'],
      ["Couldn't send the reset email, please try again", 'We couldn’t send the email. Try again in a minute.'],
    ])('maps "%s"', (detail, message) => {
      expect(describeError(axiosError(400, detail)).message).toBe(message);
    });

    it('matches regardless of case', () => {
      expect(describeError(apiError(400, 'EMAIL ALREADY IN USE')).field).toBe('email');
    });

    it('prefers a known 404 detail over the generic 404 message', () => {
      expect(describeError(axiosError(404, 'Pool not found'))).toMatchObject({
        kind: 'notFound',
        message: 'This pool no longer exists.',
      });
    });

    it('maps a login response message (no status)', () => {
      expect(describeError({ detail: 'Invalid credentials' }).message).toBe('Email or password is wrong.');
    });

    it('maps a known message on an Error with no status (mock mode)', () => {
      expect(describeError(new Error('Current password is incorrect')).field).toBe('currentPassword');
    });
  });
});
