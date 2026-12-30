import { readdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '../shared/catalog';

describe('portrait catalogue', () => {
  it('ships exactly one distinct local WebP portrait for every playable character', () => {
    const dir = new URL('../src/assets/portraits/', import.meta.url);
    const files = readdirSync(dir).filter(name => name.endsWith('.webp')).sort();
    expect(files).toEqual(CHARACTERS.map(c => c.id + '.webp').sort());
    const hashes = files.map(name => {
      const bytes = readFileSync(new URL(name,dir));
      expect(bytes.toString('ascii', 0, 4)).toBe('RIFF');
      expect(bytes.toString('ascii', 8, 12)).toBe('WEBP');
      expect(bytes.byteLength).toBeGreaterThan(1000);
      expect(bytes.byteLength).toBeLessThan(80_000);
      return createHash('sha256').update(bytes).digest('hex');
    });
    expect(new Set(hashes).size).toBe(CHARACTERS.length);
  });
});
