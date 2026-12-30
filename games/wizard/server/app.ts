import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import express from 'express';
import { Server } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '../shared/protocol';
import { acceptsOrigin, trustedOrigins } from './guards';
import { registerWizardRooms, type InterServerEvents, type SocketData, type WizardRoomOptions } from './rooms';

export interface GameServerOptions extends WizardRoomOptions {
  allowedOrigins?: string;
  renderExternalUrl?: string;
  clientDir?: string;
  requireClient?: boolean;
}

/** Compose a standalone app; listen() lives exclusively in index.ts. */
export function createGameServer(options: GameServerOptions = {}) {
  const origins = trustedOrigins(options.allowedOrigins, options.renderExternalUrl);
  const dir = path.resolve(options.clientDir ?? 'dist');
  const index = path.join(dir, 'index.html');
  if (options.requireClient && !existsSync(index)) {
    throw new Error('Сначала соберите приложение: npm run build.');
  }
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => { res.set('X-Content-Type-Options', 'nosniff'); next(); });
  const httpServer = createServer(app);
  const io = new Server<ClientToServerEvents, ServerToClientEvents, InterServerEvents, SocketData>(httpServer, {
    serveClient: false, maxHttpBufferSize: 16 * 1024, perMessageDeflate: false,
    cors: { origin: [...origins], methods: ['GET','POST'] },
    allowRequest: (req, cb) => cb(null, acceptsOrigin(req, origins)),
  });

  const closeRooms = registerWizardRooms(io.of('/'), options);
  app.get('/api/health', (_req, res) => res.set('Cache-Control', 'no-store').json({ ok: true }));
  if (existsSync(index)) {
    app.use('/assets', express.static(path.join(dir, 'assets'), { maxAge: '1y', immutable: true, index: false }));
    app.use(express.static(dir, { index: false, maxAge: 0 }));
    app.get(/^(?!\/(?:api|assets|socket\.io)(?:\/|$)).*/, (req, res, next) => {
      if (path.extname(req.path) || !req.accepts('html')) return next();
      return res.set('Cache-Control', 'no-cache').sendFile(index);
    });
  }
  async function close() {
    closeRooms();
    await new Promise<void>(resolve => io.close(() => resolve()));
  }
  return { app, httpServer, io, close };
}
