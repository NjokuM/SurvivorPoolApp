// One rule for every new password: signup, reset and change. Matches the
// backend's MIN_PASSWORD_LENGTH (app/schemas/user_schema.py).
export const MIN_PASSWORD_LENGTH = 8;
export const PASSWORD_TOO_SHORT = `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`;
