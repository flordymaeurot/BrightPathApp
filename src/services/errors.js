// @ts-nocheck
// Turns Supabase/PostgREST errors into short messages a student can read.
export function friendlyError(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback;
  const msg = String(error.message || '');
  if (/network request failed|failed to fetch|fetch failed/i.test(msg)) {
    return 'No connection. Check your internet and try again.';
  }
  if (/invalid login credentials/i.test(msg)) return 'Invalid email or password.';
  if (/already registered|already been registered/i.test(msg)) return 'An account with this email already exists.';
  if (/row-level security|permission denied/i.test(msg)) return 'You are not allowed to do that.';
  return msg || fallback;
}
