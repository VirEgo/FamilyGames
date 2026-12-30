import { ok } from 'node:assert/strict';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Socket } from 'socket.io-client';
import { createGameServer, type GameServer } from '../server/app';
import { getItem, getItemIds, ITEM_IDS, TINTS } from '../shared/catalog';
import { createBoard, createDeck } from '../shared/game';
import { NEW_YEAR_ITEMS } from '../shared/newYearCatalog';
import type {
  CreateRoomResponse, GameTheme, PeekResponse, PublicRoom, ResumeRoomResponse, SimpleResponse,
} from '../shared/types';
import { nextRoom, playUntilFinished, rememberServer, request } from './helpers';

const THEMES: readonly GameTheme[] = ['classic', 'new-year'];

function checkBoards(room: PublicRoom, theme: GameTheme) {
  expect(room.theme).toBe(theme);
  const allowed = new Set<string>(getItemIds(theme));
  for (const { board } of room.players) {
    expect(board).toHaveLength(25);
    expect(new Set(board).size).toBe(25);
    expect(board.every((id) => allowed.has(id))).toBe(true);
  }
  expect(room.drawn.every((id) => allowed.has(id))).toBe(true);
}

describe('themed catalogues', () => {
  it('keeps the original set and resolves all 36 distinct New Year items', () => {
    expect(getItemIds('classic')).toEqual(ITEM_IDS);
    expect(NEW_YEAR_ITEMS).toHaveLength(36);
    expect(new Set(NEW_YEAR_ITEMS.map(({ name }) => name)).size).toBe(36);
    expect(new Set([...ITEM_IDS, ...getItemIds('new-year')]).size).toBe(72);
    for (const item of NEW_YEAR_ITEMS) {
      expect(item.id).toMatch(/^ny-[a-z]+(?:-[a-z]+)*$/);
      expect(item.name.trim()).not.toBe('');
      expect(TINTS).toContain(item.tint);
      expect(getItem(item.id)).toEqual(item);
    }
    expect(getItem('ny-unknown')).toBeUndefined();
  });

  it.each(THEMES)('draws boards and complete decks exclusively from %s', (theme) => {
    const ids = getItemIds(theme);
    const deck = createDeck(Math.random, theme);
    expect(deck).toHaveLength(36);
    expect(new Set(deck)).toEqual(new Set(ids));
    const board = createBoard(Math.random, theme);
    expect(new Set(board).size).toBe(25);
    expect(board.every((id) => ids.includes(id))).toBe(true);
  });
});

describe('multiplayer room themes', () => {
  let server: GameServer;
  const clients: Socket[] = [];
  let connect: () => Promise<Socket>;

  beforeAll(async () => {
    server = createGameServer();
    await new Promise<void>((resolve) => server.httpServer.listen(0, '127.0.0.1', resolve));
    const addr = server.httpServer.address();
    ok(addr && typeof addr !== 'string');
    ({ connect } = rememberServer({ url: 'http://127.0.0.1:' + addr.port, close: server.close }, clients));
  });
  afterEach(() => clients.splice(0).forEach((client) => client.disconnect()));
  afterAll(() => server.close());

  it('creates classic rooms for legacy clients and rejects an invalid theme without evicting their seat', async () => {
    const host = await connect();
    const created = await request<CreateRoomResponse>(host, 'room:create', {});
    ok(created.ok);
    checkBoards(created.room, 'classic');
    for (const theme of ['typo', null]) {
      expect(await request(host, 'room:create', { theme })).toMatchObject({ ok: false, code: 'BAD_REQUEST' });
    }
    expect(await request(host, 'room:ready', { ready: true })).toMatchObject({ ok: false, code: 'NEED_PLAYER' });
  });

  it('asks an older client to refresh before it can join or replace a winter seat', async () => {
    const host = await connect();
    const guest = await connect();
    const winter = await request<CreateRoomResponse>(host, 'room:create', { theme: 'new-year' });
    const oldRoom = await request<CreateRoomResponse>(guest, 'room:create', {});
    ok(winter.ok && oldRoom.ok);
    const code = winter.room.code;
    const outdated = { ok: false, code: 'CLIENT_OUTDATED' };
    expect(await request(guest, 'room:join', { code })).toMatchObject(outdated);
    expect(await request(guest, 'room:resume', { code, token: winter.token, supportsNewYear: false })).toMatchObject(outdated);
    expect(await request(guest, 'room:peek', { code })).toMatchObject({ exists: true, playersCount: 1 });
    expect(await request(guest, 'room:peek', { code: oldRoom.room.code })).toMatchObject({ exists: true, playersCount: 1 });
    expect(await request(guest, 'room:ready', { ready: true })).toMatchObject({ ok: false, code: 'NEED_PLAYER' });
    // The failed resume must not displace the host either.
    expect(await request(host, 'room:ready', { ready: true })).toMatchObject({ ok: false, code: 'NEED_PLAYER' });
  });

  it.each(THEMES)('shares %s across an invite, reconnect, complete round and rematch', async (theme) => {
    const host = await connect();
    const guest = await connect();
    const created = await request<CreateRoomResponse>(host, 'room:create', { theme });
    ok(created.ok);
    const code = created.room.code;
    checkBoards(created.room, theme);
    expect(await request<PeekResponse>(guest, 'room:peek', { code })).toMatchObject({ theme, exists: true });
    const capability = theme === 'new-year' ? { supportsNewYear: true } : {};
    const joined = await request<CreateRoomResponse>(guest, 'room:join', { code, ...capability });
    ok(joined.ok);
    checkBoards(joined.room, theme);

    const playing = nextRoom(host, (r) => r.phase === 'playing');
    expect(await request(host, 'room:ready', { ready: true })).toEqual({ ok: true });
    expect(await request(guest, 'room:ready', { ready: true })).toEqual({ ok: true });
    const started = await playing;
    const offline = nextRoom(host, (r) => r.players.some((p) => p.id === joined.playerId && !p.connected));
    guest.disconnect();
    await offline;
    const returning = await connect();
    const resumed = await request<ResumeRoomResponse>(returning, 'room:resume', { code, token: joined.token, ...capability });
    ok(resumed.ok);
    checkBoards(resumed.room, theme);
    expect(resumed.room.players.map((p) => p.board)).toEqual(started.players.map((p) => p.board));
    const result = await playUntilFinished({
      a: host, b: returning, aSlot: 0, bSlot: 1, code,
      aId: created.playerId, bId: joined.playerId, room: resumed.room,
    });
    checkBoards(result, theme);
    expect(result.finishReason).toBe('line');
    const lobby = nextRoom(returning, (r) => r.phase === 'lobby');
    expect(await request<SimpleResponse>(host, 'game:rematch', {})).toEqual({ ok: true });
    expect(await request<SimpleResponse>(returning, 'game:rematch', {})).toEqual({ ok: true });
    const rematch = await lobby;
    checkBoards(rematch, theme);
    expect(rematch.drawn).toEqual([]);

    const playingAgain = nextRoom(returning, (r) => r.round === 2);
    expect(await request(host, 'room:ready', { ready: true })).toEqual({ ok: true });
    expect(await request(returning, 'room:ready', { ready: true })).toEqual({ ok: true });
    const second = await playingAgain;
    const firstDraw = nextRoom(host, (r) => r.drawn.length === 1);
    expect(await request(second.turn === 0 ? host : returning, 'game:draw', {})).toEqual({ ok: true });
    checkBoards(await firstDraw, theme);
  });
});
