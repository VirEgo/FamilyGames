import { randomBytes, randomInt } from 'node:crypto';
import type { Namespace, Socket } from 'socket.io';
import { applyAction, GameError, joinRoom, leaveRoom, newRoom, setOnline, viewFor } from '../shared/game';
import type { ClientToServerEvents, ServerToClientEvents, Seat } from '../shared/protocol';
import { CODE_ALPHABET, CODE_LENGTH, playerName, roomCode, WindowBudget } from './guards';

export interface SocketData { code?: string; seat?: Seat }
export type InterServerEvents = Record<never, never>;
type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;
type Timer = ReturnType<typeof setTimeout>;
interface SeatSession {
  token: string;
  socketId?: string;
  graceTimer?: Timer;
}
interface RoomRecord {
  code: string;
  state: ReturnType<typeof newRoom>;
  sessions: Partial<Record<Seat, SeatSession>>;
  lifetime: Timer;
  joined: boolean;
}
type ClosedReason = 'left' | 'replaced' | 'expired';

export interface WizardRoomOptions {
  maxRooms?: number;
  maxRoomAgeMs?: number;
  disconnectGraceMs?: number;
  createLimit?: number;
  lookupLimit?: number;
}

const messages = {
  ALREADY_IN_ROOM: 'Сначала выйдите из текущей комнаты.',
  BAD_REQUEST: 'Проверьте введённые данные.',
  BAD_NAME: 'Введите имя от 1 до 22 символов.',
  ROOM_NOT_FOUND: 'Комната не найдена. Проверьте код приглашения.',
  ROOM_FULL: 'В этой комнате уже есть два игрока.',
  INVALID_TOKEN: 'Вернуться на это место не удалось. Начните новую игру.',
  NOT_IN_ROOM: 'Вы не в комнате.',
  RATE_LIMITED: 'Слишком много попыток. Немного подождите.',
  ROOM_CAPACITY: 'Сейчас все комнаты заняты. Попробуйте чуть позже.',
  INTERNAL_ERROR: 'Не удалось обработать ход. Попробуйте ещё раз.',
} as const;
function fail(code: keyof typeof messages) { return { ok: false as const, code, message: messages[code] }; }
function validOption(n: number) {
  if (!Number.isSafeInteger(n) || n < 1 || n > 2_147_483_647) throw new RangeError('Некорректный лимит сервера.');
  return n;
}
const seats = ['p1', 'p2'] as const;

export type WizardNamespace = Namespace<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>;

