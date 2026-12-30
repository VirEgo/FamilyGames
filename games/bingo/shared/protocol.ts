import type {
  CreateRoomResponse,
  GameTheme,
  PeekResponse,
  PublicRoom,
  ResumeRoomResponse,
  SimpleResponse,
} from './types';

export interface ClientToServerEvents {
  'room:create': (payload: { name?: string; theme?: GameTheme }, callback: (response: CreateRoomResponse) => void) => void;
  'room:peek': (payload: { code: string }, callback: (response: PeekResponse) => void) => void;
  'room:join': (
    payload: { code: string; name?: string; supportsNewYear?: boolean },
    callback: (response: CreateRoomResponse) => void,
  ) => void;
  'room:resume': (
    payload: { code: string; token: string; supportsNewYear?: boolean },
    callback: (response: ResumeRoomResponse) => void,
  ) => void;
  'room:ready': (payload: { ready: boolean }, callback: (response: SimpleResponse) => void) => void;
  'room:leave': (
    payload: { code?: string; token?: string },
    callback: (response: SimpleResponse) => void,
  ) => void;
  'game:draw': (payload: Record<string, never>, callback: (response: SimpleResponse) => void) => void;
  'game:mark': (
    payload: { itemId: string },
    callback: (response: SimpleResponse) => void,
  ) => void;
  'game:rematch': (payload: Record<string, never>, callback: (response: SimpleResponse) => void) => void;
}

export interface ServerToClientEvents {
  'room:update': (room: PublicRoom) => void;
  'room:closed': (payload: { code: string; reason: 'expired' | 'replaced' }) => void;
}

export interface InterServerEvents {}

export interface SocketData {
  code?: string;
  playerId?: string;
}
