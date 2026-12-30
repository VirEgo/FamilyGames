import { afterEach, describe, expect, it } from 'vitest';
import type { Socket } from 'socket.io-client';
import { createRoomAdmission } from '../server/admission';
import { createGameServer, type GameServer } from '../server/app';
import type { CreateRoomResponse, PeekResponse, ResumeRoomResponse, SimpleResponse } from '../shared/types';
import { nextRoom, rememberServer, request } from './helpers';

describe('room admission', () => {
  it('refills independently, shares a process budget, and never needs a timer', () => {
    let ms = 0;
    const limits = createRoomAdmission({
      maxRooms: 2, createsPerMinute: 2, totalCreatesPerMinute: 3,
      peeksPerMinute: 1, totalPeeksPerMinute: 2,
    }, () => ms);
    const a = limits.forSocket();
    const b = limits.forSocket();
    expect(a.peek()).toBeNull();
    expect(a.peek()).toBe('RATE_LIMITED');
    expect(b.peek()).toBeNull();
    expect(limits.forSocket().peek()).toBe('RATE_LIMITED');
    expect(a.create(0)).toBeNull();
    expect(a.create(1)).toBeNull();
    expect(a.create(0)).toBe('RATE_LIMITED');
    expect(b.create(0)).toBeNull();
    expect(limits.forSocket().create(0)).toBe('RATE_LIMITED');
    ms = 29_999;
    expect(a.create(0)).toBe('RATE_LIMITED');
    ms = 30_000;
    expect(a.create(0)).toBeNull();
    ms = 60_000;
    expect(a.peek()).toBeNull();
    expect(b.create(2)).toBe('ROOM_CAPACITY');
    expect(b.create(1)).toBeNull();
  });

  it('does not silently accept invalid limits', () => {
    for (const maxRooms of [0, -1, 0.5, Infinity, NaN]) {
      expect(() => createRoomAdmission({ maxRooms })).toThrow(RangeError);
    }
  });

  const clients: Socket[] = [];
  let server: GameServer | undefined;
  afterEach(async () => {
    for (const client of clients.splice(0)) client.disconnect();
    await server?.close();
    server = undefined;
  });

  async function start() {
    const current = createGameServer({ admissionLimits: { maxRooms: 1, peeksPerMinute: 1 } });
    server = current;
    await new Promise<void>((ready) => current.httpServer.listen(0, '127.0.0.1', ready));
    const address = current.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('Missing local port');
    return rememberServer({ url: 'http://127.0.0.1:' + address.port, close: current.close }, clients).connect;
  }

  it('returns a clear capacity error without losing the current room and releases capacity on leave', async () => {
    const connect = await start();
    const host = await connect();
    const other = await connect();
    const created = await request<CreateRoomResponse>(host, 'room:create', {});
    if (!created.ok) throw new Error(created.error);
    expect(await request<CreateRoomResponse>(host, 'room:create', {}))
      .toMatchObject({ ok: false, code: 'ROOM_CAPACITY', error: expect.any(String) });
    expect(await request<CreateRoomResponse>(other, 'room:create', {}))
      .toMatchObject({ ok: false, code: 'ROOM_CAPACITY' });
    expect(await request<PeekResponse>(other, 'room:peek', { code: created.room.code }))
      .toMatchObject({ exists: true, playersCount: 1 });
    expect(await request<SimpleResponse>(host, 'room:leave', { code: created.room.code, token: created.token }))
      .toEqual({ ok: true });
    expect(await request<CreateRoomResponse>(other, 'room:create', {})).toMatchObject({ ok: true });
  });

  it('keeps resume, join and gameplay available after a peek limit, including two players on loopback', async () => {
    const connect = await start();
    const host = await connect();
    const guest = await connect();
    const created = await request<CreateRoomResponse>(host, 'room:create', {});
    if (!created.ok) throw new Error(created.error);
    const code = created.room.code;
    expect(await request<PeekResponse>(guest, 'room:peek', { code })).toMatchObject({ exists: true });
    expect(await request<PeekResponse>(guest, 'room:peek', { code })).toMatchObject({ ok: false, code: 'RATE_LIMITED' });
    expect(await request<PeekResponse>(host, 'room:peek', { code })).toMatchObject({ exists: true });
    expect(await request<CreateRoomResponse>(guest, 'room:join', { code })).toMatchObject({ ok: true });
    const newHost = await connect();
    expect(await request<ResumeRoomResponse>(newHost, 'room:resume', { code, token: created.token })).toMatchObject({ ok: true });
    expect(await request<SimpleResponse>(newHost, 'room:ready', { ready: true })).toEqual({ ok: true });
    const playing = nextRoom(guest, (room) => room.phase === 'playing');
    expect(await request<SimpleResponse>(guest, 'room:ready', { ready: true })).toEqual({ ok: true });
    const room = await playing;
    expect(await request<SimpleResponse>(room.turn === 0 ? newHost : guest, 'game:draw', {})).toEqual({ ok: true });
  });
});
