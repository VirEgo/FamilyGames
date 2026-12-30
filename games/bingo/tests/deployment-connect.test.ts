import { afterEach, describe, expect, it, vi } from 'vitest';
import { waitForGameConnection } from '../src/lib/connectWait';

function transport() {
  const handlers = new Set<() => void>();
  return {
    handlers, connected: false,
    on(_event: 'connect', listener: () => void) { handlers.add(listener); },
    off(_event: 'connect', listener: () => void) { handlers.delete(listener); },
    connect: vi.fn(),
    wake() { this.connected = true; [...handlers].forEach((fn) => fn()); },
  };
}

describe('room creation during hosted server startup', () => {
  afterEach(() => vi.useRealTimers());

  it('does not send a create before a delayed handshake, then submits once', async () => {
    vi.useFakeTimers();
    const socket = transport();
    const create = vi.fn();
    const request = waitForGameConnection(socket, new AbortController().signal, 75_000).then(create);
    await vi.advanceTimersByTimeAsync(59_000);
    expect(create).not.toHaveBeenCalled();
    socket.wake();
    await request;
    socket.wake();
    expect(create).toHaveBeenCalledTimes(1);
    expect(socket.handlers.size).toBe(0);
  });

  it('forgets pending creation when its page unmounts', async () => {
    const socket = transport();
    const ctrl = new AbortController();
    const create = vi.fn();
    const request = waitForGameConnection(socket, ctrl.signal).then(create);
    ctrl.abort();
    await expect(request).rejects.toMatchObject({ name: 'AbortError' });
    socket.wake();
    expect(create).not.toHaveBeenCalled();
    expect(socket.handlers.size).toBe(0);
  });

  it('stops waiting at the deadline and does not send on a later handshake', async () => {
    vi.useFakeTimers();
    const socket = transport();
    const create = vi.fn();
    const checked = expect(waitForGameConnection(socket, new AbortController().signal, 75_000).then(create))
      .rejects.toThrow('timed out');
    await vi.advanceTimersByTimeAsync(75_001);
    await checked;
    socket.wake();
    expect(create).not.toHaveBeenCalled();
    expect(socket.handlers.size).toBe(0);
  });
});
