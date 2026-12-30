import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, GameAction, RoomView, ServerToClientEvents } from '../../shared/protocol';
import { inviteCode, loadRoom, putRoomInUrl, rememberName, storeRoom, type SavedRoom } from './session';

type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
type Network = 'idle' | 'connecting' | 'online' | 'offline';
const closedMessages: Record<string, string> = {
  replaced: 'Эту партию открыли в другой вкладке.',
  expired: 'Срок комнаты истёк. Можно начать новую игру.',
  left: 'Друг вышел из комнаты. Можно начать новую игру.',
};
const terminal = new Set(['ROOM_NOT_FOUND', 'INVALID_TOKEN']);
const failure = 'Сервер не ответил. Проверь подключение и попробуй ещё раз.';
function waitForConnection(socket: GameSocket) {
  if (socket.connected) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); socket.off('connect', ready); };
    const ready = () => { cleanup(); resolve(); };
    const timer = setTimeout(() => { cleanup(); reject(new Error(failure)); }, 35_000);
    socket.once('connect', ready);
    socket.connect();
  });
}

export function useRoom() {
  const [stored] = useState(loadRoom);
  const credentials = useRef(stored);
  const [invite, setInvite] = useState(() => inviteCode());
  const [view, setView] = useState<RoomView | null>(null);
  const [network, setNetwork] = useState<Network>(stored ? 'connecting' : 'idle');
  const [restoring, setRestoring] = useState(!!stored);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lock = useRef(false);
  const socketRef = useRef<GameSocket | null>(null);
  const generation = useRef(0);

  const clearRoom = useCallback((message = '') => {
    generation.current++;
    credentials.current = null;
    storeRoom(null);
    putRoomInUrl();
    setView(null); setRestoring(false); setInvite(''); setError(message);
    setBusy(false); lock.current = false;
    socketRef.current?.disconnect(); setNetwork('idle');
  }, []);

  useEffect(() => {
    const family = import.meta.env.MODE === 'family';
    const socket: GameSocket = io(family ? undefined : import.meta.env.VITE_SERVER_URL?.trim() || undefined, {
      path: family ? '/wizard/socket.io/' : '/socket.io/',
      autoConnect: false, reconnection: true, reconnectionDelayMax: 3500,
    });
    let mounted = true;
    socketRef.current = socket;
    async function resume() {
      const current = credentials.current;
      if (!current || !socket.connected) return;
      const sequence = generation.current, connection = socket.id;
      setRestoring(true);
      try {
        const reply = await socket.timeout(10_000).emitWithAck('room:resume', current);
        if (!mounted || generation.current !== sequence || socket.id !== connection) return;
        if (!reply.ok) {
          if (terminal.has(reply.code)) clearRoom(reply.message);
          else { setError(reply.message); setRestoring(false); setNetwork('offline'); }
          return;
        }
        if (!reply.view) throw new Error(failure);
        credentials.current = { code: reply.view.code, token: reply.token ?? current.token };
        storeRoom(credentials.current); putRoomInUrl(reply.view.code);
        setError(''); setView(reply.view); setRestoring(false); setNetwork('online');
      } catch {
        if (mounted && generation.current === sequence) { setRestoring(false); setNetwork('offline'); setError(failure); }
      }
    }
    function onConnect() { if (credentials.current) void resume(); else setNetwork('online'); }
    function onDisconnect() { if (mounted && credentials.current) setNetwork('offline'); }
    function onUpdate(next: RoomView) {
      if (mounted && next.code === credentials.current?.code) { setView(next); setNetwork('online'); }
    }
    function onHashChange() {
      const next = inviteCode(); setInvite(next);
      if (credentials.current) putRoomInUrl(credentials.current.code);
    }
    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onDisconnect);
    socket.on('room:update', onUpdate);
    socket.on('room:closed', ({ reason }: { reason: string }) => {
      if (mounted) clearRoom(closedMessages[reason] ?? 'Комната закрыта.');
    });
    window.addEventListener('hashchange', onHashChange);
    if (credentials.current) socket.connect();
    return () => {
      mounted = false; window.removeEventListener('hashchange', onHashChange);
      socket.removeAllListeners(); socket.disconnect(); socketRef.current = null;
    };
  }, [clearRoom]);

  async function enter(mode: 'create' | 'join', name: string, code = '') {
    const socket = socketRef.current;
    if (!socket || lock.current || credentials.current) return false;
    lock.current = true; setBusy(true); setError(''); setNetwork('connecting');
    const epoch = generation.current;
    try {
      await waitForConnection(socket);
      if (epoch !== generation.current) return false;
      const player = name.trim() || (mode === 'create' ? 'Игрок 1' : 'Игрок 2');
      const reply = mode === 'create'
        ? await socket.timeout(10_000).emitWithAck('room:create', { name: player })
        : await socket.timeout(10_000).emitWithAck('room:join', { code, name: player });
      if (epoch !== generation.current) return false;
      if (!reply.ok) { setError(reply.message); return false; }
      if (!reply.view || !reply.token) throw new Error(failure);
      const next: SavedRoom = { code: reply.view.code, token: reply.token };
      credentials.current = next; storeRoom(next); rememberName(name);
      putRoomInUrl(next.code); setInvite(''); setView(reply.view); setNetwork('online'); return true;
    } catch { if (epoch === generation.current) { setNetwork(socket.connected ? 'online' : 'offline'); setError(failure); } return false; }
    finally { if (generation.current === epoch) { lock.current = false; setBusy(false); } }
  }

  async function send(action: GameAction) {
    const socket = socketRef.current;
    if (lock.current || !credentials.current) return false;
    if (!socket?.connected || restoring || network !== 'online') { setError('Пока нет связи. Дождись подключения.'); return false; }
    lock.current = true; setBusy(true); setError('');
    const epoch = generation.current;
    try {
      const reply = await socket.timeout(10_000).emitWithAck('game:action', action);
      if (generation.current !== epoch) return false;
      if (!reply.ok) { setError(reply.message); return false; }
      return true;
    } catch { if (generation.current === epoch) setError(failure); return false; }
    finally { if (epoch === generation.current) { lock.current = false; setBusy(false); } }
  }
  async function leave() {
    if (lock.current) return false;
    const socket = socketRef.current;
    if (!socket?.connected) { clearRoom(); return true; }
    lock.current = true; setBusy(true);
    try {
      const reply = await socket.timeout(6000).emitWithAck('room:leave', {});
      if (!reply.ok && !terminal.has(reply.code)) { setError(reply.message); return false; }
      clearRoom(); return true;
    } catch { setError('Не удалось подтвердить выход. Попробуй ещё раз.'); return false; }
    finally { lock.current = false; setBusy(false); }
  }
  function reconnect() {
    const socket = socketRef.current;
    if (!socket) return;
    if (socket.connected) socket.disconnect();
    setNetwork('connecting'); setRestoring(true); socket.connect();
  }
  return { view, network, restoring, invite, busy, error, setError, enter, send, leave, reconnect, clearRoom,
    hasSession: !!credentials.current };
}
export type RoomController = ReturnType<typeof useRoom>;
