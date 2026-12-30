import { initialConnectionMs } from './deployment';

interface Connection {
  connected: boolean;
  on(event: 'connect', listener: () => void): unknown;
  off(event: 'connect', listener: () => void): unknown;
  connect(): unknown;
}

// Subscribe to the transport only. The caller sends one create command after
// readiness; no room:create packet is buffered/replayed during a cold start.
export function waitForGameConnection(socket: Connection, signal: AbortSignal, timeoutMs = initialConnectionMs): Promise<void> {
  if (signal.aborted) return Promise.reject(signal.reason);
  if (socket.connected) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer);
      socket.off('connect', connected);
      signal.removeEventListener('abort', aborted);
    };
    const connected = () => { cleanup(); resolve(); };
    const aborted = () => { cleanup(); reject(signal.reason); };
    const timer = setTimeout(() => { cleanup(); reject(new Error('Connection timed out')); }, timeoutMs);
    signal.addEventListener('abort', aborted, { once: true });
    socket.on('connect', connected);
    try { socket.connect(); } catch (error) { cleanup(); reject(error); }
  });
}
