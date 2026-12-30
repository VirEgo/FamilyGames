import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import type { Socket } from 'socket.io-client';
import { createGameServer, type GameServer } from '../server/app';
import { allWinningLines } from '../shared/game';
import type {
  CreateRoomResponse,
  PeekResponse,
  SimpleResponse,
} from '../shared/types';
import {
  createRoom,
  drawUntilSearchStarts,
  joinRoom,
  nextRoom,
  playUntilFinished,
  rememberServer,
  request,
  socketForSlot,
  startPlaying,
  watchRoom,
  type PlayerPair,
} from './helpers';

const TEST_SEARCH_WINDOW_MS = 1000;

describe('игровой сервер', () => {
  let server: GameServer;
  let url = '';
  let clients: Socket[] = [];
  let connect: () => Promise<Socket>;

  beforeAll(async () => {
    server = createGameServer({ searchWindowMs: TEST_SEARCH_WINDOW_MS });
    await new Promise<void>((resolve) => {
      server.httpServer.listen(0, '127.0.0.1', resolve);
    });
    const address = server.httpServer.address();
    if (!address || typeof address === 'string') throw new Error('Не удалось получить порт сервера');
    url = `http://127.0.0.1:${address.port}`;
    ({ connect } = rememberServer({ url, close: server.close }, clients));
  });

  afterEach(() => {
    for (const client of clients) client.disconnect();
    clients = [];
  });

  afterAll(async () => {
    await server.close();
  });

  it('стартует после готовности обоих и строго соблюдает очередь хода', async () => {
    const pair = await startPlaying(connect);
    const room = pair.room;

    expect(room.phase).toBe('playing');
    expect(room.round).toBe(1);
    expect(room.deckCount).toBe(36);
    expect(room.drawn).toEqual([]);
    expect(room.lastMove).toBeNull();
    expect(room.searchEndsAt).toBeNull();
    expect(room.winner).toBeNull();
    expect(room.winningLines).toEqual([null, null]);
    expect(room.startedAt).not.toBeNull();
    expect(new Set([pair.aSlot, pair.bSlot])).toEqual(new Set([0, 1]));
    expect(room.players).toHaveLength(2);

    for (const player of room.players) {
      expect(player.board).toHaveLength(25);
      expect(new Set(player.board).size).toBe(25);
      expect(player.marked).toEqual([]);
      expect(player.ready).toBe(false);
      expect(player.rematch).toBe(false);
      expect(player.connected).toBe(true);
    }

    const active = room.turn === pair.aSlot ? pair.a : pair.b;
    const waiting = room.turn === pair.aSlot ? pair.b : pair.a;

    const wrongTurn = await request<SimpleResponse>(waiting, 'game:draw', {});
    expect(wrongTurn.ok).toBe(false);
    if (!wrongTurn.ok) expect(wrongTurn.code).toBe('NOT_YOUR_TURN');

    const readyInGame = await request<SimpleResponse>(waiting, 'room:ready', { ready: true });
    expect(readyInGame.ok).toBe(false);
    if (!readyInGame.ok) expect(readyInGame.code).toBe('WRONG_PHASE');

    const update = nextRoom(pair.a);
    const firstDraw = await request<SimpleResponse>(active, 'game:draw', {});
    expect(firstDraw.ok).toBe(true);
    const after = await update;
    expect(after.phase).toBe('playing');
    expect(after.deckCount).toBe(35);
    expect(after.drawn).toHaveLength(1);
    expect(after.lastMove?.by).toBe(room.turn);
    expect(after.lastMove?.at).toBeTypeOf('number');
    for (const player of after.players) {
      expect(player.marked).toEqual([]);
    }

    if (after.searchEndsAt !== null) {
      expect(after.searchEndsAt).toBe((after.lastMove?.at ?? 0) + TEST_SEARCH_WINDOW_MS);
      expect(after.turn).toBe(room.turn);
      expect(after.lastMove?.nextTurn).toBeNull();
      expect(after.lastMove?.winningCells).toEqual([null, null]);

      const tooFast = await request<SimpleResponse>(active, 'game:draw', {});
      expect(tooFast.ok).toBe(false);
      if (!tooFast.ok) expect(tooFast.code).toBe('SEARCH_ACTIVE');

      const waitingDraw = await request<SimpleResponse>(waiting, 'game:draw', {});
      expect(waitingDraw.ok).toBe(false);
      if (!waitingDraw.ok) expect(waitingDraw.code).toBe('SEARCH_ACTIVE');
    } else {
      expect(after.lastMove?.hit).toEqual([false, false]);
      expect(after.turn).toBe(room.turn === 0 ? 1 : 0);
      expect(after.lastMove?.nextTurn).toBe(after.turn);

      const tooFast = await request<SimpleResponse>(active, 'game:draw', {});
      expect(tooFast.ok).toBe(false);
      if (!tooFast.ok) expect(tooFast.code).toBe('NOT_YOUR_TURN');
    }
  });

  it('оставляет карточку неотмеченной, если никто не успел её отметить', async () => {
    const pair = await startPlaying(connect);
    const watcher = watchRoom(pair.a, pair.room);

    try {
      const staged = await drawUntilSearchStarts(pair, watcher);
      const deadline = staged.room.searchEndsAt;
      if (deadline === null) throw new Error('Поиск не начался');
      expect(staged.hitSlots.length).toBeGreaterThan(0);
      expect(staged.room.turn).toBe(staged.activeSlot);
      expect(deadline).toBe((staged.room.lastMove?.at ?? 0) + TEST_SEARCH_WINDOW_MS);
      for (const player of staged.room.players) {
        expect(player.marked).toEqual([]);
      }

      const expectedDrawn = staged.room.drawn.length;
      const expired = await watcher.waitFor(
        (room) => room.drawn.length === expectedDrawn && room.searchEndsAt === null,
      );

      expect(expired.phase).toBe('playing');
      expect(expired.turn).toBe(staged.activeSlot === 0 ? 1 : 0);
      expect(expired.lastMove?.nextTurn).toBe(expired.turn);
      expect(expired.lastMove?.winningCells).toEqual([null, null]);
      for (const player of expired.players) {
        expect(player.marked).toEqual([]);
        expect(expired.lastMove?.hit[player.slot]).toBe(staged.hitSlots.includes(player.slot));
      }

      const lateMark = await request<SimpleResponse>(
        socketForSlot(pair, staged.hitSlots[0]),
        'game:mark',
        { itemId: staged.itemId },
      );
      expect(lateMark.ok).toBe(false);
      if (!lateMark.ok) expect(lateMark.code).toBe('SEARCH_ENDED');
    } finally {
      watcher.stop();
    }
  });

  it('отмечает карточку только по запросу игрока и завершает поиск, когда все отметили', async () => {
    const pair = await startPlaying(connect);
    const watcher = watchRoom(pair.a, pair.room);

    try {
      const staged = await drawUntilSearchStarts(pair, watcher);
      const { itemId, activeSlot, hitSlots } = staged;
      const deadline = staged.room.searchEndsAt;
      if (deadline === null) throw new Error('Поиск не начался');
      const expectedDrawn = staged.room.drawn.length;
      const active = socketForSlot(pair, activeSlot);
      const otherSlot = activeSlot === 0 ? 1 : 0;

      const missing = await request<SimpleResponse>(active, 'game:mark', {});
      expect(missing.ok).toBe(false);
      if (!missing.ok) expect(missing.code).toBe('BAD_REQUEST');

      const activePlayer = staged.room.players.find((player) => player.slot === activeSlot);
      if (!activePlayer) throw new Error('Активный игрок не найден');
      const wrongItem = activePlayer.board.find((id) => id !== itemId);
      if (!wrongItem) throw new Error('На поле нет другой карточки');

      const wrong = await request<SimpleResponse>(active, 'game:mark', { itemId: wrongItem });
      expect(wrong.ok).toBe(false);
      if (!wrong.ok) expect(wrong.code).toBe('WRONG_CARD');

      if (hitSlots.length === 1) {
        const nonHitSlot = hitSlots[0] === 0 ? 1 : 0;
        const wrongOwner = await request<SimpleResponse>(
          socketForSlot(pair, nonHitSlot),
          'game:mark',
          { itemId },
        );
        expect(wrongOwner.ok).toBe(false);
        if (!wrongOwner.ok) expect(wrongOwner.code).toBe('WRONG_CARD');
      }

      const stillSearching = await request<SimpleResponse>(
        socketForSlot(pair, otherSlot),
        'game:draw',
        {},
      );
      expect(stillSearching.ok).toBe(false);
      if (!stillSearching.ok) expect(stillSearching.code).toBe('SEARCH_ACTIVE');

      for (let index = 0; index < hitSlots.length; index += 1) {
        const slot = hitSlots[index];
        const mark = await request<SimpleResponse>(socketForSlot(pair, slot), 'game:mark', {
          itemId,
        });
        expect(mark.ok).toBe(true);

        if (index < hitSlots.length - 1) {
          const midway = await watcher.waitFor(
            (room) =>
              room.drawn.length === expectedDrawn &&
              room.searchEndsAt !== null &&
              room.players.some(
                (player) => player.slot === slot && player.marked.includes(itemId),
              ),
          );
          expect(midway.turn).toBe(activeSlot);
          expect(midway.lastMove?.nextTurn).toBeNull();
        }
      }

      const settled = await watcher.waitFor(
        (room) => room.drawn.length === expectedDrawn && room.searchEndsAt === null,
      );
      expect(Date.now()).toBeLessThan(deadline);
      expect(settled.phase).toBe('playing');
      expect(settled.turn).toBe(otherSlot);
      expect(settled.lastMove?.nextTurn).toBe(settled.turn);
      expect(settled.lastMove?.winningCells).toEqual([null, null]);
      for (const player of settled.players) {
        expect(player.marked.includes(itemId)).toBe(hitSlots.includes(player.slot));
      }

      const afterSettle = await request<SimpleResponse>(
        socketForSlot(pair, hitSlots[0]),
        'game:mark',
        { itemId },
      );
      expect(afterSettle.ok).toBe(false);
      if (!afterSettle.ok) expect(afterSettle.code).toBe('SEARCH_ENDED');
    } finally {
      watcher.stop();
    }
  });

  it('прерывает поиск, если игрок выходит во время него', async () => {
    const pair = await startPlaying(connect);
    const watcher = watchRoom(pair.a, pair.room);

    try {
      const staged = await drawUntilSearchStarts(pair, watcher);
      const leaverSlot = staged.activeSlot;
      const stayingSlot = leaverSlot === 0 ? 1 : 0;
      const leaver = socketForSlot(pair, leaverSlot);
      const staying = socketForSlot(pair, stayingSlot);

      const finishedWait = nextRoom(staying, (room) => room.phase === 'finished');
      const leave = await request<SimpleResponse>(leaver, 'room:leave', {});
      expect(leave.ok).toBe(true);
      const after = await finishedWait;

      expect(after.phase).toBe('finished');
      expect(after.finishReason).toBe('forfeit');
      expect(after.winner).toBe(stayingSlot);
      expect(after.searchEndsAt).toBeNull();
      expect(after.lastMove).toBeNull();
      expect(after.players).toHaveLength(1);

      await new Promise((resolve) => setTimeout(resolve, TEST_SEARCH_WINDOW_MS + 150));
      const lateMark = await request<SimpleResponse>(staying, 'game:mark', {
        itemId: staged.itemId,
      });
      expect(lateMark.ok).toBe(false);
      if (!lateMark.ok) expect(lateMark.code).toBe('WRONG_PHASE');
    } finally {
      watcher.stop();
    }
  });

  it('не пускает третьего игрока в начавшуюся игру', async () => {
    const pair = await startPlaying(connect);
    const stranger = await connect();

    const peek = await request<PeekResponse>(stranger, 'room:peek', { code: pair.code });
    expect(peek).toMatchObject({
      ok: true,
      exists: true,
      phase: 'playing',
      playersCount: 2,
      canJoin: false,
    });

    const joinAttempt = await request<CreateRoomResponse>(stranger, 'room:join', {
      code: pair.code,
      name: 'Опоздавший',
    });
    expect(joinAttempt.ok).toBe(false);
    if (!joinAttempt.ok) expect(joinAttempt.code).toBe('ROOM_UNAVAILABLE');
  });

  it('доводит раунд до честной победы или ничьей и закрывает ходы после финала', async () => {
    const pair = await startPlaying(connect, 'Аня', 'Боря');
    const finished = await playUntilFinished(pair);

    expect(finished.phase).toBe('finished');
    expect(finished.finishReason).toBe('line');
    expect(finished.searchEndsAt).toBeNull();
    expect(finished.winner).not.toBeNull();
    expect(finished.drawn.length).toBeGreaterThanOrEqual(5);
    expect(finished.drawn.length).toBeLessThanOrEqual(36);
    expect(finished.drawn.length).toBe(36 - finished.deckCount);
    expect(new Set(finished.drawn).size).toBe(finished.drawn.length);

    const last = finished.lastMove;
    if (!last) throw new Error('В завершённом раунде нет последнего хода');
    expect(last.nextTurn).toBeNull();
    expect(last.winningCells).toEqual(finished.winningLines);
    expect(finished.winningLines.some((line) => line !== null)).toBe(true);

    const outcome = finished.winner;
    if (outcome === null) throw new Error('Раунд завершён без победителя');
    if (outcome === 'draw') {
      expect(finished.winningLines[0]).not.toBeNull();
      expect(finished.winningLines[1]).not.toBeNull();
    } else {
      const winnerSlot = outcome;
      const line = finished.winningLines[winnerSlot];
      if (!line) throw new Error('У победителя нет победной линии');
      expect(allWinningLines()).toContainEqual(line);

      const winner = finished.players.find((player) => player.slot === winnerSlot);
      if (!winner) throw new Error('Победитель не найден в комнате');
      for (const index of line) {
        expect(winner.marked).toContain(winner.board[index]);
      }

      const loser = finished.players.find((player) => player.slot !== winnerSlot);
      if (loser) expect(finished.winningLines[loser.slot]).toBeNull();
    }

    for (const player of finished.players) {
      expect(player.marked).toHaveLength(player.board.filter((id) => finished.drawn.includes(id)).length);
    }

    const drawAfterFinish = await request<SimpleResponse>(pair.a, 'game:draw', {});
    expect(drawAfterFinish.ok).toBe(false);
    if (!drawAfterFinish.ok) expect(drawAfterFinish.code).toBe('WRONG_PHASE');

    const markAfterFinish = await request<SimpleResponse>(pair.a, 'game:mark', {
      itemId: finished.drawn[0],
    });
    expect(markAfterFinish.ok).toBe(false);
    if (!markAfterFinish.ok) expect(markAfterFinish.code).toBe('WRONG_PHASE');
  });

  it('начинает реванш только по согласию обоих и чередует первого игрока', async () => {
    const pair = await startPlaying(connect);
    const finished = await playUntilFinished(pair);
    expect(finished.phase).toBe('finished');

    const firstAgree = nextRoom(pair.a, (room) =>
      room.players.some((player) => player.id === pair.aId && player.rematch),
    );
    const rematchA = await request<SimpleResponse>(pair.a, 'game:rematch', {});
    expect(rematchA.ok).toBe(true);
    const waitingRoom = await firstAgree;
    expect(waitingRoom.phase).toBe('finished');
    expect(waitingRoom.players.find((player) => player.id === pair.aId)?.rematch).toBe(true);
    expect(waitingRoom.players.find((player) => player.id === pair.bId)?.rematch).toBe(false);

    const resetWait = nextRoom(pair.a, (room) => room.phase === 'lobby');
    const rematchB = await request<SimpleResponse>(pair.b, 'game:rematch', {});
    expect(rematchB.ok).toBe(true);
    const lobby = await resetWait;

    expect(lobby.phase).toBe('lobby');
    expect(lobby.round).toBe(1);
    expect(lobby.deckCount).toBe(0);
    expect(lobby.drawn).toEqual([]);
    expect(lobby.lastMove).toBeNull();
    expect(lobby.searchEndsAt).toBeNull();
    expect(lobby.winner).toBeNull();
    expect(lobby.finishReason).toBeNull();
    expect(lobby.winningLines).toEqual([null, null]);
    expect(lobby.startedAt).toBeNull();
    for (const player of lobby.players) {
      expect(player.ready).toBe(false);
      expect(player.rematch).toBe(false);
      expect(player.marked).toEqual([]);
      expect(player.board).toHaveLength(25);
    }

    const roundTwoWait = nextRoom(pair.a, (room) => room.phase === 'playing' && room.round === 2);
    const readyA = await request<SimpleResponse>(pair.a, 'room:ready', { ready: true });
    expect(readyA.ok).toBe(true);
    const readyB = await request<SimpleResponse>(pair.b, 'room:ready', { ready: true });
    expect(readyB.ok).toBe(true);
    const roundTwo = await roundTwoWait;

    expect(roundTwo.phase).toBe('playing');
    expect(roundTwo.round).toBe(2);
    expect(roundTwo.deckCount).toBe(36);
    expect(roundTwo.drawn).toEqual([]);
    expect(roundTwo.lastMove).toBeNull();
    expect(roundTwo.searchEndsAt).toBeNull();
    expect(roundTwo.winner).toBeNull();
    expect(roundTwo.startedAt).not.toBeNull();
    expect(roundTwo.turn).not.toBe(pair.room.turn);
    for (const player of roundTwo.players) {
      expect(player.marked).toEqual([]);
      expect(player.ready).toBe(false);
      expect(player.rematch).toBe(false);
    }
  });

  it('присуждает победу оставшемуся игроку, если соперник вышел во время раунда', async () => {
    const pair: PlayerPair = await startPlaying(connect);
    const activeSlot = pair.room.turn;
    const leaving = activeSlot === pair.aSlot ? pair.a : pair.b;
    const staying = activeSlot === pair.aSlot ? pair.b : pair.a;
    const stayingId = activeSlot === pair.aSlot ? pair.bId : pair.aId;
    const stayingSlot = activeSlot === pair.aSlot ? pair.bSlot : pair.aSlot;

    const finishWait = nextRoom(staying, (room) => room.phase === 'finished');
    const leave = await request<SimpleResponse>(leaving, 'room:leave', {});
    expect(leave.ok).toBe(true);
    const after = await finishWait;

    expect(after.phase).toBe('finished');
    expect(after.finishReason).toBe('forfeit');
    expect(after.winner).toBe(stayingSlot);
    expect(after.players).toHaveLength(1);
    expect(after.players[0].id).toBe(stayingId);
    expect(after.players[0].ready).toBe(false);
    expect(after.players[0].rematch).toBe(false);
    expect(after.lastMove).toBeNull();
    expect(after.searchEndsAt).toBeNull();
    expect(after.winningLines).toEqual([null, null]);

    const rematch = await request<SimpleResponse>(staying, 'game:rematch', {});
    expect(rematch.ok).toBe(false);
    if (!rematch.ok) expect(rematch.code).toBe('NO_OPPONENT');

    const peek = await request<PeekResponse>(staying, 'room:peek', { code: pair.code });
    expect(peek).toMatchObject({
      ok: true,
      exists: true,
      phase: 'finished',
      playersCount: 1,
      canJoin: false,
    });

    const outsider = await connect();
    const joinAttempt = await request<CreateRoomResponse>(outsider, 'room:join', {
      code: pair.code,
      name: 'Новый',
    });
    expect(joinAttempt.ok).toBe(false);
    if (!joinAttempt.ok) expect(joinAttempt.code).toBe('ROOM_UNAVAILABLE');
  });

  it('позволяет выйти из комнаты в лобби по коду и токену', async () => {
    const created = await createRoom(connect, 'Хозяин');
    const joinWait = nextRoom(created.socket, (room) => room.players.length === 2);
    const joined = await joinRoom(connect, created.code, 'Гость');
    await joinWait;

    const removedWait = nextRoom(created.socket, (room) => room.players.length === 1);
    const leave = await request<SimpleResponse>(joined.socket, 'room:leave', {
      code: created.code,
      token: joined.token,
    });
    expect(leave.ok).toBe(true);
    const after = await removedWait;
    expect(after.players).toHaveLength(1);
    expect(after.players[0].id).toBe(created.playerId);
  });
});
