// GitHub Pages supplies this public URL via Angular CLI --define. With no
// deployment configuration, multiplayer is disabled gracefully; solo still works.
declare const BATTLESHIP_WS_URL: string;
declare const BATTLESHIP_FAMILY: boolean;

function configuredEndpoint(value: unknown): string {
  if (typeof value !== 'string' || !value) return '';
  try {
    const url = new URL(value);
    return url.protocol === 'wss:' && url.hostname && !url.username && !url.password && !url.search && !url.hash
      ? url.href : '';
  } catch {
    return '';
  }
}

const family = typeof BATTLESHIP_FAMILY === 'boolean' && BATTLESHIP_FAMILY;

export const environment = {
  production: true,
  family,
  wsUrl: family
    ? `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/battleship/socket`
    : configuredEndpoint(typeof BATTLESHIP_WS_URL === 'string' ? BATTLESHIP_WS_URL : ''),
};
