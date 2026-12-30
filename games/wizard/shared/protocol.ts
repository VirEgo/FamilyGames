import type { CharacterId, QuestionId } from './catalog';

export const MAX_PLAYER_NAME_LENGTH = 22;
export type Seat = 'p1' | 'p2';
export const otherSeat = (seat: Seat): Seat => seat === 'p1' ? 'p2' : 'p1';

export type GameAction =
  | { type: 'select' | 'guess' | 'toggle'; characterId: CharacterId }
  | { type: 'ask'; questionId: QuestionId }
  | { type: 'answer'; yes: boolean }
  | { type: 'auto'; enabled: boolean }
  | { type: 'rematch' };

export type HistoryEntry =
  | { kind: 'answer'; by: Seat; questionId: QuestionId; answer: boolean }
  | { kind: 'guess'; by: Seat; characterId: CharacterId; correct: boolean };

export interface PublicPlayer {
  name: string;
  online: boolean;
  ready: boolean;
  departed: boolean;
  wantsRematch: boolean;
}
export interface RoomView {
  code: string;
  self: Seat;
  phase: 'lobby' | 'playing' | 'finished';
  players: Partial<Record<Seat, PublicPlayer>>;
  round: number;
  turn: Seat | null;
  pending: { by: Seat; questionId: QuestionId } | null;
  history: HistoryEntry[];
  ownSecret: CharacterId | null;
  eliminated: CharacterId[];
  autoFilter: boolean;
  result: { winner: Seat | null; reason: 'guess' | 'left'; secrets: Partial<Record<Seat, CharacterId>> } | null;
}

export type Failure = { ok: false; code: string; message: string };
export type SessionReply = { ok: true; view: RoomView; token: string } | Failure;
export type ActionReply = { ok: true } | Failure;
export type PeekReply = { ok: true; available: boolean } | Failure;
export type CloseReason = 'left' | 'expired' | 'replaced';

export interface ClientToServerEvents {
  'room:create': (payload: { name: string }, ack: (reply: SessionReply) => void) => void;
  'room:join': (payload: { code: string; name: string }, ack: (reply: SessionReply) => void) => void;
  'room:resume': (payload: { code: string; token: string }, ack: (reply: SessionReply) => void) => void;
  'room:peek': (payload: { code: string }, ack: (reply: PeekReply) => void) => void;
  'game:action': (action: GameAction, ack: (reply: ActionReply) => void) => void;
  'room:leave': (payload: Record<string, never>, ack: (reply: ActionReply) => void) => void;
}
export interface ServerToClientEvents {
  'room:update': (view: RoomView) => void;
  'room:closed': (detail: { reason: CloseReason }) => void;
}
