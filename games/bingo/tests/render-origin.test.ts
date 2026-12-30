import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io } from 'socket.io-client';
import { createGameServer } from '../server/app';
import { configuredOrigins } from '../server/origins';

const pagesOrigin = 'https://virego.github.io';
const renderOrigin = 'https://bingo.example.test';
const unrelatedOrigin = 'https://other.example.test';

describe('Render public origin configuration', () => {
  it('keeps explicit origins and normalizes and deduplicates the provider URL', () => {
    expect(configuredOrigins(pagesOrigin, renderOrigin + '/')).toBe(pagesOrigin + ',' + renderOrigin);
    expect(configuredOrigins(renderOrigin, renderOrigin + '/')).toBe(renderOrigin);
    expect(configuredOrigins(undefined, renderOrigin)).toBe(renderOrigin);
    expect(configuredOrigins(pagesOrigin)).toBe(pagesOrigin);
    expect(configuredOrigins()).toBe('');
  });

  it.each(['*', 'http://bingo.example.test', renderOrigin + '/room/ABCDE', renderOrigin + '?foo=1',
    renderOrigin + ',' + unrelatedOrigin])('rejects invalid provider URL: %s', (url) => {
    expect(() => configuredOrigins(pagesOrigin, url)).toThrow();
  });

  it('still rejects invalid explicit origins when the provider URL is valid', () => {
    expect(() => configuredOrigins('*', renderOrigin)).toThrow();
  });
});

describe('TLS-terminated hosting handshake', () => {
  const game = createGameServer({ allowedOrigins: configuredOrigins(pagesOrigin, renderOrigin) });
  let base = '';

  beforeAll(async () => {
    await new Promise<void>((resolve) => game.httpServer.listen(0, '127.0.0.1', resolve));
    const address = game.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('missing listener');
    base = 'http://127.0.0.1:' + address.port;
  });
  afterAll(() => game.close());

  it('allows both HTTPS browser origins despite the backend serving loopback HTTP', async () => {
    const connect = (origin: string, extraHeaders: Record<string, string> = {}) => new Promise<boolean>((resolve) => {
      const client = io(base, {
        forceNew: true,
        autoConnect: false,
        reconnection: false,
        timeout: 2000,
        transports: ['websocket'],
        extraHeaders: { ...extraHeaders, Origin: origin },
      });
      const done = (ok: boolean) => { client.disconnect(); resolve(ok); };
      client.once('connect', () => done(true)).once('connect_error', () => done(false)).connect();
    });
    expect(await connect(pagesOrigin)).toBe(true);
    expect(await connect(renderOrigin)).toBe(true);
    expect(await connect(unrelatedOrigin, {
      'X-Forwarded-Host': 'other.example.test',
      'X-Forwarded-Proto': 'https',
    })).toBe(false);
  });

  it('returns the exact configured CORS origin for polling without trusting proxy headers', async () => {
    const url = base + '/socket.io/?transport=polling&EIO=4';
    for (const origin of [pagesOrigin, renderOrigin]) {
      const response = await fetch(url, { headers: { Origin: origin } });
      expect(response.status).toBe(200);
      expect(response.headers.get('access-control-allow-origin')).toBe(origin);
      await response.text();
    }
    const response = await fetch(url, { headers: {
      Origin: unrelatedOrigin,
      'X-Forwarded-Host': 'other.example.test',
      'X-Forwarded-Proto': 'https',
    } });
    expect(response.status).toBe(403);
    expect(response.headers.get('access-control-allow-origin')).toBeNull();
    await response.text();
  });
});
