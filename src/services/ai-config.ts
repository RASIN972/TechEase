/**
 * AI API key is **not** configurable in the app UI.
 * Set at build time: `EXPO_PUBLIC_AI_API_KEY` in `.env` (local) or EAS Secrets / CI (production).
 *
 * Note: `EXPO_PUBLIC_*` is embedded in the client bundle. That hides the key from normal users
 * but not from determined reverse-engineering; for stronger protection, use a backend proxy.
 */

export function getBuildTimeApiKey(): string {
  const key = process.env.EXPO_PUBLIC_AI_API_KEY;
  return typeof key === 'string' ? key.trim() : '';
}

/** Returns true when a key is present — useful for debug logging. */
export function hasApiKey(): boolean {
  return getBuildTimeApiKey().length > 0;
}
