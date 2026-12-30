import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { io } from 'socket.io-client';
import { createGameServer } from '../server/app';
import { allowedOrigins } from '../server/origins';
import { httpOrigin } from '../shared/httpOrigin';

describe('public deployment configuration', () => {
  it('accepts explicit HTTPS origins and loopback HTTP for local QA', () => {
    expect(httpOrigin(' https://example.test/ ')).toBe('https://example.test');
    expect(httpOrigin('http://127.0.0.1:4173')).toBe('http://127.0.0.1:4173');
    expect([...allowedOrigins('https://example.test/, https://example.test')]).toEqual(['https://example.test']);
  });

  it.each(['*', 'data:hello', '//example.test', 'http://example.test', 'https://x.test/room/123',
    'https://a:b@x.test', 'https://x.test?key=1', 'https://x.test#frag'])('rejects invalid public configuration: %s', (value) => {
    expect(() => httpOrigin(value)).toThrow();
  });
});

describe('Socket.IO browser origins', () => {
  const ui = 'http://127.0.0.1:41000';
  const otherUi = 'http://127.0.0.1:41001';
  const game = createGameServer({ allowedOrigins: ui });
  let base = '';

  beforeAll(async () => {
    await new Promise<void>((resolve) => game.httpServer.listen(0, '127.0.0.1', resolve));
    const address = game.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('missing listener');
    base = 'http://127.0.0.1:' + address.port;
  });
  afterAll(() => game.close());

  it('allows the configured polling origin without a wildcard and declines unlisted frontends', async () => {
    const url = base + '/socket.io/?transport=polling&EIO=4';
    const good = await fetch(url, { headers: { Origin: ui } });
    expect(good.status).toBe(200);
    expect(good.headers.get('access-control-allow-origin')).toBe(ui);
    const bad = await fetch(url, { headers: { Origin: otherUi } });
    expect(bad.status).toBe(403);
    expect(bad.headers.get('access-control-allow-origin')).toBeNull();
  });

  it('allows listed and same-origin WebSockets, and declines an unlisted frontend', async () => {
    const connect = (origin: string) => new Promise<boolean>((resolve) => {
      const client = io(base, { autoConnect: false, forceNew: true, reconnection: false,
        timeout: 2000, transports: ['websocket'], extraHeaders: { Origin: origin } });
      const done = (ok: boolean) => { client.disconnect(); resolve(ok); };
      client.once('connect', () => done(true)).once('connect_error', () => done(false)).connect();
    });
    expect(await connect(base)).toBe(true);
    expect(await connect(ui)).toBe(true);
    expect(await connect(otherUi)).toBe(false);
  });
});
