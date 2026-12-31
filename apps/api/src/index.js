import { prepareRuntime } from './bootstrap.js';

await prepareRuntime();

const { env } = await import('./config/env.js');
const { logger } = await import('./lib/logger.js');
const { prisma } = await import('./lib/db.js');
const { createApp } = await import('./app.js');

const app = createApp();
const host = process.env.API_HOST || '127.0.0.1';

const server = app.listen(env.port, host, () => {
  logger.info({ port: env.port, host }, 'Sabeel API listening');
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
