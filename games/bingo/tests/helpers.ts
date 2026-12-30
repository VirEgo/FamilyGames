import { io as createClient, type Socket } from 'socket.io-client';
import type { CreateRoomResponse, PlayerSlot, PublicRoom, SimpleResponse } from '../shared/types';

export interface TestServer {
  url: string;
  close: () => Promise<void>;
}

export interface CreatedRoom {
  socket: Socket;
  playerId: string;
  token: string;
  code: string;
  slot: PlayerSlot;
  res: Extract<CreateRoomResponse, { ok: true }>;
}

export interface PlayerPair {
  a: Socket;
  b: Socket;
  aId: string;
  bId: string;
  aSlot: PlayerSlot;
  bSlot: PlayerSlot;
  code: string;
  room: PublicRoom;
}

export interface OpenClient {
  socket: Socket;
  playerId: string;
  token: string;
  code: string;
}

export function rememberServer(
  server: TestServer,
  clients: Socket[],
): {
  connect: () => Promise<Socket>;
} {
  const connect = async (): Promise<Socket> => {
    const socket = createClient(server.url, {
      transports: ['websocket'],
      reconnection: false,
      forceNew: true,
    });
    clients.push(socket);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Таймаут подключения к серверу')), 4000);
      socket.once('connect', () => {
        clearTimeout(timer);
        resolve();
      });
      socket.once('connect_error', (error) => {
        clearTimeout(timer);
        reject(error);
      });
    });
    return socket;
  };
  return { connect };
}

