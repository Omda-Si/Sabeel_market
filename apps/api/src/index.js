import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/db.js';
import { createApp } from './app.js';

const app = createApp();

const server = app.listen(env.port, () => {
  logger.info({ port: env.port }, 'Sabeel API listening');
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
