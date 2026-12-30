import { afterEach, describe, expect, it, vi } from 'vitest';

function memoryStorage(values = new Map<string, string>()) {
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value); },
    removeItem: (key: string) => { values.delete(key); },
  };
}

async function preferences() {
  vi.resetModules();
  return import('../src/lib/storage');
}

afterEach(() => vi.unstubAllGlobals());

describe('seasonal deck preference', () => {
  it.each([
    [2026, 11, 1, 'new-year'], [2026, 11, 31, 'new-year'],
    [2027, 0, 1, 'new-year'], [2027, 0, 14, 'new-year'],
    [2027, 0, 15, 'classic'], [2027, 10, 30, 'classic'],
  ] as const)('uses the calendar default for %d/%d/%d without persisting it', async (year, month, day, expected) => {
    const storage = memoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
    const { loadGameTheme } = await preferences();
    expect(loadGameTheme(new Date(year, month, day, 12))).toBe(expected);
    expect(storage.values.size).toBe(0);
  });

  it('keeps only explicit choices across refresh and seasonal boundaries', async () => {
    const storage = memoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
    let theme = await preferences();
    theme.saveGameTheme('classic');
    theme = await preferences();
    expect(theme.loadGameTheme(new Date(2026, 11, 31, 12))).toBe('classic');
    theme.saveGameTheme('new-year');
    theme = await preferences();
    expect(theme.loadGameTheme(new Date(2027, 1, 15, 12))).toBe('new-year');
  });

  it('ignores malformed stored preferences', async () => {
    vi.stubGlobal('window', { localStorage: memoryStorage(new Map([['tb:theme', 'stale']])) });
    const { loadGameTheme } = await preferences();
    expect(loadGameTheme(new Date(2026, 11, 31, 12))).toBe('new-year');
  });

  it('allows a choice in the current page even if storage access itself throws', async () => {
    vi.stubGlobal('window', { get localStorage() { throw new Error('Storage unavailable'); } });
    const { loadGameTheme, saveGameTheme } = await preferences();
    expect(loadGameTheme(new Date(2026, 11, 31, 12))).toBe('new-year');
    saveGameTheme('classic');
    expect(loadGameTheme(new Date(2026, 11, 31, 12))).toBe('classic');
  });
});
