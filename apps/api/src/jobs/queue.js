import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';

let connection;
let queues = {};

function getConnection() {
  if (!env.redisUrl) return null;
  if (!connection) {
    connection = new IORedis(env.redisUrl, { maxRetriesPerRequest: null });
  }
  return connection;
}

export function getQueue(name) {
  const redis = getConnection();
  if (!redis) return null;
  if (!queues[name]) {
    queues[name] = new Queue(name, { connection: redis });
  }
  return queues[name];
}

export async function enqueue(name, jobName, data) {
  const queue = getQueue(name);
  if (!queue) {
    logger.info(
      { name, jobName, data },
      'Redis unavailable; job skipped (inline handlers run in request path)',
    );
    return { queued: false };
  }
  await queue.add(jobName, data, { attempts: 5, backoff: { type: 'exponential', delay: 2000 } });
  return { queued: true };
}

export { getConnection };
