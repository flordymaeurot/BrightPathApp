const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;

// Quick check: can we reach the server, and how fast?
export async function checkConnection(timeoutMs = 4000) {
  const start = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    await fetch(`${SUPABASE_URL}/auth/v1/health`, { signal: controller.signal });
    const ms = Date.now() - start;
    return { ok: true, slow: ms > 2500, ms };
  } catch (e) {
    return { ok: false, slow: true, ms: Date.now() - start };
  } finally {
    clearTimeout(timer);
  }
}