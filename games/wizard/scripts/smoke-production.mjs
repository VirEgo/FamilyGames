import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
test('production build: index, bundled assets, health and Socket.IO endpoint work', {timeout: 20000}, async t => {
  const child = spawn(process.execPath, ['dist-server/index.js', '--require-client'], {
    cwd: root, env: {...process.env, HOST:'127.0.0.1', PORT:'0', ALLOWED_ORIGINS:'', RENDER_EXTERNAL_URL:''},
    stdio:['ignore','pipe','pipe'], windowsHide: true
  });
  const exiting = once(child, 'exit');
  let logs = '';
  let server = '';
  t.after(async () => { if (child.exitCode === null && !child.killed) child.kill(); await exiting; });
  child.stderr.setEncoding('utf8').on('data', chunk => { logs += chunk; });
  const ready = new Promise((resolve,reject) => {
    const timer = setTimeout(() => reject(new Error('Server did not start: ' + logs)), 12_000);
    child.once('error', error => { clearTimeout(timer); reject(error); });
    child.once('exit', code => { clearTimeout(timer); reject(new Error('Server exited: ' + code + ' ' + logs)); });
    child.stdout.setEncoding('utf8').on('data', chunk => {
      logs += chunk;
      const match = logs.match(/http:\/\/127\.0\.0\.1:(\d+)/);
      if (match) { server = match[0]; clearTimeout(timer); resolve(); }
    });
  });
  await ready;
  const health = await fetch(server + '/api/health');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), {ok:true});
  const response = await fetch(server + '/');
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.match(html, /Угадай волшебника/);
  const asset = html.match(/<script[^>]+src="([^"]+\.js)"[^>]*>/)?.[1];
  assert.ok(asset);
  const scriptResponse = await fetch(new URL(asset, server+'/'));
  assert.equal(scriptResponse.status, 200);
  assert.match(scriptResponse.headers.get('content-type'), /javascript/);
  const handshake = await fetch(server + '/socket.io/?EIO=4&transport=polling');
  assert.equal(handshake.status, 200);
  assert.match(await handshake.text(), /^0\{/);
  const missing = await fetch(server + '/assets/not-a-real-asset.webp');
  assert.equal(missing.status, 404);
});
