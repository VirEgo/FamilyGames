import { createGameServer } from './app';

const raw = process.env.PORT ?? '3003';
const port = Number(raw);
if (!/^\d+$/.test(raw) || !Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Некорректный PORT.');
const production = process.argv.includes('--require-client');
const host = process.env.HOST || (production ? '0.0.0.0' : '127.0.0.1');
const game = createGameServer({
  requireClient: production,
  allowedOrigins: process.env.ALLOWED_ORIGINS,
  renderExternalUrl: process.env.RENDER_EXTERNAL_URL,
});
game.httpServer.listen({ port, host }, () => {
  const address = game.httpServer.address();
  console.log('Угадай персонажа: http://' + (host === '0.0.0.0' ? 'localhost' : host) + ':' +
    (address && typeof address !== 'string' ? address.port : port));
});
let closing = false;
function shutdown() {
  if (closing) return;
  closing = true;
  void game.close().then(() => process.exit(0), () => process.exit(1));
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
