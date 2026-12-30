import { initialConnectionMs } from './deployment';
import type { GameTheme, PublicRoom, RoomPhase, SimpleResponse } from '@shared/types';
import type { ServerToClientEvents } from '@shared/protocol';
import { clearRoomSession, loadRoomSession, ROOM_CODE_LENGTH, saveName, saveRoomSession } from './storage';
import type { GameSocket } from './socket';
import { readSearchClock, type SearchClock } from './searchClock';

export type EntryStatus = 'loading' | 'gate' | 'joined' | 'not-found' | 'error' | 'expired' | 'replaced';
export interface GateInfo {
  theme: GameTheme;
  code: string;
  hostName: string;
  playersCount: number;
  phase: RoomPhase;
  canJoin: boolean;
}

interface State {
  status: EntryStatus;
  gate: GateInfo | null;
  room: PublicRoom | null;
  clock: SearchClock | null;
  playerId: string | null;
  connected: boolean; // joined: the current transport has acknowledged membership
  joining: boolean;
  drawing: boolean;
  leaving: boolean;
  joinError: string | null;
  actionError: string | null;
}

const initial: State = {
  status: 'loading', gate: null, room: null, clock: null, playerId: null, connected: false,
  joining: false, drawing: false, leaving: false, joinError: null, actionError: null,
};
const ACK_MS = 8000;
const CONNECTION_ERROR = 'Не получилось связаться с сервером. Проверьте соединение и попробуйте ещё раз.';

// This controller belongs to exactly one room route. A transport reconnect,
// explicit retry or unmount invalidates every acknowledgement from the prior cycle.
export class RoomConnection {
  private state = initial;
  private listeners = new Set<() => void>();
  private epoch = 0;
  private running = false;
  private terminal = false;
  private token: string | null = null;
  private connectGuard?: ReturnType<typeof setTimeout>;
  private poll?: ReturnType<typeof setInterval>;
  private peekEpoch: number | null = null;

