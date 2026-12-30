import { CHARACTERS, hasTrait, isCharacterId, isQuestionId } from './catalog';
import type { CharacterId, QuestionId } from './catalog';
import { MAX_PLAYER_NAME_LENGTH, otherSeat } from './protocol';
import type { HistoryEntry, PublicPlayer, RoomView, Seat } from './protocol';

const SEATS = ['p1', 'p2'] as const;
interface Player extends Omit<PublicPlayer, 'ready'> {
  secret: CharacterId | null;
  manualMarks: CharacterId[];
  autoFilter: boolean;
}
export interface GameState {
  code: string;
  phase: RoomView['phase'];
  round: number;
  players: Partial<Record<Seat, Player>>;
  turn: Seat | null;
  pending: RoomView['pending'];
  history: HistoryEntry[];
  result: RoomView['result'];
}

export class GameError extends Error {
  constructor(public readonly code: string, message: string) { super(message); this.name = 'GameError'; }
}
function fail(code: string, message: string): never { throw new GameError(code, message); }
function makePlayer(rawName: string): Player {
  if (typeof rawName !== 'string') fail('INVALID_NAME', 'Напиши, как тебя зовут.');
  const name = rawName.trim();
  if (!name || Array.from(name).length > MAX_PLAYER_NAME_LENGTH || /[\u0000-\u001f\u007f]/u.test(name))
    fail('INVALID_NAME', 'Введи имя: от 1 до 22 символов.');
  return { name, online: true, departed: false, wantsRematch: false, secret: null, manualMarks: [], autoFilter: true };
}
export function newRoom(code: string, hostName: string): GameState {
  return { code, phase: 'lobby', round: 1, players: { p1: makePlayer(hostName) }, turn: null, pending: null, history: [], result: null };
}
export function joinRoom(state: GameState, guestName: string): GameState {
  if (state.phase !== 'lobby' || state.players.p2 || state.players.p1?.departed)
    fail('ROOM_FULL', 'В этой комнате уже нельзя занять место.');
  return { ...state, players: { ...state.players, p2: makePlayer(guestName) } };
}
function playerOf(state: GameState, seat: Seat): Player {
  const player = state.players[seat];
  if (!player) fail('NO_PLAYER', 'Для тебя нет места в этой комнате.');
  return player;
}
function patchPlayer(state: GameState, seat: Seat, patch: Partial<Player>): GameState {
  return { ...state, players: { ...state.players, [seat]: { ...playerOf(state, seat), ...patch } } };
}
export function setOnline(state: GameState, seat: Seat, online: boolean): GameState {
  const player = playerOf(state, seat);
  if (player.departed && online) fail('PLAYER_LEFT', 'Ты уже покинул эту комнату.');
  return player.online === online ? state : patchPlayer(state, seat, { online });
}
function finish(state: GameState, winner: Seat | null, reason: 'left' | 'guess'): GameState {
  const secrets: Partial<Record<Seat, CharacterId>> = {};
  // Never expose a selected card if the lobby is dissolved before the game starts.
  if (state.phase === 'playing') for (const seat of SEATS) {
    const id = state.players[seat]?.secret;
    if (id) secrets[seat] = id;
  }
  return { ...state, phase: 'finished', turn: null, pending: null, result: { winner, reason, secrets } };
}
export function leaveRoom(state: GameState, seat: Seat): GameState {
  const player = playerOf(state, seat);
  if (player.departed) return state;
  const left = patchPlayer(state, seat, { online: false, departed: true, wantsRematch: false });
  if (state.phase === 'finished') return left; // A departure cannot rewrite a completed match.
  return finish(left, state.phase === 'playing' ? otherSeat(seat) : null, 'left');
}

function requireCharacter(value: unknown): CharacterId {
  if (!isCharacterId(value)) fail('UNKNOWN_CHARACTER', 'Выбери персонажа из колоды.');
  return value;
}
function requireQuestion(value: unknown): QuestionId {
  if (!isQuestionId(value)) fail('UNKNOWN_QUESTION', 'Выбери вопрос из списка.');
  return value;
}
function requirePlay(state: GameState): void {
  if (state.phase !== 'playing') fail('NOT_PLAYING', 'Сейчас партия не идёт.');
}
function requireOnlineOpponent(state: GameState, seat: Seat): void {
  if (!state.players[otherSeat(seat)]?.online) fail('OPPONENT_OFFLINE', 'Подождём, пока второй игрок вернётся.');
}
function requireActionTurn(state: GameState, seat: Seat): void {
  requirePlay(state);
  requireOnlineOpponent(state, seat);
  if (state.pending) fail('AWAITING_ANSWER', 'Сначала нужно ответить на вопрос.');
  if (state.turn !== seat) fail('NOT_YOUR_TURN', 'Сейчас ход другого игрока.');
}
// Only the asker's own answers and guesses narrow their board. Public history is
// the sole source of automatic marks: it must never consult the opponent's secret.
function autoMarks(state: GameState, seat: Seat): Set<CharacterId> {
  const marks = new Set<CharacterId>();
  for (const item of state.history) {
    if (item.by !== seat) continue;
    if (item.kind === 'guess') { if (!item.correct) marks.add(item.characterId); }
    else for (const card of CHARACTERS) if (hasTrait(card.id, item.questionId) !== item.answer) marks.add(card.id);
  }
  return marks;
}
function resetRound(state: GameState): GameState {
  const players: GameState['players'] = {};
  for (const seat of SEATS) {
    const p = playerOf(state, seat);
    players[seat] = { ...p, secret: null, manualMarks: [], wantsRematch: false };
  }
  return { ...state, round: state.round + 1, phase: 'lobby', players, turn: null, pending: null, history: [], result: null };
}

