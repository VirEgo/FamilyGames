import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Socket } from 'socket.io-client';
import { createGameServer, type GameServer } from '../server/app';
import type {
  CreateRoomResponse,
  PeekResponse,
  ResumeRoomResponse,
  SimpleResponse,
} from '../shared/types';
import { createRoom, joinRoom, nextRoom, rememberServer, request } from './helpers';

describe('сервер комнат', () => {
  let server: GameServer;
  let clients: Socket[] = [];
  let connect: () => Promise<Socket>;

  beforeAll(async () => {
    server = createGameServer();
    await new Promise<void>((resolve) => {
      server.httpServer.listen(0, '127.0.0.1', resolve);
    });
    const address = server.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('Не удалось получить порт сервера');
    ({ connect } = rememberServer({ url: `http://127.0.0.1:${address.port}`, close: server.close }, clients));
  });

  afterEach(() => {
    for (const client of clients) client.disconnect();
    clients = [];
  });

  afterAll(async () => {
    await server.close();
  });

  it('отвечает на проверку здоровья и не находит несуществующую комнату', async () => {
    const response = await fetch(`http://127.0.0.1:${(server.httpServer.address() as { port: number }).port}/api/health`);
    const body = (await response.json()) as { ok: boolean; rooms: number; uptime: number };
    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(typeof body.rooms).toBe('number');
    expect(typeof body.uptime).toBe('number');

    const probe = await connect();
    const peek = await request<PeekResponse>(probe, 'room:peek', { code: '00000' });
    expect(peek).toEqual({ ok: true, exists: false });
  });

  it('создаёт комнату с кодом из пяти символов и полем 5×5', async () => {
    const created = await createRoom(connect, '  Саша  ');
    const room = created.res.room;

    expect(room.code).toMatch(/^[A-HJ-NP-Z2-9]{5}$/);
    expect(room.phase).toBe('lobby');
    expect(room.players).toHaveLength(1);
    expect([0, 1]).toContain(room.turn);
    expect(room.deckCount).toBe(0);
    expect(room.round).toBe(0);
    expect(room.lastMove).toBeNull();
    expect(room.searchEndsAt).toBeNull();
    expect(room.winner).toBeNull();

    const host = room.players[0];
    expect(host.id).toBe(created.playerId);
    expect(host.slot).toBe(0);
    expect(host.name).toBe('Саша');
    expect(host.connected).toBe(true);
    expect(host.ready).toBe(false);
    expect(host.rematch).toBe(false);
    expect(host.marked).toEqual([]);
    expect(host.board).toHaveLength(25);
    expect(new Set(host.board).size).toBe(25);
    expect(created.token.length).toBeGreaterThan(10);

    const peek = await request<PeekResponse>(created.socket, 'room:peek', { code: created.code });
    expect(peek).toMatchObject({
      ok: true,
      exists: true,
      code: created.code,
      phase: 'lobby',
      hostName: 'Саша',
      playersCount: 1,
      canJoin: true,
    });
  });

  it('принимает второго игрока по коду в любом регистре и не пускает третьего', async () => {
    const created = await createRoom(connect, 'Саша');
    const joinedUpdate = nextRoom(created.socket, (room) => room.players.length === 2);
    const joined = await joinRoom(connect, `  ${created.code.toLowerCase()}  `, 'Женя');
    const lobby = await joinedUpdate;

    expect(lobby.players).toHaveLength(2);
    expect(lobby.players.map((player) => player.slot)).toEqual([0, 1]);
    expect(new Set(lobby.players.map((player) => player.id)).size).toBe(2);
    expect(lobby.players[1].id).toBe(joined.playerId);
    expect(lobby.players[1].name).toBe('Женя');
    expect(lobby.players[1].board).toHaveLength(25);
    expect(lobby.players[1].connected).toBe(true);
    expect(joined.token).not.toBe(created.token);

    const third = await connect();
    const peek = await request<PeekResponse>(third, 'room:peek', { code: created.code });
    expect(peek).toMatchObject({ ok: true, exists: true, playersCount: 2, canJoin: false });

    const thirdJoin = await request<CreateRoomResponse>(third, 'room:join', {
      code: created.code,
      name: 'Лишний',
    });
    expect(thirdJoin.ok).toBe(false);
    if (!thirdJoin.ok) expect(thirdJoin.code).toBe('ROOM_FULL');
  });

  it('обезличивает пустые имена и ограничивает длину 18 символами', async () => {
    const empty = await createRoom(connect, '   ');
    expect(empty.res.room.players[0].name).toBe('Гость');

    const long = await createRoom(connect, 'Очень длинное имя игрока для бинго');
    const longName = long.res.room.players[0].name;
    expect(Array.from(longName).length).toBeLessThanOrEqual(18);
    expect(longName.startsWith('Очень длинное имя')).toBe(true);

    const spaced = await createRoom(connect, '  Маша   Петрова  ');
    expect(spaced.res.room.players[0].name).toBe('Маша Петрова');
  });

  it('проверяет готовность, фазу и наличие второго игрока', async () => {
    const created = await createRoom(connect, 'Один');

    const readyAlone = await request<SimpleResponse>(created.socket, 'room:ready', { ready: true });
    expect(readyAlone.ok).toBe(false);
    if (!readyAlone.ok) expect(readyAlone.code).toBe('NEED_PLAYER');

    const badPayload = await request<SimpleResponse>(created.socket, 'room:ready', {
      ready: 'да',
    });
    expect(badPayload.ok).toBe(false);
    if (!badPayload.ok) expect(badPayload.code).toBe('BAD_REQUEST');

    const drawInLobby = await request<SimpleResponse>(created.socket, 'game:draw', {});
    expect(drawInLobby.ok).toBe(false);
    if (!drawInLobby.ok) expect(drawInLobby.code).toBe('WRONG_PHASE');

    const markInLobby = await request<SimpleResponse>(created.socket, 'game:mark', {
      itemId: 'moon',
    });
    expect(markInLobby.ok).toBe(false);
    if (!markInLobby.ok) expect(markInLobby.code).toBe('WRONG_PHASE');

    const rematchInLobby = await request<SimpleResponse>(created.socket, 'game:rematch', {});
    expect(rematchInLobby.ok).toBe(false);
    if (!rematchInLobby.ok) expect(rematchInLobby.code).toBe('WRONG_PHASE');

    const stranger = await connect();
    const notInRoom = await request<SimpleResponse>(stranger, 'room:ready', { ready: true });
    expect(notInRoom.ok).toBe(false);
    if (!notInRoom.ok) expect(notInRoom.code).toBe('NOT_IN_ROOM');

    const strangerDraw = await request<SimpleResponse>(stranger, 'game:draw', {});
    expect(strangerDraw.ok).toBe(false);
    if (!strangerDraw.ok) expect(strangerDraw.code).toBe('NOT_IN_ROOM');

    const strangerMark = await request<SimpleResponse>(stranger, 'game:mark', { itemId: 'moon' });
    expect(strangerMark.ok).toBe(false);
    if (!strangerMark.ok) expect(strangerMark.code).toBe('NOT_IN_ROOM');
  });

  it('сохраняет подключение и готовность после отключения и возврата по токену', async () => {
    const created = await createRoom(connect, 'Аня');
    const joinWait = nextRoom(created.socket, (room) => room.players.length === 2);
    const joined = await joinRoom(connect, created.code, 'Боря');
    await joinWait;

    const offlineWait = nextRoom(created.socket, (room) =>
      room.players.some((player) => player.id === joined.playerId && !player.connected),
    );
    joined.socket.disconnect();
    const offline = await offlineWait;
    expect(offline.players.find((player) => player.id === joined.playerId)?.connected).toBe(false);

    const resumedSocket = await connect();
    const onlineWait = nextRoom(created.socket, (room) =>
      room.players.some((player) => player.id === joined.playerId && player.connected),
    );
    const resume = await request<ResumeRoomResponse>(resumedSocket, 'room:resume', {
      code: created.code,
      token: joined.token,
    });
    expect(resume.ok).toBe(true);
    if (resume.ok) {
      expect(resume.playerId).toBe(joined.playerId);
      expect(resume.room.players).toHaveLength(2);
      expect(resume.room.players.find((player) => player.id === joined.playerId)?.connected).toBe(true);
    }
    await onlineWait;

    const wrongToken = await request<ResumeRoomResponse>(resumedSocket, 'room:resume', {
      code: created.code,
      token: 'чужой-токен',
    });
    expect(wrongToken.ok).toBe(false);
    if (!wrongToken.ok) expect(wrongToken.code).toBe('INVALID_TOKEN');

    const wrongCode = await request<ResumeRoomResponse>(resumedSocket, 'room:resume', {
      code: '00000',
      token: joined.token,
    });
    expect(wrongCode.ok).toBe(false);
    if (!wrongCode.ok) expect(wrongCode.code).toBe('ROOM_NOT_FOUND');

    const secondTab = await connect();
    const secondResume = await request<ResumeRoomResponse>(secondTab, 'room:resume', {
      code: created.code,
      token: joined.token,
    });
    expect(secondResume.ok).toBe(true);

    const staleTab = await request<SimpleResponse>(resumedSocket, 'room:ready', { ready: true });
    expect(staleTab.ok).toBe(false);
    if (!staleTab.ok) expect(staleTab.code).toBe('NOT_IN_ROOM');

    const readyWait = nextRoom(created.socket, (room) =>
      room.players.some((player) => player.id === joined.playerId && player.ready),
    );
    const freshReady = await request<SimpleResponse>(secondTab, 'room:ready', { ready: true });
    expect(freshReady.ok).toBe(true);
    const readyRoom = await readyWait;
    expect(readyRoom.players.find((player) => player.id === joined.playerId)?.ready).toBe(true);
  });

  it('корректно отпускает игрока из лобби и закрывает пустую комнату', async () => {
    const created = await createRoom(connect, 'Аня');
    const joinWait = nextRoom(created.socket, (room) => room.players.length === 2);
    const joined = await joinRoom(connect, created.code, 'Боря');
    await joinWait;

    const leaveWait = nextRoom(created.socket, (room) => room.players.length === 1);
    const leave = await request<SimpleResponse>(joined.socket, 'room:leave', {});
    expect(leave.ok).toBe(true);
    const afterLeave = await leaveWait;
    expect(afterLeave.players).toHaveLength(1);
    expect(afterLeave.players[0].id).toBe(created.playerId);
    expect(afterLeave.phase).toBe('lobby');

    const peek = await request<PeekResponse>(created.socket, 'room:peek', { code: created.code });
    expect(peek).toMatchObject({ ok: true, exists: true, playersCount: 1, canJoin: true });

    const repeatLeave = await request<SimpleResponse>(joined.socket, 'room:leave', {
      code: created.code,
      token: joined.token,
    });
    expect(repeatLeave.ok).toBe(true);

    const hostLeave = await request<SimpleResponse>(created.socket, 'room:leave', {});
    expect(hostLeave.ok).toBe(true);
    const peekAfterClose = await request<PeekResponse>(created.socket, 'room:peek', {
      code: created.code,
    });
    expect(peekAfterClose).toEqual({ ok: true, exists: false });
  });

  it('возвращает понятные ошибки для неизвестного кода и некорректных запросов', async () => {
    const client = await connect();
    const joinUnknown = await request<CreateRoomResponse>(client, 'room:join', {
      code: '00000',
      name: 'Гость',
    });
    expect(joinUnknown.ok).toBe(false);
    if (!joinUnknown.ok) expect(joinUnknown.code).toBe('ROOM_NOT_FOUND');

    const emptyCode = await request<PeekResponse>(client, 'room:peek', { code: '' });
    expect(emptyCode).toEqual({ ok: true, exists: false });

    const weirdPayload = await request<CreateRoomResponse>(
      client,
      'room:create',
      null as unknown as Record<string, never>,
    );
    expect(weirdPayload.ok).toBe(true);
    if (weirdPayload.ok) expect(weirdPayload.room.players[0].name).toBe('Гость');
  });
});
