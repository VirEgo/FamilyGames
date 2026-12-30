import type { IncomingMessage } from 'node:http';
import type { TLSSocket } from 'node:tls';
import { MAX_PLAYER_NAME_LENGTH } from '../shared/protocol';

export const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CODE_LENGTH = 6;
export const MAX_NAME_LENGTH = MAX_PLAYER_NAME_LENGTH;

export function roomCode(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 12) return;
  const code = value.trim().toUpperCase();
  if (code.length === CODE_LENGTH && [...code].every(c => CODE_ALPHABET.includes(c))) return code;
}

export function playerName(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > 100) return;
  // Do not let control or bidi-format characters spoof labels or hide important text.
  if (/[\p{Cc}\p{Cf}]/u.test(value)) return;
  const name = value.normalize('NFC').trim().replace(/\s+/gu, ' ');
  if (name.length && [...name].length <= MAX_NAME_LENGTH) return name;
}

export function trustedOrigins(...values: (string | undefined)[]): Set<string> {
  const result = new Set<string>();
  for (const raw of values.flatMap(s => s?.split(',') ?? [])) {
    const origin = raw.trim();
    if (!origin) continue;
    const url = new URL(origin);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password ||
        url.hostname.includes('*') || url.pathname !== '/' || url.search || url.hash) {
      throw new Error('В ALLOWED_ORIGINS укажите адрес сайта без пути, например https://example.com');
    }
    result.add(url.origin);
  }
  return result;
}

export function acceptsOrigin(req: IncomingMessage, allowed: ReadonlySet<string>): boolean {
  const origin = req.headers.origin;
  if (origin === undefined) return true; // Same-origin polling/Node. Session checks still apply.
  if (allowed.has(origin)) return true;
  const scheme = (req.socket as TLSSocket).encrypted ? 'https' : 'http';
  return !!req.headers.host && origin === scheme + '://' + req.headers.host;
}

// Fixed maximum keys and idle expiry. Buckets are shared between sockets at an IP, but
// gameplay and legitimate reconnects never spend room discovery/creation quotas.
export class WindowBudget {
  private buckets = new Map<string, { started: number; count: number }>();
  constructor(readonly limit: number, readonly windowMs = 60_000, readonly maxKeys = 4096) {}
  take(key: string): boolean {
    const now = Date.now();
    const entry = this.buckets.get(key);
    if (entry && now - entry.started < this.windowMs) return ++entry.count <= this.limit;
    if (!entry && this.buckets.size >= this.maxKeys) return false;
    this.buckets.set(key, { started: now, count: 1 });
    return true;
  }
  sweep(): void {
    const before = Date.now() - this.windowMs;
    for (const [k,v] of this.buckets) if (v.started <= before) this.buckets.delete(k);
  }
}