export function request<T>(socket: Socket, event: string, payload: unknown): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Таймаут ответа на ${event}`)), 4000);
    socket.emit(event, payload, (response: T) => {
      clearTimeout(timer);
      resolve(response);
    });
  });
}

export function nextRoom(
  socket: Socket,
  predicate: (room: PublicRoom) => boolean = () => true,
): Promise<PublicRoom> {
  return new Promise<PublicRoom>((resolve, reject) => {
    let timer: ReturnType<typeof setTimeout>;
    const handler = (room: PublicRoom) => {
      if (!predicate(room)) return;
      clearTimeout(timer);
      socket.off('room:update', handler);
      resolve(room);
    };
    socket.on('room:update', handler);
    timer = setTimeout(() => {
      socket.off('room:update', handler);
      reject(new Error('Таймаут ожидания room:update'));
    }, 4000);
  });
}

export interface RoomWatcher {
  waitFor: (predicate: (room: PublicRoom) => boolean) => Promise<PublicRoom>;
  stop: () => void;
}

export function watchRoom(socket: Socket, initial: PublicRoom | null = null): RoomWatcher {
  let latest: PublicRoom | null = initial;
  const waiters: Array<{
    predicate: (room: PublicRoom) => boolean;
    resolve: (room: PublicRoom) => void;
    timer: ReturnType<typeof setTimeout>;
  }> = [];

  const handler = (room: PublicRoom) => {
    latest = room;
    for (let index = waiters.length - 1; index >= 0; index -= 1) {
      const waiter = waiters[index];
      if (!waiter.predicate(room)) continue;
      waiters.splice(index, 1);
      clearTimeout(waiter.timer);
      waiter.resolve(room);
    }
  };

  socket.on('room:update', handler);

  const stop = () => {
    socket.off('room:update', handler);
    for (const waiter of waiters.splice(0)) clearTimeout(waiter.timer);
  };

  const waitFor = (predicate: (room: PublicRoom) => boolean): Promise<PublicRoom> => {
    if (latest && predicate(latest)) return Promise.resolve(latest);
    return new Promise<PublicRoom>((resolve, reject) => {
      const waiter = {
        predicate,
        resolve,
        timer: setTimeout(() => {
          const index = waiters.indexOf(waiter);
          if (index !== -1) waiters.splice(index, 1);
          reject(new Error('Таймаут ожидания room:update'));
        }, 4000),
      };
      waiters.push(waiter);
    });
  };

  return { waitFor, stop };
}

export async function createRoom(
  connect: () => Promise<Socket>,
  name: string,
): Promise<CreatedRoom> {
  const socket = await connect();
  const res = await request<CreateRoomResponse>(socket, 'room:create', { name });
  if (!res.ok) throw new Error(`Комната не создалась: ${res.error}`);
  const created = res.room.players[0];
  return {
    socket,
    playerId: res.playerId,
    token: res.token,
    code: res.room.code,
    slot: created.slot,
    res,
  };
}

export async function joinRoom(
  connect: () => Promise<Socket>,
  code: string,
  name: string,
): Promise<OpenClient & { res: Extract<CreateRoomResponse, { ok: true }> }> {
  const socket = await connect();
  const res = await request<CreateRoomResponse>(socket, 'room:join', { code, name });
  if (!res.ok) throw new Error(`Вход не удался: ${res.error}`);
  return { socket, playerId: res.playerId, token: res.token, code: res.room.code, res };
}

export function slotOf(room: PublicRoom, playerId: string): PlayerSlot {
  const player = room.players.find((candidate) => candidate.id === playerId);
  if (!player) throw new Error('Игрок не найден в комнате');
  return player.slot;
}

export function socketForSlot(pair: PlayerPair, slot: PlayerSlot): Socket {
  return slot === pair.aSlot ? pair.a : pair.b;
}

export async function startPlaying(
  connect: () => Promise<Socket>,
  nameA = 'Аня',
  nameB = 'Боря',
): Promise<PlayerPair> {
  const created = await createRoom(connect, nameA);
  const joinWait = nextRoom(created.socket, (room) => room.players.length === 2);
  const joined = await joinRoom(connect, created.code, nameB);
  const lobbyRoom = await joinWait;

  const aSlot = slotOf(lobbyRoom, created.playerId);
  const bSlot = slotOf(lobbyRoom, joined.playerId);
  expectSlots(aSlot, bSlot);

  const readyA = nextRoom(created.socket, (room) =>
    room.players.some((player) => player.id === created.playerId && player.ready),
  );
  const readyARes = await request<SimpleResponse>(created.socket, 'room:ready', { ready: true });
  if (!readyARes.ok) throw new Error(`Готовность A: ${readyARes.error}`);
  await readyA;

  const playing = nextRoom(created.socket, (room) => room.phase === 'playing');
  const readyBRes = await request<SimpleResponse>(joined.socket, 'room:ready', { ready: true });
  if (!readyBRes.ok) throw new Error(`Готовность B: ${readyBRes.error}`);
  const room = await playing;

  return {
    a: created.socket,
    b: joined.socket,
    aId: created.playerId,
    bId: joined.playerId,
    aSlot,
    bSlot,
    code: created.code,
    room,
  };
}

function expectSlots(aSlot: PlayerSlot, bSlot: PlayerSlot): void {
  if (aSlot === bSlot) throw new Error('Игроки не должны занимать один слот');
}

function sameLine(a: number[] | null, b: number[] | null): boolean {
  if (a === null || b === null) return a === b;
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

export interface StagedSearch {
  room: PublicRoom;
  itemId: string;
  activeSlot: PlayerSlot;
  hitSlots: PlayerSlot[];
}

export async function drawUntilSearchStarts(
  pair: PlayerPair,
  watcher: RoomWatcher,
): Promise<StagedSearch> {
  let latest: PublicRoom | null = null;

  for (let attempt = 0; attempt < 30; attempt += 1) {
    const current = latest ?? pair.room;
    const activeSlot = current.turn;
    const expectedDrawn = current.drawn.length + 1;
    const res = await request<SimpleResponse>(socketForSlot(pair, activeSlot), 'game:draw', {});
    if (!res.ok) throw new Error(`Ход не удался: ${res.error}`);

    const room = await watcher.waitFor(
      (candidate) =>
        candidate.drawn.length === expectedDrawn &&
        (candidate.searchEndsAt !== null ||
          candidate.lastMove?.nextTurn !== null ||
          candidate.phase === 'finished'),
    );

    const move = room.lastMove;
    if (!move) throw new Error('После хода нет lastMove');

    if (room.searchEndsAt !== null) {
      const hitSlots: PlayerSlot[] = [];
      if (move.hit[0]) hitSlots.push(0);
      if (move.hit[1]) hitSlots.push(1);
      return { room, itemId: move.itemId, activeSlot, hitSlots };
    }

    latest = room;
  }

  throw new Error('Не удалось начать поиск карточки');
}

export async function playUntilFinished(pair: PlayerPair): Promise<PublicRoom> {
  const watcher = watchRoom(pair.a, pair.room);
  let room = pair.room;
  let draws = 0;

  try {
    while (room.phase === 'playing' && draws < 40) {
      const activeSlot = room.turn;
      const active = socketForSlot(pair, activeSlot);
      const expectedDrawn = room.drawn.length + 1;
      const res = await request<SimpleResponse>(active, 'game:draw', {});
      if (!res.ok) throw new Error(`Ход не удался: ${res.error}`);
      draws += 1;

      const drawnRoom = await watcher.waitFor(
        (candidate) =>
          candidate.drawn.length === expectedDrawn &&
          (candidate.searchEndsAt !== null ||
            candidate.lastMove?.nextTurn !== null ||
            candidate.phase === 'finished'),
      );

      if (drawnRoom.deckCount !== 36 - draws || drawnRoom.drawn.length !== expectedDrawn) {
        throw new Error('Нарушен учёт колоды после хода');
      }

      const move = drawnRoom.lastMove;
      if (!move) throw new Error('После хода нет lastMove');
      if (move.by !== activeSlot) throw new Error('Ход сделал не тот игрок');
      if (move.itemId !== drawnRoom.drawn[drawnRoom.drawn.length - 1]) {
        throw new Error('lastMove не совпадает с последней карточкой колоды');
      }

      for (const player of drawnRoom.players) {
        const hitExpected = player.board.includes(move.itemId);
        if (move.hit[player.slot] !== hitExpected) {
          throw new Error('Флаг попадания не совпадает с полем игрока');
        }
      }

      let settled: PublicRoom;
      if (drawnRoom.searchEndsAt !== null) {
        if (drawnRoom.phase !== 'playing') throw new Error('Поиск идёт в завершённом раунде');
        if (drawnRoom.turn !== activeSlot) throw new Error('Ход сменился до конца поиска');
        if (move.nextTurn !== null) throw new Error('nextTurn назначен до конца поиска');
        if (move.winningCells[0] !== null || move.winningCells[1] !== null) {
          throw new Error('Победная линия появилась до конца поиска');
        }
        for (const player of drawnRoom.players) {
          if (player.marked.includes(move.itemId)) {
            throw new Error('Карточка отмечена автоматически');
          }
        }

        await Promise.all(
          drawnRoom.players
            .filter((player) => move.hit[player.slot])
            .map(async (player) => {
              const markRes = await request<SimpleResponse>(socketForSlot(pair, player.slot), 'game:mark', {
                itemId: move.itemId,
              });
              if (!markRes.ok) throw new Error(`Отметка не удалась: ${markRes.error}`);
            }),
        );

        settled = await watcher.waitFor(
          (candidate) => candidate.drawn.length === expectedDrawn && candidate.searchEndsAt === null,
        );
      } else {
        settled = drawnRoom;
      }

      const settledMove = settled.lastMove;
      if (!settledMove) throw new Error('После поиска нет lastMove');

      for (const player of settled.players) {
        const expectedMarked = player.board.filter((itemId) => settled.drawn.includes(itemId));
        if (player.marked.length !== expectedMarked.length) {
          throw new Error('Количество отмеченных карточек не совпадает с вытянутыми');
        }
        for (const itemId of expectedMarked) {
          if (!player.marked.includes(itemId)) {
            throw new Error('На поле не отмечена вытянутая карточка');
          }
        }
      }

      if (settled.phase === 'playing') {
        if (settled.turn === activeSlot) throw new Error('Ход не перешёл сопернику');
        if (settledMove.nextTurn !== settled.turn) throw new Error('nextTurn не совпадает с turn');
        if (settledMove.winningCells[0] !== null || settledMove.winningCells[1] !== null) {
          throw new Error('Победная линия появилась до окончания раунда');
        }
      } else {
        if (settledMove.nextTurn !== null) throw new Error('После победы не должно быть следующего хода');
        if (
          !sameLine(settledMove.winningCells[0], settled.winningLines[0]) ||
          !sameLine(settledMove.winningCells[1], settled.winningLines[1])
        ) {
          throw new Error('Победные клетки не совпадают с линиями раунда');
        }
      }

      room = settled;
    }
  } finally {
    watcher.stop();
  }

  return room;
}
