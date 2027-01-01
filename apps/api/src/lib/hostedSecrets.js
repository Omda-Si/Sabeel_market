import crypto from 'node:crypto';
import { PrismaClient } from '@prisma/client';

function randomSecret() {
  return crypto.randomBytes(48).toString('hex');
}

async function getOrCreateSecret(prisma, key) {
  const existing = await prisma.appSecret.findUnique({ where: { key } });
  if (existing?.value) return existing.value;
  const value = randomSecret();
  const saved = await prisma.appSecret.upsert({
    where: { key },
    update: {},
    create: { key, value },
  });
  return saved.value;
}

export async function ensureJwtSecrets() {
  const needsJwt = !process.env.JWT_ACCESS_SECRET || !process.env.JWT_REFRESH_SECRET;
  const needsWebhook = !process.env.MOYASAR_WEBHOOK_SECRET;
  if (!needsJwt && !needsWebhook) return;

  const prisma = new PrismaClient();
  try {
    if (!process.env.JWT_ACCESS_SECRET) {
      process.env.JWT_ACCESS_SECRET = await getOrCreateSecret(prisma, 'JWT_ACCESS_SECRET');
    }
    if (!process.env.JWT_REFRESH_SECRET) {
      process.env.JWT_REFRESH_SECRET = await getOrCreateSecret(prisma, 'JWT_REFRESH_SECRET');
    }
    if (!process.env.MOYASAR_WEBHOOK_SECRET) {
      process.env.MOYASAR_WEBHOOK_SECRET = await getOrCreateSecret(
        prisma,
        'MOYASAR_WEBHOOK_SECRET',
      );
    }
  } finally {
    await prisma.$disconnect();
  }
}
