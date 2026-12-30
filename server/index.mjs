import { createFamilyServer } from './app.mjs';
const port = Number(process.env.PORT ?? '3000');
if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('PORT must be an integer from 0 to 65535.');
const host = process.env.HOST || (process.env.NODE_ENV === 'production' ? '0.0.0.0' : '127.0.0.1');
const family = await createFamilyServer();
family.httpServer.listen({host, port}, () => {
  const address = family.httpServer.address();
  console.log(`Family Games listening on http://${host}:${address.port}`);
});
let closing = false;
async function shutdown() {
  if (closing) return;
  closing = true;
  await family.close();
}
process.once('SIGINT', shutdown);
process.once('SIGTERM', shutdown);