  constructor(private code: string, private socket: GameSocket) {}

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => { this.listeners.delete(listener); };
  };
  snapshot = () => this.state;

  private set(patch: Partial<State>) {
    this.state = { ...this.state, ...patch,
      ...(patch.room ? { clock: readSearchClock(patch.room, this.state.clock) } : {}),
    };
    this.listeners.forEach((listener) => listener());
  }
  private current(epoch: number) {
    return this.running && !this.terminal && this.epoch === epoch;
  }
  private forgetToken() {
    if (this.token) clearRoomSession(this.code, this.token);
    this.token = null;
  }
  private closeView(status: 'not-found' | 'expired' | 'replaced') {
    this.epoch++;
    this.terminal = true;
    clearInterval(this.poll);
    clearTimeout(this.connectGuard);
    this.forgetToken();
    this.set({ ...initial, status });
    this.socket.disconnect();
  }

  start = () => {
    this.running = true;
    this.terminal = false;
    this.set(initial);
    if (this.code.length !== ROOM_CODE_LENGTH) {
      this.closeView('not-found');
      return;
    }
    this.token = loadRoomSession(this.code)?.token ?? null;
    this.socket.on('connect', this.onConnect);
    this.socket.on('disconnect', this.onDisconnect);
    this.socket.on('room:update', this.onUpdate);
    this.socket.on('room:closed', this.onClosed);
    this.poll = setInterval(() => {
      if (this.state.status === 'gate' && this.state.connected && !this.state.joining) {
        void this.peek(this.epoch);
      }
    }, 5000);
    this.retry();
  };

  stop = () => {
    this.running = false;
    this.epoch++;
    clearInterval(this.poll);
    clearTimeout(this.connectGuard);
    this.socket.off('connect', this.onConnect);
    this.socket.off('disconnect', this.onDisconnect);
    this.socket.off('room:update', this.onUpdate);
    this.socket.off('room:closed', this.onClosed);
    // Browser Back / refresh is a disconnect, not a confirmed forfeit.
    this.socket.disconnect();
  };

  retry = () => {
    if (!this.running || this.terminal) return;
    this.epoch++;
    this.set({ status: 'loading', connected: false });
    if (this.socket.connected) this.onConnect();
    else {
      this.armConnectGuard();
      this.socket.connect();
    }
  };

  private armConnectGuard() {
    clearTimeout(this.connectGuard);
    this.connectGuard = setTimeout(() => {
      if (this.running && !this.terminal && !this.socket.connected && this.state.status !== 'joined') {
        this.set({ status: 'error' });
      }
    }, initialConnectionMs);
  }

  private onConnect = () => {
    if (!this.running || this.terminal) return;
    clearTimeout(this.connectGuard);
    const epoch = ++this.epoch;
    if (this.token) void this.resume(epoch, this.token);
    else void this.peek(epoch);
  };
  private onDisconnect = () => {
    if (!this.running || this.terminal) return;
    this.epoch++;
    this.set({
      connected: false, drawing: false, joining: false, leaving: false,
      ...(this.state.joining ? { joinError: CONNECTION_ERROR } : {}),
    });
    this.armConnectGuard();
  };
  private onClosed: ServerToClientEvents['room:closed'] = ({ code, reason }) => {
    if (code === this.code && this.running && !this.terminal) this.closeView(reason);
  };
  private onUpdate = (room: PublicRoom) => {
    if (this.state.connected && this.state.status === 'joined' && room.code === this.code) {
      this.set({ room });
    }
  };

  private async resume(epoch: number, token: string) {
    try {
      const result = await this.socket.timeout(ACK_MS).emitWithAck('room:resume', { code: this.code, token, supportsNewYear: true });
      if (!this.current(epoch)) return;
      if (result.ok) {
        this.set({ room: result.room, playerId: result.playerId, status: 'joined', connected: true });
      } else if (result.code === 'ROOM_NOT_FOUND') {
        this.closeView('not-found');
      } else if (result.code === 'INVALID_TOKEN') {
        this.forgetToken();
        await this.peek(epoch);
      } else {
        this.set({ status: 'error' });
      }
    } catch {
      if (this.current(epoch)) this.set({ status: 'error' });
    }
  }

  private async peek(epoch: number) {
    if (this.peekEpoch === epoch) return;
    this.peekEpoch = epoch;
    try {
      const result = await this.socket.timeout(ACK_MS).emitWithAck('room:peek', { code: this.code });
      if (!this.current(epoch)) return;
      if (!result.ok) {
        this.set({ status: 'error', connected: false });
      } else if (!result.exists) {
        this.closeView('not-found');
      } else {
        this.set({
          status: 'gate', connected: true, room: null, playerId: null,
          gate: { code: this.code, theme: result.theme ?? 'classic', hostName: result.hostName ?? 'Гость', playersCount: result.playersCount ?? 0,
            phase: result.phase ?? 'lobby', canJoin: Boolean(result.canJoin) },
        });
      }
    } catch {
      if (this.current(epoch)) this.set({ status: 'error', connected: false });
    } finally {
      if (this.peekEpoch === epoch) this.peekEpoch = null;
    }
  }

  join = async (rawName: string) => {
    const { connected, joining, gate, status } = this.state;
    if (status !== 'gate' || !connected || !this.socket.connected || joining || !gate?.canJoin) return;
    const epoch = ++this.epoch; // An earlier poll cannot replace a successful join.
    const name = rawName.trim();
    this.set({ joining: true, joinError: null });
    try {
      const result = await this.socket.timeout(ACK_MS).emitWithAck('room:join', { code: this.code, name, supportsNewYear: true });
      if (!this.current(epoch)) return;
      if (result.ok) {
        this.token = result.token;
        saveRoomSession(this.code, { token: result.token, playerId: result.playerId });
        saveName(name || 'Гость');
        this.set({ status: 'joined', room: result.room, playerId: result.playerId, gate: null });
      } else if (result.code === 'ROOM_NOT_FOUND') {
        this.closeView('not-found');
      } else {
        this.set({ joinError: result.error });
        if (result.code === 'ROOM_FULL' || result.code === 'ROOM_UNAVAILABLE') await this.peek(epoch);
      }
    } catch {
      if (this.current(epoch)) this.set({ joinError: CONNECTION_ERROR });
    } finally {
      if (this.current(epoch)) this.set({ joining: false });
    }
  };

  private canAct() {
    return this.running && this.socket.connected && this.state.connected && this.state.status === 'joined';
  }
  private async action(send: () => Promise<SimpleResponse>, quietMark = false) {
    const epoch = this.epoch;
    if (!this.canAct()) return false;
    this.set({ actionError: null });
    try {
      const result = await send();
      if (!this.current(epoch)) return false;
      if (!result.ok) {
        if (!quietMark || (result.code !== 'SEARCH_ENDED' && result.code !== 'WRONG_CARD')) {
          this.set({ actionError: result.error });
        }
        return false;
      }
      return true;
    } catch {
      if (this.current(epoch)) this.set({ actionError: CONNECTION_ERROR });
      return false;
    }
  }
  ready = (ready: boolean) => this.action(() => this.socket.timeout(ACK_MS).emitWithAck('room:ready', { ready }));
  mark = (itemId: string) => this.action(() => this.socket.timeout(ACK_MS).emitWithAck('game:mark', { itemId }), true);
  rematch = () => this.action(() => this.socket.timeout(ACK_MS).emitWithAck('game:rematch', {}));
  draw = async () => {
    if (!this.canAct() || this.state.drawing) return;
    const epoch = this.epoch;
    this.set({ drawing: true });
    await this.action(() => this.socket.timeout(ACK_MS).emitWithAck('game:draw', {}));
    if (this.current(epoch)) this.set({ drawing: false });
  };
  leave = async () => {
    if (this.state.leaving || !this.canAct()) return false;
    const epoch = this.epoch;
    this.set({ leaving: true });
    const ok = await this.action(() => this.socket.timeout(ACK_MS).emitWithAck('room:leave', {
      code: this.code, token: this.token ?? undefined,
    }));
    if (!this.current(epoch)) return false;
    if (ok) this.forgetToken();
    this.set({ leaving: false });
    return ok;
  };
  clearActionError = () => this.set({ actionError: null });
}
