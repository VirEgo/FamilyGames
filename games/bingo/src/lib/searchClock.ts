import type { PublicRoom } from '@shared/types';

export interface SearchClock {
  moveAt: number;
  round: number;
  deadline: number; // local monotonic time
}

// Translate at receipt, not at render. Device and server wall clocks need not agree.
export function readSearchClock(
  room: PublicRoom,
  previous: SearchClock | null,
  now = performance.now(),
  wallNow = Date.now(),
): SearchClock | null {
  if (!room.lastMove || room.searchEndsAt === null) return null;
  const { at: moveAt } = room.lastMove;
  const round = room.round;
  const duration = Math.max(0, room.searchEndsAt - moveAt);
  const remaining = Math.min(duration, Math.max(0, room.searchEndsAt - (room.serverNow ?? wallNow)));
  const deadline = now + remaining;
  return { moveAt, round, deadline: previous?.moveAt === moveAt && previous.round === round
    ? Math.min(previous.deadline, deadline)
    : deadline };
}