/** Apply one command from the authenticated seat. Never mutate the previous state. */
export function applyAction(state: GameState, seat: Seat, value: unknown): GameState {
  const me = playerOf(state, seat);
  if (me.departed || !me.online) fail('NOT_CONNECTED', 'Сначала вернись в комнату.');
  if (!value || typeof value !== 'object' || Array.isArray(value)) fail('INVALID_ACTION', 'Неизвестное действие.');
  const action = value as Record<string, unknown>;
  const other = otherSeat(seat);
  switch (action.type) {
    case 'select': {
      if (state.phase !== 'lobby') fail('NOT_LOBBY', 'После начала партии менять героя нельзя.');
      const chosen = patchPlayer(state, seat, { secret: requireCharacter(action.characterId) });
      return chosen.players[other]?.secret ? { ...chosen, phase: 'playing', turn: state.round % 2 ? 'p1' : 'p2' } : chosen;
    }
    case 'ask': {
      requireActionTurn(state, seat);
      const questionId = requireQuestion(action.questionId);
      if (state.history.some(e => e.kind === 'answer' && e.by === seat && e.questionId === questionId))
        fail('QUESTION_REPEATED', 'Ты уже задавал этот вопрос в этой партии.');
      return { ...state, pending: { by: seat, questionId } };
    }
    case 'answer': {
      requirePlay(state);
      requireOnlineOpponent(state, seat);
      const pending = state.pending;
      if (!pending || pending.by === seat) fail('NOT_YOUR_ANSWER', 'Сейчас тебе не нужно отвечать.');
      if (typeof action.yes !== 'boolean') fail('INVALID_ANSWER', 'Выбери «Да» или «Нет».');
      if (!me.secret) fail('NOT_READY', 'Секретный герой ещё не выбран.');
      if (hasTrait(me.secret, pending.questionId) !== action.yes)
        fail('ANSWER_MISMATCH', 'Посмотри ещё раз на свой портрет и попробуй другой ответ.');
      return { ...state, turn: seat, pending: null,
        history: [...state.history, { kind: 'answer', by: pending.by, questionId: pending.questionId, answer: action.yes }] };
    }
    case 'guess': {
      requireActionTurn(state, seat);
      const characterId = requireCharacter(action.characterId);
      if (state.history.some(e => e.kind === 'guess' && e.by === seat && e.characterId === characterId))
        fail('GUESS_REPEATED', 'Ты уже называл этого персонажа.');
      const correct = state.players[other]?.secret === characterId;
      const next = { ...state, turn: other,
        history: [...state.history, { kind: 'guess' as const, by: seat, characterId, correct }] };
      return correct ? finish(next, seat, 'guess') : next;
    }
    case 'toggle': {
      requirePlay(state);
      const id = requireCharacter(action.characterId);
      if (me.autoFilter && autoMarks(state, seat).has(id))
        fail('AUTOMATIC_MARK', 'Эту карточку убрал автофильтр. Выключи его, чтобы вернуть её.');
      const manualMarks = me.manualMarks.includes(id) ? me.manualMarks.filter(mark => mark !== id) : [...me.manualMarks, id];
      return patchPlayer(state, seat, { manualMarks });
    }
    case 'auto':
      if (state.phase === 'finished') fail('MATCH_OVER', 'Эта партия уже закончилась.');
      if (typeof action.enabled !== 'boolean') fail('INVALID_ACTION', 'Выбери состояние автофильтра.');
      return patchPlayer(state, seat, { autoFilter: action.enabled });
    case 'rematch': {
      if (state.phase !== 'finished' || state.result?.reason !== 'guess' || !state.players[other] || state.players[other]?.departed)
        fail('NO_REMATCH', 'Для новой партии создай другую комнату.');
      const voted = patchPlayer(state, seat, { wantsRematch: true });
      return voted.players[other]?.wantsRematch ? resetRound(voted) : voted;
    }
    default: return fail('INVALID_ACTION', 'Неизвестное действие.');
  }
}

/** Explicit allow-list projection. In particular never spread a server-side player. */
export function viewFor(state: GameState, seat: Seat): RoomView {
  const me = playerOf(state, seat);
  const players: RoomView['players'] = {};
  for (const id of SEATS) {
    const p = state.players[id];
    if (p) players[id] = { name: p.name, ready: p.secret !== null, online: p.online, departed: p.departed, wantsRematch: p.wantsRematch };
  }
  return {
    code: state.code, self: seat, phase: state.phase, round: state.round, turn: state.turn,
    players, ownSecret: me.secret, autoFilter: me.autoFilter,
    eliminated: [...new Set([...me.manualMarks, ...(me.autoFilter ? autoMarks(state, seat) : [])])],
    pending: state.pending ? { ...state.pending } : null,
    history: state.history.map(item => ({ ...item })),
    result: state.result ? { ...state.result, secrets: { ...state.result.secrets } } : null,
  };
}
