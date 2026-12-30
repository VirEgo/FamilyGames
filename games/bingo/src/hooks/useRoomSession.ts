import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { RoomConnection } from '../lib/roomConnection';
import { createGameSocket } from '../lib/socket';
import { normalizeCode } from '../lib/storage';

export type { GateInfo } from '../lib/roomConnection';

export function useRoomSession(codeParam: string | undefined) {
  const code = normalizeCode(codeParam ?? '');
  const session = useMemo(() => new RoomConnection(code, createGameSocket()), [code]);
  const state = useSyncExternalStore(session.subscribe, session.snapshot);
  useEffect(() => {
    session.start();
    return session.stop;
  }, [session]);
  const { room, playerId } = state;
  return {
    ...state,
    me: room?.players.find((player) => player.id === playerId) ?? null,
    opponent: room?.players.find((player) => player.id !== playerId) ?? null,
    join: session.join, ready: session.ready, draw: session.draw, mark: session.mark,
    rematch: session.rematch, leave: session.leave, retry: session.retry,
    clearActionError: session.clearActionError,
  };
}

export type RoomSession = ReturnType<typeof useRoomSession>;
