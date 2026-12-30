import type { ErrorCode } from '../shared/types';

export interface AdmissionLimits {
  maxRooms: number;
  createsPerMinute: number;
  totalCreatesPerMinute: number;
  peeksPerMinute: number;
  totalPeeksPerMinute: number;
}

const defaults: AdmissionLimits = {
  maxRooms: 250,
  createsPerMinute: 6,
  totalCreatesPerMinute: 120,
  peeksPerMinute: 60,
  totalPeeksPerMinute: 3600,
};

type Refusal = Extract<ErrorCode, 'RATE_LIMITED' | 'ROOM_CAPACITY'>;

// An initially full token bucket refills continuously. No sweep timers, IP
// tracking or per-address cache: socket-local counters die with their handler.
function bucket(perMinute: number, start: number) {
  let credits = perMinute;
  let updatedAt = start;
  return {
    take(now: number): boolean {
      const elapsed = Math.max(0, now - updatedAt);
      updatedAt = Math.max(now, updatedAt);
      credits = Math.min(perMinute, credits + elapsed * perMinute / 60_000);
      if (credits < 1) return false;
      credits--;
      return true;
    },
  };
}

export function createRoomAdmission(
  overrides: Partial<AdmissionLimits> = {},
  clock: () => number = () => performance.now(),
) {
  const limits = { ...defaults, ...overrides };
  for (const [name, value] of Object.entries(limits)) {
    if (!Number.isSafeInteger(value) || value <= 0) {
      throw new RangeError(name + ' must be a positive safe integer');
    }
  }
  const createdAt = clock();
  const totalCreates = bucket(limits.totalCreatesPerMinute, createdAt);
  const totalPeeks = bucket(limits.totalPeeksPerMinute, createdAt);
  return {
    forSocket() {
      const openedAt = clock();
      const creates = bucket(limits.createsPerMinute, openedAt);
      const peeks = bucket(limits.peeksPerMinute, openedAt);
      return {
        create(roomCount: number): Refusal | null {
          const now = clock();
          if (!creates.take(now)) return 'RATE_LIMITED';
          if (roomCount >= limits.maxRooms) return 'ROOM_CAPACITY';
          return totalCreates.take(now) ? null : 'RATE_LIMITED';
        },
        peek(): Refusal | null {
          const now = clock();
          return peeks.take(now) && totalPeeks.take(now) ? null : 'RATE_LIMITED';
        },
      };
    },
  };
}
