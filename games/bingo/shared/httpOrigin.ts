/** Public configuration must be an origin, never a URL containing credentials or a path. */
export function httpOrigin(input: string): string {
  const value = input.trim();
  let url: URL;
  try { url = new URL(value); } catch { throw new Error('Expected an HTTPS origin (example: https://bingo.example).'); }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if (!/^https?:\/\//i.test(value) || /[?#*\\]/.test(value) || url.username || url.password ||
      url.pathname !== '/' || !(url.protocol === 'https:' || (loopback && url.protocol === 'http:'))) {
    throw new Error('Use an HTTPS origin with no path, query or credentials (HTTP is allowed on loopback only).');
  }
  return url.origin;
}
