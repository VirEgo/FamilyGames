import { familySocketPath, serverOrigin } from './deployment';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '@shared/protocol';

export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

// Each mounted route owns its transport. Late acknowledgements and buffered
// packets from a previous route must never affect a newly opened room.
export function createGameSocket(): GameSocket {
  return io(serverOrigin, {
    path: familySocketPath,
    autoConnect: false,
    forceNew: true,
    reconnection: true,
    reconnectionDelay: 500,
    reconnectionDelayMax: 4000,
    randomizationFactor: 0.4,
  });
}
