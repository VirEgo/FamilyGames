import { createGameServer } from './app';
import { configuredOrigins } from './origins';

const rawPort = process.env.PORT ?? '3001';
const port = Number(rawPort);
if (!/^\d+$/.test(rawPort) || !Number.isInteger(port) || port > 65535) {
  throw new Error('PORT должен быть целым числом от 0 до 65535.');
}
const host = process.env.HOST || undefined;
const game = createGameServer({
  requireClient: process.argv.includes('--require-client'),
  allowedOrigins: configuredOrigins(process.env.ALLOWED_ORIGINS, process.env.RENDER_EXTERNAL_URL),
});

game.httpServer.listen({ port, host }, () => {
  const address = game.httpServer.address();
  if (!address || typeof address === 'string') throw new Error('Не удалось получить порт сервера.');
  const hostname = host?.includes(':') ? '[' + host + ']' : (host ?? 'localhost');
  console.log(`Тихое бинго: сервер запущен на http://${hostname}:${address.port}`);
});

let closing = false;
async function shutdown(signal: string): Promise<void> {
  if (closing) return;
  closing = true;
  console.log(`\n${signal}: закрываем сервер…`);
  await game.close();
  process.exit(0);
}

process.once('SIGINT', () => void shutdown('SIGINT'));
process.once('SIGTERM', () => void shutdown('SIGTERM'));
