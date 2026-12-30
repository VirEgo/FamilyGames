import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';
import express from 'express';

const root = fileURLToPath(new URL('../', import.meta.url));
const require = createRequire(import.meta.url);
const gameRoot = name => path.join(root, 'games', name);

function origin(value) {
  const url = new URL(value.trim());
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password ||
      url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Allowed origins must be exact http(s) origins without a path.');
  }
  return url.origin;
}
export function configuredOrigins({ ALLOWED_ORIGINS = '', RENDER_EXTERNAL_URL = '' } = process.env) {
  const values = [...ALLOWED_ORIGINS.split(','), RENDER_EXTERNAL_URL].filter(value => value.trim());
  return [...new Set(values.map(origin))].join(',');
}

function serveAssets(dir) {
  return express.static(dir, {
    index: false, redirect: false, dotfiles: 'deny', maxAge: '1h',
    setHeaders(response, filename) {
      if (/\.(?:html)$/i.test(filename)) response.setHeader('Cache-Control', 'no-cache');
      else if (/(?:[-.])[A-Z0-9]{8,}\.(?:js|css)$/i.test(filename)) response.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
    }
  });
}

function sendIndex(res, directory) {
  res.setHeader('Cache-Control','no-cache');
  res.sendFile(path.join(directory, 'index.html'));
}

function rejectUpgrade(socket, status = 404, label = 'Not Found') {
  socket.on('error', () => {});
  socket.end(`HTTP/1.1 ${status} ${label}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

// Only exact paths reach a transport. Engine.IO's public handleRequest and
// handleUpgrade APIs use the real IncomingMessage/ServerResponse/socket, so no
// reverse proxy, forwarded-header trust, or additional listeners/ports.
const socketPath = name => '/' + name + '/socket.io/';
const pathOnly = url => url?.split('?', 1)[0] || '';

export async function createFamilyServer({
  production = process.env.NODE_ENV === 'production',
  allowedOrigins = configuredOrigins(),
  bingoOptions = {},
  wizardOptions = {},
  battleshipOptions = {}
} = {}) {
  const bingoDir = gameRoot('bingo');
  const battleshipDir = gameRoot('battleship');
  const battleWeb = path.join(battleshipDir, 'dist', 'battleship', 'browser');
  const hub = path.join(root, 'public');
  const wizardDir = gameRoot('wizard');
  const wizardFactoryPath = path.join(wizardDir, 'dist-family-server', 'app.js');
  if (!existsSync(wizardFactoryPath)) throw new Error('Wizard is not built. Run npm run setup and npm run build.');
  for (const dir of [hub, path.join(bingoDir, 'dist'), battleWeb, path.join(wizardDir, 'dist')]) {
    if (!existsSync(path.join(dir, 'index.html'))) throw new Error('Missing built site: ' + dir);
  }
  const origins = [...new Set(allowedOrigins.split(',').filter(value => value.trim()).map(origin))];
  if (production && !origins.length) throw new Error('Production requires RENDER_EXTERNAL_URL or ALLOWED_ORIGINS.');
  // Bingo deliberately rejects public HTTP cross-origin configuration. On a LAN
  // the browser is same-origin (real Host/Origin), so it needs no HTTP LAN entry
  // in Bingo's cross-origin list. Keep that stricter original validation intact.
  const bingoOrigins = origins.filter(value => {
    const url = new URL(value);
    return url.protocol === 'https:' || ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  }).join(',');
  const { createGameServer: createBingo } = await import('../games/bingo/dist-family-server/app.js');
  const { createServer: createBattle } = require('../games/battleship/server/index.js');
  const bingo = createBingo({ ...bingoOptions, clientDir: path.join(bingoDir, 'dist'), requireClient: true, allowedOrigins: bingoOrigins });
  let wizard = null;
  let battle;
  try {
    const { createGameServer } = await import('../games/wizard/dist-family-server/app.js');
    wizard = createGameServer({ ...wizardOptions, clientDir: path.join(wizardDir, 'dist'), requireClient: true, allowedOrigins: origins.join(',') });
    battle = createBattle({
      ...battleshipOptions, noServer: true, path: '/battleship/socket', production,
      allowedOrigins: origins.join(','), heartbeatMs: battleshipOptions.heartbeatMs ?? 30_000
    });
  } catch (error) {
    await Promise.allSettled([bingo.close(), wizard?.close()]);
    throw error;
  }

  const app = express();
  app.disable('x-powered-by');
  const engines = new Map([[socketPath('bingo'), bingo.io.engine], [socketPath('wizard'), wizard.io.engine]]);
  const names = ['bingo', 'battleship', 'wizard'];

  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const pathname = pathOnly(req.url);
    const engine = engines.get(pathname);
    if (engine) {
      engine.handleRequest(req, res);
      return;
    }
    if (pathname === '/battleship/socket' || /^\/(?:bingo|wizard)\/socket\.io(?:\/|$)/.test(pathname)) {
      res.status(404).json({ ok: false });
      return;
    }
    if (names.some(name => pathname === '/' + name)) {
      const query = req.url.slice(pathname.length);
      res.redirect(308, pathname + '/' + query);
      return;
    }
    next();
  });

  app.get('/health', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json({ ok: true, games: names });
  });
  app.use('/bingo', bingo.app);
  app.use('/wizard', wizard.app);
  app.get('/battleship/health', (_req, res) => res.json({ ok: true }));
  app.use('/battleship', serveAssets(battleWeb));
  app.get(/^\/battleship\/(?:game\/[a-z\d]{6}\/?)?$/i, (_req, res) => sendIndex(res, battleWeb));
  app.use(serveAssets(hub));
  app.get('/', (_req, res) => sendIndex(res, hub));
  app.use((_req, res) => res.status(404).json({ ok: false }));

  const httpServer = createServer(app);
  httpServer.on('upgrade', (req, socket, head) => {
    const pathname = pathOnly(req.url);
    const engine = engines.get(pathname);
    if (engine) return engine.handleUpgrade(req, socket, head);
    if (pathname === '/battleship/socket') {
      return battle.handleUpgrade(req, socket, head, ws => battle.emit('connection', ws, req));
    }
    rejectUpgrade(socket);
  });
  let closing;
  const close = () => closing ??= (async () => {
    for (const client of battle.clients) client.terminate();
    await Promise.allSettled([bingo.close(), wizard?.close(), new Promise(resolve => battle.close(resolve))]);
    await new Promise(resolve => httpServer.close(resolve));
  })();
  return { app, httpServer, bingo, battle, wizard, close };
}
