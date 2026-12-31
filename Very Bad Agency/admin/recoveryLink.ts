export type Recovery = { tokenHash: string } | { accessToken: string; refreshToken: string };

// Accepts the emailed link itself, or the address the browser shows after it was clicked.
export function parseRecoveryLink(value: string, projectRef: string): Recovery | null {
  let url: URL;
  try { url = new URL(value.trim()); } catch { return null; }
  if (url.origin === `https://${projectRef}.supabase.co` && url.pathname === '/auth/v1/verify' && url.searchParams.get('type') === 'recovery') {
    const tokenHash = url.searchParams.get('token');
    return tokenHash ? { tokenHash } : null;
  }
  const hash = new URLSearchParams(url.hash.slice(1));
  const accessToken = hash.get('access_token'), refreshToken = hash.get('refresh_token');
  return ['localhost', '127.0.0.1'].includes(url.hostname) && hash.get('type') === 'recovery' && accessToken && refreshToken
    ? { accessToken, refreshToken } : null;
}
