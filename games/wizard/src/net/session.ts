

export type SavedRoom = { code: string; token: string };
const key = 'guesswizard:session:v1';
const playerKey = 'guesswizard:name:v1';

// Per tab: players sharing one browser do not overwrite each other's identity.
// Credentials never appear in the share URL or the local name preference.
export function loadRoom(): SavedRoom | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) || 'null');
    return value && typeof value.code === 'string' && typeof value.token === 'string'
      ? { code: value.code, token: value.token } : null;
  } catch { return null; }
}
export function storeRoom(value: SavedRoom | null) {
  try { if (value) sessionStorage.setItem(key, JSON.stringify(value)); else sessionStorage.removeItem(key); }
  catch { /* The active tab still works without storage. */ }
}
export function storedName(): string { try { return localStorage.getItem(playerKey) || ''; } catch { return ''; } }
export function rememberName(name: string) { try { localStorage.setItem(playerKey, name.trim()); } catch { /* optional */ } }
export function inviteCode(): string {
  return location.hash.match(/^#\/?(?:room\/)?([a-z0-9]{4,8})\/?$/i)?.[1]?.toUpperCase() ?? '';
}
export function inviteUrl(code: string): string {
  const url = new URL(location.href);
  url.hash = '/room/' + encodeURIComponent(code);
  return url.href;
}
export function putRoomInUrl(code?: string) {
  const url = new URL(location.href);
  url.hash = code ? '/room/' + encodeURIComponent(code) : '';
  history.replaceState(null, '', url.href);
}