/** Attach to a dedicated Socket.IO namespace on any HTTP server. No I/O is started here. */
export function registerWizardRooms(nsp: WizardNamespace, options: WizardRoomOptions = {}) {
  const capacity = validOption(options.maxRooms ?? 250);
  const age = validOption(options.maxRoomAgeMs ?? 6 * 60 * 60 * 1000);
  const grace = validOption(options.disconnectGraceMs ?? 10 * 60 * 1000);
  const createBudget = new WindowBudget(validOption(options.createLimit ?? 20));
  const lookupBudget = new WindowBudget(validOption(options.lookupLimit ?? 120));
  const resumeBudget = new WindowBudget(180);
  const rooms = new Map<string, RoomRecord>();
  const sweep = setInterval(() => { createBudget.sweep(); lookupBudget.sweep(); resumeBudget.sweep(); }, 60_000).unref();
  function active(socket: GameSocket) {
    const { code, seat } = socket.data;
    const room = code ? rooms.get(code) : undefined;
    const session = seat ? room?.sessions[seat] : undefined;
    return room && seat && session?.socketId === socket.id ? { room, seat, session } : undefined;
  }
  function publish(room: RoomRecord, only?: Seat) {
    for (const seat of seats) {
      if (only && seat !== only) continue;
      const id = room.sessions[seat]?.socketId;
      if (id) nsp.sockets.get(id)?.emit('room:update', viewFor(room.state, seat));
    }
  }
  function discard(room: RoomRecord, reason: ClosedReason) {
    if (rooms.get(room.code) !== room) return;
    rooms.delete(room.code);
    clearTimeout(room.lifetime);
    for (const seat of seats) {
      const session = room.sessions[seat];
      if (!session) continue;
      clearTimeout(session.graceTimer);
      const socket = session.socketId ? nsp.sockets.get(session.socketId) : undefined;
      if (socket) {
        socket.data = {};
        socket.emit('room:closed', { reason });
      }
    }
  }
  function depart(room: RoomRecord, seat: Seat, reason: 'left' | 'expired') {
    const session = room.sessions[seat];
    if (!session || rooms.get(room.code) !== room) return;
    clearTimeout(session.graceTimer);
    const socket = session.socketId ? nsp.sockets.get(session.socketId) : undefined;
    if (socket) socket.data = {};
    delete room.sessions[seat]; // revoke token permanently
    if (room.state.phase === 'lobby' || !seats.some(s => room.sessions[s])) {
      discard(room, reason);
    } else {
      room.state = leaveRoom(room.state, seat);
      publish(room);
    }
  }
  function bind(socket: GameSocket, room: RoomRecord, seat: Seat, session: SeatSession) {
    if (session.socketId && session.socketId !== socket.id) {
      const old = nsp.sockets.get(session.socketId);
      if (old) { old.data = {}; old.emit('room:closed', { reason: 'replaced' }); }
    }
    clearTimeout(session.graceTimer);
    session.graceTimer = undefined;
    session.socketId = socket.id;
    socket.data = { code: room.code, seat };
    room.sessions[seat] = session;
    room.state = setOnline(room.state, seat, true);
    return { ok: true as const, token: session.token, view: viewFor(room.state, seat) };
  }
  function makeCode() {
    // At most 250 out of ~1 billion possible codes are occupied.
    let code: string;
    do { code = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join(''); }
    while (rooms.has(code));
    return code;
  }
  function newSession(): SeatSession { return { token: randomBytes(32).toString('base64url') }; }

  function onConnection(socket: GameSocket) {
    const ip = socket.handshake.address; // intentionally no blind trust in X-Forwarded-For
    const actionBudget = new WindowBudget(90, 10_000, 1);
    socket.on('room:create', (p, reply) => {
      if (typeof reply !== 'function') return;
      const name = playerName(p?.name);
      if (!name) return reply(fail('BAD_NAME'));
      const current = active(socket);
      if (current) {
        // If a host lost the create ACK, retrying must return their existing room,
        // not create a duplicate or strand the client without its session token.
        if (current.seat === 'p1' && current.room.state.players.p1?.name === name) {
          return reply({ ok: true, token: current.session.token, view: viewFor(current.room.state, current.seat) });
        }
        return reply(fail('ALREADY_IN_ROOM'));
      }
      if (!createBudget.take(ip)) return reply(fail('RATE_LIMITED'));
      if (rooms.size >= capacity) return reply(fail('ROOM_CAPACITY'));
      const code = makeCode();
      const room: RoomRecord = {
        code, state: newRoom(code, name), sessions: {}, joined: false,
        lifetime: setTimeout(() => discard(room, 'expired'), age).unref(),
      };
      rooms.set(code, room);
      reply(bind(socket, room, 'p1', newSession()));
    });
    socket.on('room:peek', (p, reply) => {
      if (typeof reply !== 'function') return;
      if (!lookupBudget.take(ip)) return reply(fail('RATE_LIMITED'));
      const code = roomCode(p?.code);
      if (!code) return reply(fail('BAD_REQUEST'));
      const room = rooms.get(code);
      reply({ ok: true, available: !!room && !room.joined && room.state.phase === 'lobby' });
    });
    socket.on('room:join', (p, reply) => {
      if (typeof reply !== 'function') return;
      if (!lookupBudget.take(ip)) return reply(fail('RATE_LIMITED'));
      const name = playerName(p?.name);
      if (!name) return reply(fail('BAD_NAME'));
      const code = roomCode(p?.code);
      const room = code ? rooms.get(code) : undefined;
      if (!room) return reply(fail('ROOM_NOT_FOUND'));
      const current = active(socket);
      if (current) {
        if (current.room !== room) return reply(fail('ALREADY_IN_ROOM'));
        return reply({ ok: true, token: current.session.token, view: viewFor(room.state, current.seat) });
      }
      if (room.joined || room.state.phase !== 'lobby') return reply(fail('ROOM_FULL'));
      room.state = joinRoom(room.state, name);
      room.joined = true;
      reply(bind(socket, room, 'p2', newSession()));
      publish(room, 'p1');
    });
    socket.on('room:resume', (p, reply) => {
      if (typeof reply !== 'function') return;
      if (!resumeBudget.take(ip)) return reply(fail('RATE_LIMITED'));
      const code = roomCode(p?.code);
      const room = code ? rooms.get(code) : undefined;
      if (!room) return reply(fail('ROOM_NOT_FOUND'));
      if (typeof p?.token !== 'string' || p.token.length !== 43) return reply(fail('INVALID_TOKEN'));
      const seat = seats.find(s => room.sessions[s]?.token === p.token);
      if (!seat) return reply(fail('INVALID_TOKEN'));
      const current = active(socket);
      if (current && (current.room !== room || current.seat !== seat)) return reply(fail('ALREADY_IN_ROOM'));
      reply(bind(socket, room, seat, room.sessions[seat]!));
      publish(room, seat === 'p1' ? 'p2' : 'p1');
    });
    socket.on('game:action', (action, reply) => {
      if (typeof reply !== 'function') return;
      const m = active(socket);
      if (!m) return reply(fail('NOT_IN_ROOM'));
      if (!actionBudget.take('actions')) return reply(fail('RATE_LIMITED'));
      try {
        m.room.state = applyAction(m.room.state, m.seat, action);
      } catch (e) {
        if (e instanceof GameError) return reply({ ok: false, code: e.code, message: e.message });
        console.error('Unexpected game action error', e instanceof Error ? e.name : 'unknown');
        return reply(fail('INTERNAL_ERROR'));
      }
      // Even the fact that the opponent crossed someone off need not be broadcast.
      publish(m.room, action?.type === 'toggle' || action?.type === 'auto' ? m.seat : undefined);
      reply({ ok: true });
    });
    socket.on('room:leave', (_p, reply) => {
      if (typeof reply !== 'function') return;
      const m = active(socket);
      if (m) depart(m.room, m.seat, 'left');
      reply({ ok: true });
    });
    socket.on('disconnect', () => {
      const m = active(socket);
      if (!m) return;
      m.session.socketId = undefined;
      m.room.state = setOnline(m.room.state, m.seat, false);
      m.session.graceTimer = setTimeout(() => {
        if (!m.session.socketId && m.room.sessions[m.seat] === m.session) depart(m.room, m.seat, 'expired');
      }, grace).unref();
      publish(m.room);
    });
  }
  nsp.on('connection', onConnection);
  return function closeRooms() {
    nsp.off('connection', onConnection);
    clearInterval(sweep);
    for (const room of rooms.values()) discard(room, 'expired');
    nsp.disconnectSockets(false); // do not close any other namespace on the same connection
  };
}
