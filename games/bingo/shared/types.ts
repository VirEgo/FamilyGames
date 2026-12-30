export const BOARD_SIZE = 5;
export const BOARD_CELLS = BOARD_SIZE * BOARD_SIZE;
export const SEARCH_WINDOW_MS = 10000;

export type GameTheme = 'classic' | 'new-year';

export function isGameTheme(value: unknown): value is GameTheme {
  return value === 'classic' || value === 'new-year';
}

export type PlayerSlot = 0 | 1;
export type RoomPhase = 'lobby' | 'playing' | 'finished';
export type FinishReason = 'line' | 'forfeit' | 'deck-empty';
export type Winner = PlayerSlot | 'draw';
export type SlotPair<T> = [T, T];

export interface PublicPlayer {
  id: string;
  name: string;
  slot: PlayerSlot;
  connected: boolean;
  ready: boolean;
  rematch: boolean;
  board: string[];
  marked: string[];
}

export interface LastMove {
  itemId: string;
  by: PlayerSlot;
  at: number;
  hit: SlotPair<boolean>;
  nextTurn: PlayerSlot | null;
  winningCells: SlotPair<number[] | null>;
}

export interface PublicRoom {
  theme: GameTheme;
  /** Server clock when the snapshot was generated (milliseconds since Unix epoch). */
  serverNow?: number;
  code: string;
  phase: RoomPhase;
  round: number;
  players: PublicPlayer[];
  turn: PlayerSlot;
  deckCount: number;
  drawn: string[];
  lastMove: LastMove | null;
  searchEndsAt: number | null;
  winner: Winner | null;
  finishReason: FinishReason | null;
  winningLines: SlotPair<number[] | null>;
  startedAt: number | null;
}

export type ErrorCode =
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'RATE_LIMITED'
  | 'ROOM_CAPACITY'
  | 'ROOM_UNAVAILABLE'
  | 'CLIENT_OUTDATED'
  | 'INVALID_TOKEN'
  | 'NEED_PLAYER'
  | 'NOT_IN_ROOM'
  | 'NOT_YOUR_TURN'
  | 'WRONG_PHASE'
  | 'NO_OPPONENT'
  | 'DECK_EMPTY'
  | 'SEARCH_ACTIVE'
  | 'SEARCH_ENDED'
  | 'WRONG_CARD'
  | 'BAD_REQUEST';

export interface ApiError {
  ok: false;
  code: ErrorCode;
  error: string;
}

export type ApiResult<T extends object = object> = ({ ok: true } & T) | ApiError;

export interface PlayerIdentity {
  playerId: string;
  token: string;
}

export type CreateRoomResponse = ApiResult<PlayerIdentity & { room: PublicRoom }>;
export type ResumeRoomResponse = ApiResult<{ room: PublicRoom; playerId: string }>;
export type SimpleResponse = ApiResult;

export interface RoomPeek {
  exists: boolean;
  theme?: GameTheme;
  code?: string;
  phase?: RoomPhase;
  hostName?: string;
  playersCount?: number;
  canJoin?: boolean;
}

export type PeekResponse = ApiResult<RoomPeek>;
