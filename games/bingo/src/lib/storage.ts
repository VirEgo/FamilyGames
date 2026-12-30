import type { GameTheme } from '@shared/types';

const THEME_KEY = 'tb:theme';
const NAME_KEY = 'tb:name';
const SOUND_KEY = 'tb:sound';
const ROOM_KEY_PREFIX = 'tb:room:';
export const ROOM_CODE_LENGTH = 5;

export interface StoredRoomSession {
  token: string;
  playerId: string;
}

// Accessing window.sessionStorage itself can throw (e.g. restricted embeds).
// Keep the fallback tab-local: room credentials never go into localStorage.
type Store = 'localStorage' | 'sessionStorage';
const fallback: Record<Store, Map<string, string | null>> = {
  localStorage: new Map(),
  sessionStorage: new Map(),
};

function read(store: Store, key: string): string | null {
  if (fallback[store].has(key)) return fallback[store].get(key) ?? null;
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
}

function write(store: Store, key: string, value: string | null): void {
  try {
    if (value === null) window[store].removeItem(key);
    else window[store].setItem(key, value);
    fallback[store].delete(key);
  } catch {
    fallback[store].set(key, value);
  }
}

export function normalizeCode(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, ROOM_CODE_LENGTH);
}

// Calendar defaults are evaluated only for a new table; invitations take their theme from the server.
export function loadGameTheme(today = new Date()): GameTheme {
  const saved = read('localStorage', THEME_KEY);
  if (saved === 'classic' || saved === 'new-year') return saved;
  const month = today.getMonth();
  return month === 11 || (month === 0 && today.getDate() <= 14) ? 'new-year' : 'classic';
}

export function saveGameTheme(theme: GameTheme): void {
  write('localStorage', THEME_KEY, theme);
}

export function loadName(): string {
  return read('localStorage', NAME_KEY) ?? '';
}

export function saveName(name: string): void {
  write('localStorage', NAME_KEY, name);
}

export function loadSoundEnabled(): boolean {
  return read('localStorage', SOUND_KEY) !== 'off';
}

export function saveSoundEnabled(enabled: boolean): void {
  write('localStorage', SOUND_KEY, enabled ? 'on' : 'off');
}

export function loadRoomSession(code: string): StoredRoomSession | null {
  const key = ROOM_KEY_PREFIX + code;
  const raw = read('sessionStorage', key);
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (typeof value?.token === 'string' && value.token &&
        typeof value.playerId === 'string' && value.playerId) {
      return { token: value.token, playerId: value.playerId };
    }
  } catch {
    // Drop corrupted data rather than repeatedly attempting a bad resume.
  }
  write('sessionStorage', key, null);
  return null;
}

export function saveRoomSession(code: string, session: StoredRoomSession): void {
  write('sessionStorage', ROOM_KEY_PREFIX + code, JSON.stringify(session));
}

export function clearRoomSession(code: string, token: string): void {
  if (loadRoomSession(code)?.token === token) {
    write('sessionStorage', ROOM_KEY_PREFIX + code, null);
  }
}
