import { createRoomAdmission, type AdmissionLimits } from './admission';
import { acceptsOrigin, allowedOrigins } from './origins';
import { randomInt, randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { createServer, type Server as HttpServer } from 'node:http';
import path from 'node:path';
import express, { type Express } from 'express';
import { Server, type Socket } from 'socket.io';
import { createBoard, createDeck, findWinningLine } from '../shared/game';
import type {
  ClientToServerEvents,
  InterServerEvents,
  ServerToClientEvents,
  SocketData,
} from '../shared/protocol';
import { isGameTheme, SEARCH_WINDOW_MS } from '../shared/types';
import type {
  ApiError,
  CreateRoomResponse,
  ErrorCode,
  FinishReason,
  GameTheme,
  LastMove,
  PeekResponse,
  PlayerSlot,
  PublicPlayer,
  PublicRoom,
  ResumeRoomResponse,
  SimpleResponse,
  SlotPair,
  Winner,
} from '../shared/types';

interface InternalPlayer {
  id: string;
  token: string;
  name: string;
  slot: PlayerSlot;
  connected: boolean;
  ready: boolean;
  rematch: boolean;
  board: string[];
  marked: string[];
  socketId: string | null;
}

interface InternalRoom {
  code: string;
  readonly theme: GameTheme;
  createdAt: number;
  expiryTimer: ReturnType<typeof setTimeout> | null;
  phase: 'lobby' | 'playing' | 'finished';
  round: number;
  players: InternalPlayer[];
  turn: PlayerSlot;
  nextStarter: PlayerSlot;
  deck: string[];
  drawn: string[];
  lastMove: LastMove | null;
  searchEndsAt: number | null;
  searchTimer: ReturnType<typeof setTimeout> | null;
  winner: Winner | null;
  finishReason: FinishReason | null;
  winningLines: SlotPair<number[] | null>;
  startedAt: number | null;
}

type GameSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  InterServerEvents,
  SocketData
>;

export interface GameServer {
  app: Express;
  httpServer: HttpServer;
  io: Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
  close: () => Promise<void>;
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 5;
const MAX_NAME_LENGTH = 18;
const CHANNEL_PREFIX = 'room:';
const DISCONNECTED_ROOM_TTL_MS = 30 * 60 * 1000;
const MAX_ROOM_AGE_MS = 6 * 60 * 60 * 1000;

const ERRORS: Record<ErrorCode, string> = {
  RATE_LIMITED: 'Слишком много запросов. Подождите немного и попробуйте снова.',
  ROOM_CAPACITY: 'Все игровые комнаты сейчас заняты. Попробуйте создать комнату позже.',
  ROOM_NOT_FOUND: 'Комната не найдена. Проверьте код или попросите новую ссылку.',
  ROOM_FULL: 'В комнате уже играют двое.',
  ROOM_UNAVAILABLE: 'Эта игра уже началась или завершилась. Создайте новую комнату.',
  CLIENT_OUTDATED: 'Обновите страницу для новогоднего набора.',
  INVALID_TOKEN: 'Не удалось восстановить вход в комнату.',
  NEED_PLAYER: 'Нужен второй игрок — отправьте другу ссылку.',
  NOT_IN_ROOM: 'Вы не в комнате. Обновите страницу.',
  NOT_YOUR_TURN: 'Сейчас ход соперника.',
  WRONG_PHASE: 'Сейчас это действие недоступно.',
  NO_OPPONENT: 'Соперник не в сети или уже вышел из комнаты.',
  DECK_EMPTY: 'Карточки закончились.',
  SEARCH_ACTIVE: 'Сначала дождитесь, пока оба игрока ищут карточку.',
  SEARCH_ENDED: 'Время на поиск уже вышло.',
  WRONG_CARD: 'Этой карточки сейчас нет среди выпавших.',
  BAD_REQUEST: 'Некорректный запрос.',
};

function fail(code: ErrorCode): ApiError {
  return { ok: false, code, error: ERRORS[code] };
}

function responder<T>(callback: unknown): (response: T) => void {
  return (response) => {
    if (typeof callback === 'function') {
      (callback as (value: T) => void)(response);
    }
  };
}

function channel(code: string): string {
  return `${CHANNEL_PREFIX}${code}`;
}

function normalizeCode(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, CODE_LENGTH);
}

function sanitizeName(value: unknown): string {
  if (typeof value !== 'string') return 'Гость';
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const shortened = Array.from(cleaned).slice(0, MAX_NAME_LENGTH).join('').trim();
  return shortened || 'Гость';
}

function randomSlot(): PlayerSlot {
  return randomInt(2) === 0 ? 0 : 1;
}

function otherSlot(slot: PlayerSlot): PlayerSlot {
  return slot === 0 ? 1 : 0;
}

function emptyLinePair(): SlotPair<number[] | null> {
  return [null, null];
}

function cloneLinePair(pair: SlotPair<number[] | null>): SlotPair<number[] | null> {
  return [pair[0] ? [...pair[0]] : null, pair[1] ? [...pair[1]] : null];
}

function cloneLastMove(move: LastMove | null): LastMove | null {
  if (!move) return null;
  return {
    ...move,
    hit: [move.hit[0], move.hit[1]],
    winningCells: cloneLinePair(move.winningCells),
  };
}

function toPublicPlayer(player: InternalPlayer): PublicPlayer {
  return {
    id: player.id,
    name: player.name,
    slot: player.slot,
    connected: player.connected,
    ready: player.ready,
    rematch: player.rematch,
    board: [...player.board],
    marked: [...player.marked],
  };
}

function toPublicRoom(room: InternalRoom): PublicRoom {
  return {
    code: room.code,
    serverNow: Date.now(),
    theme: room.theme,
    phase: room.phase,
    round: room.round,
    players: [...room.players].sort((a, b) => a.slot - b.slot).map(toPublicPlayer),
    turn: room.turn,
    deckCount: room.deck.length,
    drawn: [...room.drawn],
    lastMove: cloneLastMove(room.lastMove),
    searchEndsAt: room.searchEndsAt,
    winner: room.winner,
    finishReason: room.finishReason,
    winningLines: cloneLinePair(room.winningLines),
    startedAt: room.startedAt,
  };
}

function createPlayer(name: string, slot: PlayerSlot, socketId: string | null, theme: GameTheme): InternalPlayer {
  return {
    id: randomUUID(),
    token: randomUUID(),
    name,
    slot,
    connected: true,
    ready: false,
    rematch: false,
    board: createBoard(Math.random, theme),
    marked: [],
    socketId,
  };
}

function clearSearchTimer(room: InternalRoom): void {
  if (room.searchTimer !== null) {
    clearTimeout(room.searchTimer);
    room.searchTimer = null;
  }
}

function startRound(room: InternalRoom): void {
  clearSearchTimer(room);
  room.phase = 'playing';
  room.round += 1;
  room.deck = createDeck(Math.random, room.theme);
  room.drawn = [];
  room.lastMove = null;
  room.searchEndsAt = null;
  room.winner = null;
  room.finishReason = null;
  room.winningLines = emptyLinePair();
  room.turn = room.nextStarter;
  room.nextStarter = otherSlot(room.nextStarter);
  room.startedAt = Date.now();
  for (const player of room.players) {
    player.ready = false;
    player.rematch = false;
    player.marked = [];
  }
}

function resetForLobby(room: InternalRoom): void {
  clearSearchTimer(room);
  room.phase = 'lobby';
  room.deck = [];
  room.drawn = [];
  room.lastMove = null;
  room.searchEndsAt = null;
  room.winner = null;
  room.finishReason = null;
  room.winningLines = emptyLinePair();
  room.startedAt = null;
  room.turn = room.nextStarter;
  for (const player of room.players) {
    player.board = createBoard(Math.random, room.theme);
    player.marked = [];
    player.ready = false;
    player.rematch = false;
  }
}

function drawCard(room: InternalRoom, active: InternalPlayer, searchWindowMs: number): void {
  const itemId = room.deck.pop();
  if (!itemId) return;

  room.drawn.push(itemId);

  const hit: SlotPair<boolean> = [false, false];
  for (const player of room.players) {
    hit[player.slot] = player.board.includes(itemId);
  }

  const now = Date.now();
  room.lastMove = {
    itemId,
    by: active.slot,
    at: now,
    hit,
    nextTurn: null,
    winningCells: emptyLinePair(),
  };
  room.searchEndsAt = now + searchWindowMs;
}

export interface GameServerOptions {
  searchWindowMs?: number;
  maxRoomAgeMs?: number;
  disconnectedRoomTtlMs?: number;
  clientDir?: string;
  requireClient?: boolean;
  allowedOrigins?: string;
  admissionLimits?: Partial<AdmissionLimits>;
}

export function createGameServer(options: GameServerOptions = {}): GameServer {
  const searchWindowMs = options.searchWindowMs ?? SEARCH_WINDOW_MS;
  const maxRoomAgeMs = options.maxRoomAgeMs ?? MAX_ROOM_AGE_MS;
  const disconnectedRoomTtlMs = options.disconnectedRoomTtlMs ?? DISCONNECTED_ROOM_TTL_MS;
  for (const ms of [searchWindowMs, maxRoomAgeMs, disconnectedRoomTtlMs]) {
    if (!Number.isSafeInteger(ms) || ms < 1 || ms > 2_147_483_647) {
      throw new RangeError('Таймер должен быть положительным целым числом миллисекунд.');
    }
  }
  const distDir = path.resolve(options.clientDir ?? 'dist');
  const indexHtml = path.join(distDir, 'index.html');
  if (options.requireClient && !existsSync(indexHtml)) {
    throw new Error('Не найдена сборка клиента dist/index.html. Сначала выполните npm run build.');
  }
  const origins = allowedOrigins(options.allowedOrigins);
  const rooms = new Map<string, InternalRoom>();
  const admissions = createRoomAdmission(options.admissionLimits);
  const app = express();
  app.disable('x-powered-by');
  const httpServer = createServer(app);
  const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    InterServerEvents,
    SocketData
  >(httpServer, {
    serveClient: false,
    cors: { origin: [...origins] },
    // CORS only applies to polling; check the initial WebSocket handshake as well.
    allowRequest: (request, next) => next(null, acceptsOrigin(request, origins)),
  });

  function broadcast(room: InternalRoom): void {
    io.to(channel(room.code)).emit('room:update', toPublicRoom(room));
  }

  function allHitsSettled(room: InternalRoom): boolean {
    const move = room.lastMove;
    if (!move) return true;
    return room.players.every(
      (player) => !move.hit[player.slot] || player.marked.includes(move.itemId),
    );
  }

  function finalizeSearch(room: InternalRoom): void {
    clearSearchTimer(room);
    const move = room.lastMove;
    room.searchEndsAt = null;
    if (room.phase !== 'playing' || !move) return;

    const lines: SlotPair<number[] | null> = [null, null];
    for (const player of room.players) {
      lines[player.slot] = findWinningLine(player.board, player.marked);
    }

    const [line0, line1] = lines;
    let winner: Winner | null = null;
    if (line0 && line1) winner = 'draw';
    else if (line0) winner = 0;
    else if (line1) winner = 1;

    const exhausted = winner === null && room.deck.length === 0;
    if (exhausted) winner = 'draw';

    const nextTurn = winner === null ? otherSlot(move.by) : null;
    if (nextTurn !== null) room.turn = nextTurn;

    room.lastMove = {
      ...move,
      nextTurn,
      winningCells: cloneLinePair(lines),
    };

    if (winner !== null) {
      room.phase = 'finished';
      room.winner = winner;
      room.finishReason = exhausted ? 'deck-empty' : 'line';
      room.winningLines = cloneLinePair(lines);
    }
  }

  function scheduleSearchEnd(room: InternalRoom): void {
    clearSearchTimer(room);
    const endsAt = room.searchEndsAt;
    if (endsAt === null) return;

    const delay = Math.max(0, endsAt - Date.now());
    room.searchTimer = setTimeout(() => {
      room.searchTimer = null;
      if (room.phase !== 'playing' || room.searchEndsAt !== endsAt) return;
      if (Date.now() < endsAt) {
        scheduleSearchEnd(room);
        return;
      }
      finalizeSearch(room);
      broadcast(room);
    }, delay);
  }

  function generateCode(): string {
    for (let attempt = 0; attempt < 200; attempt += 1) {
      let code = '';
      for (let i = 0; i < CODE_LENGTH; i += 1) {
        code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
      }
      if (!rooms.has(code)) return code;
    }
    throw new Error('Не удалось подобрать свободный код комнаты');
  }

  function getMembership(socket: GameSocket): { room: InternalRoom; player: InternalPlayer } | null {
    const { code, playerId } = socket.data;
    if (!code || !playerId) return null;
    const room = rooms.get(code);
    const player = room?.players.find((candidate) => candidate.id === playerId);
    if (!room || !player || player.socketId !== socket.id) return null;
    return { room, player };
  }

  function forgetRoom(room: InternalRoom): void {
    clearSearchTimer(room);
    if (room.expiryTimer !== null) clearTimeout(room.expiryTimer);
    room.expiryTimer = null;
    rooms.delete(room.code);
  }

  // Set a deadline per room instead of sweeping up to ten minutes late. A resume
  // cancels only the disconnected grace period, never the absolute lifetime.
  function scheduleExpiry(room: InternalRoom): void {
    if (room.expiryTimer !== null) clearTimeout(room.expiryTimer);
    const lifetimeLeft = Math.max(0, room.createdAt + maxRoomAgeMs - Date.now());
    const delay = room.players.some((player) => player.connected)
      ? lifetimeLeft
      : Math.min(lifetimeLeft, disconnectedRoomTtlMs);
    room.expiryTimer = setTimeout(() => {
      if (rooms.get(room.code) !== room) return;
      for (const player of room.players) {
        const member = player.socketId ? io.sockets.sockets.get(player.socketId) : undefined;
        if (!member) continue;
        member.emit('room:closed', { code: room.code, reason: 'expired' });
        member.leave(channel(room.code));
        member.data = {};
      }
      forgetRoom(room);
    }, delay);
    room.expiryTimer.unref();
  }

  function bindSocket(socket: GameSocket, room: InternalRoom, player: InternalPlayer): void {
    socket.data = { code: room.code, playerId: player.id };
    player.connected = true;
    player.socketId = socket.id;
    socket.join(channel(room.code));
    scheduleExpiry(room);
  }

  function removePlayer(room: InternalRoom, playerId: string): InternalRoom | null {
    const index = room.players.findIndex((player) => player.id === playerId);
    if (index === -1) return room;

    room.players.splice(index, 1);
    clearSearchTimer(room);
    room.searchEndsAt = null;
    if (room.players.length === 0) {
      forgetRoom(room);
      return null;
    }

    if (room.phase === 'playing') {
      const remaining = room.players[0];
      remaining.ready = false;
      remaining.rematch = false;
      room.phase = 'finished';
      room.winner = remaining.slot;
      room.finishReason = 'forfeit';
      room.winningLines = emptyLinePair();
      room.lastMove = null;
    } else {
      for (const player of room.players) {
        player.rematch = false;
        if (room.phase === 'lobby') player.ready = false;
      }
    }

    scheduleExpiry(room);
    return room;
  }

  function leaveCurrentRoom(socket: GameSocket): void {
    const membership = getMembership(socket);
    socket.data = {};
    if (!membership) return;
    socket.leave(channel(membership.room.code));
    const remaining = removePlayer(membership.room, membership.player.id);
    if (remaining) broadcast(remaining);
  }

  io.on('connection', (socket) => {
    const admission = admissions.forSocket();
    socket.on('room:create', (payload, callback) => {
      const reply = responder<CreateRoomResponse>(callback);
      const denied = admission.create(rooms.size);
      if (denied) return reply(fail(denied));
      const name = sanitizeName(payload?.name);
      // Clients predating themed decks create the original classic room.
      const theme = payload?.theme === undefined ? 'classic' : payload.theme;
      if (!isGameTheme(theme)) return reply(fail('BAD_REQUEST'));
      const code = generateCode();
      const starter = randomSlot();
      const player = createPlayer(name, 0, socket.id, theme);
      const room: InternalRoom = {
        code,
        theme,
        createdAt: Date.now(),
        expiryTimer: null,
        phase: 'lobby',
        round: 0,
        players: [player],
        turn: starter,
        nextStarter: starter,
        deck: [],
        drawn: [],
        lastMove: null,
        searchEndsAt: null,
        searchTimer: null,
        winner: null,
        finishReason: null,
        winningLines: emptyLinePair(),
        startedAt: null,
      };

      leaveCurrentRoom(socket);
      rooms.set(code, room);
      bindSocket(socket, room, player);
      reply({ ok: true, room: toPublicRoom(room), playerId: player.id, token: player.token });
    });

    socket.on('room:peek', (payload, callback) => {
      const reply = responder<PeekResponse>(callback);
      const denied = admission.peek();
      if (denied) return reply(fail(denied));
      const code = normalizeCode(payload?.code);
      const room = code ? rooms.get(code) : undefined;
      if (!room) {
        reply({ ok: true, exists: false });
        return;
      }
      reply({
        ok: true,
        exists: true,
        code: room.code,
        theme: room.theme,
        phase: room.phase,
        hostName: room.players[0]?.name ?? 'Гость',
        playersCount: room.players.length,
        canJoin: room.phase === 'lobby' && room.players.length < 2,
      });
    });

    socket.on('room:join', (payload, callback) => {
      const reply = responder<CreateRoomResponse>(callback);
      const code = normalizeCode(payload?.code);

      const room = code ? rooms.get(code) : undefined;
      if (!room) {
        reply(fail('ROOM_NOT_FOUND'));
        return;
      }
      if (room.theme === 'new-year' && payload?.supportsNewYear !== true) return reply(fail('CLIENT_OUTDATED'));
      const current = getMembership(socket);
      if (current?.room === room) {
        const { player } = current;
        reply({ ok: true, room: toPublicRoom(room), playerId: player.id, token: player.token });
        return;
      }
      if (room.phase !== 'lobby') {
        reply(fail('ROOM_UNAVAILABLE'));
        return;
      }
      if (room.players.length >= 2) {
        reply(fail('ROOM_FULL'));
        return;
      }

      const name = sanitizeName(payload?.name);
      const freeSlot: PlayerSlot = room.players.some((player) => player.slot === 0) ? 1 : 0;
      const player = createPlayer(name, freeSlot, socket.id, room.theme);
      leaveCurrentRoom(socket);
      room.players.push(player);
      bindSocket(socket, room, player);
      reply({ ok: true, room: toPublicRoom(room), playerId: player.id, token: player.token });
      broadcast(room);
    });

    socket.on('room:resume', (payload, callback) => {
      const reply = responder<ResumeRoomResponse>(callback);
      const code = normalizeCode(payload?.code);
      const token = typeof payload?.token === 'string' ? payload.token : '';
      const room = code ? rooms.get(code) : undefined;
      if (!room) {
        reply(fail('ROOM_NOT_FOUND'));
        return;
      }
      const player = room.players.find((candidate) => candidate.token === token);
      if (!player) {
        reply(fail('INVALID_TOKEN'));
        return;
      }
      if (room.theme === 'new-year' && payload?.supportsNewYear !== true) return reply(fail('CLIENT_OUTDATED'));

      const current = getMembership(socket);
      if (current && (current.room !== room || current.player !== player)) {
        leaveCurrentRoom(socket);
      }

      if (player.socketId && player.socketId !== socket.id) {
        const previous = io.sockets.sockets.get(player.socketId);
        if (previous) {
          previous.emit('room:closed', { code: room.code, reason: 'replaced' });
          previous.leave(channel(room.code));
          previous.data = {};
        }
      }

      bindSocket(socket, room, player);
      reply({ ok: true, room: toPublicRoom(room), playerId: player.id });
      broadcast(room);
    });

    socket.on('room:ready', (payload, callback) => {
      const reply = responder<SimpleResponse>(callback);
      const membership = getMembership(socket);
      if (!membership) {
        reply(fail('NOT_IN_ROOM'));
        return;
      }
      const { room, player } = membership;
      if (room.phase !== 'lobby') {
        reply(fail('WRONG_PHASE'));
        return;
      }
      if (typeof payload?.ready !== 'boolean') {
        reply(fail('BAD_REQUEST'));
        return;
      }
      if (payload.ready && room.players.length < 2) {
        reply(fail('NEED_PLAYER'));
        return;
      }

      player.ready = payload.ready;

      if (payload.ready && room.players.length === 2 && room.players.every((p) => p.connected && p.ready)) {
        startRound(room);
      }

      reply({ ok: true });
      broadcast(room);
    });

    socket.on('game:draw', (_payload, callback) => {
      const reply = responder<SimpleResponse>(callback);
      const membership = getMembership(socket);
      if (!membership) {
        reply(fail('NOT_IN_ROOM'));
        return;
      }
      const { room, player } = membership;
      if (room.phase !== 'playing') {
        reply(fail('WRONG_PHASE'));
        return;
      }
      if (room.searchEndsAt !== null) {
        reply(fail('SEARCH_ACTIVE'));
        return;
      }
      if (player.slot !== room.turn) {
        reply(fail('NOT_YOUR_TURN'));
        return;
      }
      if (!room.players.some((other) => other.slot !== player.slot && other.connected)) {
        reply(fail('NO_OPPONENT'));
        return;
      }
      if (room.deck.length === 0) {
        reply(fail('DECK_EMPTY'));
        return;
      }

      drawCard(room, player, searchWindowMs);
      reply({ ok: true });

      if (allHitsSettled(room)) {
        finalizeSearch(room);
        broadcast(room);
        return;
      }

      broadcast(room);
      scheduleSearchEnd(room);
    });

    socket.on('game:mark', (payload, callback) => {
      const reply = responder<SimpleResponse>(callback);
      const membership = getMembership(socket);
      if (!membership) {
        reply(fail('NOT_IN_ROOM'));
        return;
      }
      const { room, player } = membership;
      if (room.phase !== 'playing') {
        reply(fail('WRONG_PHASE'));
        return;
      }
      const itemId = payload?.itemId;
      if (typeof itemId !== 'string' || itemId.length === 0) {
        reply(fail('BAD_REQUEST'));
        return;
      }
      const endsAt = room.searchEndsAt;
      if (endsAt === null) {
        reply(fail('SEARCH_ENDED'));
        return;
      }
      if (Date.now() >= endsAt) {
        finalizeSearch(room);
        reply(fail('SEARCH_ENDED'));
        broadcast(room);
        return;
      }

      const move = room.lastMove;
      if (!move || move.itemId !== itemId || !move.hit[player.slot]) {
        reply(fail('WRONG_CARD'));
        return;
      }

      if (!player.marked.includes(itemId)) {
        player.marked.push(itemId);
      }
      reply({ ok: true });

      if (allHitsSettled(room)) finalizeSearch(room);
      broadcast(room);
    });

    socket.on('game:rematch', (_payload, callback) => {
      const reply = responder<SimpleResponse>(callback);
      const membership = getMembership(socket);
      if (!membership) {
        reply(fail('NOT_IN_ROOM'));
        return;
      }
      const { room, player } = membership;
      if (room.phase !== 'finished') {
        reply(fail('WRONG_PHASE'));
        return;
      }
      if (room.players.length < 2) {
        reply(fail('NO_OPPONENT'));
        return;
      }

      player.rematch = true;
      if (room.players.every((candidate) => candidate.connected && candidate.rematch)) {
        resetForLobby(room);
      }
      reply({ ok: true });
      broadcast(room);
    });

    socket.on('room:leave', (payload, callback) => {
      const reply = responder<SimpleResponse>(callback);
      const membership = getMembership(socket);
      const code = normalizeCode(payload?.code);
      const token = payload?.token;

      if (membership) {
        // A delayed leave from a previous route must not remove the current seat.
        const sameRoom = payload?.code === undefined || membership.room.code === code;
        const samePlayer = token === undefined || membership.player.token === token;
        if (sameRoom && samePlayer) {
          leaveCurrentRoom(socket);
        }
        reply({ ok: true });
        return;
      }

      // A reconnect may flush an explicit leave before it resumes its seat.
      // Never let an old tab evict the socket currently bound to that seat.
      const room = rooms.get(code);
      const player = room?.players.find((p) => !p.connected && p.token === token);
      const remaining = room && player ? removePlayer(room, player.id) : null;
      reply({ ok: true });
      if (remaining) broadcast(remaining);
    });

    socket.on('disconnect', () => {
      const membership = getMembership(socket);
      if (!membership) return;
      membership.player.connected = false;
      membership.player.socketId = null;
      membership.player.ready = false;
      membership.player.rematch = false;
      scheduleExpiry(membership.room);
      broadcast(membership.room);
    });
  });

  app.get('/api/health', (_request, response) => {
    response.json({ ok: true, rooms: rooms.size, uptime: Math.round(process.uptime()) });
  });

  if (existsSync(indexHtml)) {
    app.use(express.static(distDir, {
      index: false,
      maxAge: '1h',
      setHeaders(response, filename) {
        if (filename === indexHtml) response.setHeader('Cache-Control', 'no-cache');
      },
    }));
    app.get(/^(?!\/(?:api|socket\.io)(?:\/|$)).*/, (request, response, next) => {
      const isAsset = request.path === '/assets' || request.path.startsWith('/assets/') ||
        path.extname(request.path) !== '';
      if (isAsset || !request.accepts('html')) {
        next();
        return;
      }
      response.setHeader('Cache-Control', 'no-cache');
      response.sendFile(indexHtml);
    });
  }

  async function close(): Promise<void> {
    for (const room of rooms.values()) forgetRoom(room);
    await new Promise<void>((resolve) => {
      io.close(() => resolve());
    });
  }

  return { app, httpServer, io, close };
}
