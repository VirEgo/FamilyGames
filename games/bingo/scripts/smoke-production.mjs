import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, rmdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { io } from 'socket.io-client';

const root = fileURLToPath(new URL('../', import.meta.url));
const entry = path.join(root, 'dist-server', 'index.js');

// Start Node directly so cleanup targets this exact server on Windows and Unix,
// never an npm shell, process tree, or a port owned by another test.
function launch(t, cwd) {
  const child = spawn(process.execPath, [entry, '--require-client'], {
    cwd,
    env: { ...process.env, HOST: '127.0.0.1', PORT: '0' },
    windowsHide: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const done = once(child, 'close');
  let output = '';
  for (const stream of [child.stdout, child.stderr]) {
    stream.setEncoding('utf8').on('data', (chunk) => { output += chunk; });
  }
  t.after(async () => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await done;
  });
  return { child, done, output: () => output };
}

test('production serves the client, invite URL, API and a real Socket.IO room', { timeout: 15_000 }, async (t) => {
  const server = launch(t, root);
  const started = new Promise((resolve) => {
    server.child.stdout.on('data', () => {
      const match = server.output().match(/http:\/\/127\.0\.0\.1:(\d+)(?=\r?\n)/);
      if (match) resolve(match[0]);
    });
  });
  const base = await Promise.race([
    started,
    server.done.then(([code]) => { throw new Error('Production server exited (' + code + '): ' + server.output()); }),
  ]);
  const get = (pathname, accept) => {
    const url = new URL(pathname, base);
    assert.equal(url.origin, base, 'Smoke only requests assets served by this local process');
    return fetch(url, {
      headers: { Accept: accept }, signal: AbortSignal.timeout(4_000), redirect: 'error',
    });
  };
  const health = await get('/api/health', 'application/json');
  assert.equal(health.status, 200);
  assert.equal((await health.json()).ok, true);

  const socket = io(base, { autoConnect: false, reconnection: false, transports: ['websocket'] });
  t.after(() => socket.disconnect());
  await new Promise((resolve, reject) => {
    socket.once('connect', resolve).once('connect_error', reject);
    socket.connect();
  });
  const room = await socket.timeout(4_000).emitWithAck('room:create', { name: 'Smoke' });
  assert.equal(room.ok, true);
  assert.match(room.room.code, /^[A-Z2-9]{5}$/);

  const home = await get('/', 'text/html');
  assert.equal(home.status, 200);
  const html = await home.text();
  const invite = await get('/room/' + room.room.code, 'text/html');
  assert.equal(invite.status, 200);
  assert.equal(await invite.text(), html);

  const script = html.match(/<script\b[^>]*\bsrc="([^"]+)"/i)?.[1];
  assert.ok(script, 'No client entry script in built HTML');
  const js = await get(script, '*/*');
  assert.equal(js.status, 200);
  assert.match(js.headers.get('content-type') ?? '', /javascript/);
  assert.ok((await js.arrayBuffer()).byteLength > 0);
  assert.equal((await get('/assets/nonexistent-smoke.js', '*/*')).status, 404);
  assert.equal((await get('/api/nonexistent-smoke', '*/*')).status, 404);
});

test('production rejects a missing client build', { timeout: 10_000 }, async (t) => {
  const cwd = await mkdtemp(path.join(tmpdir(), 'bingo-no-client-'));
  const server = launch(t, cwd);
  t.after(() => rmdir(cwd));
  const [code] = await server.done;
  assert.notEqual(code, 0);
  assert.match(server.output(), /dist[\\/]index\.html/);
});
