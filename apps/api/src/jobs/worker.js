import { Worker } from 'bullmq';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { prisma } from '../lib/db.js';
import { getConnection } from './queue.js';

async function handleNotification(job) {
  logger.info({ job: job.name, data: job.data }, 'notification job');
  if (job.name === 'order.paid') {
    const order = await prisma.order.findUnique({
      where: { id: job.data.orderId },
      include: { buyer: true },
    });
    logger.info(
      { phone: order?.buyer.phone, orderId: job.data.orderId },
      'would send WhatsApp/SMS order update',
    );
  }
}

async function handlePayout(job) {
  logger.info({ job: job.name, data: job.data }, 'payout job recorded');
}

async function main() {
  const connection = getConnection();
  if (!connection) {
    logger.error('REDIS_URL is required to run the worker');
    process.exit(1);
  }

  new Worker('notifications', handleNotification, { connection });
  new Worker('payouts', handlePayout, { connection });
  logger.info({ redis: env.redisUrl }, 'Sabeel worker started');
}

main().catch((error) => {
  logger.error({ err: error }, 'worker failed');
  process.exit(1);
});
