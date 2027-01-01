import { prisma } from './db.js';
import { badRequest, forbidden } from './errors.js';

export function isPublicMediaKey(storageKey) {
  return typeof storageKey === 'string' && storageKey.startsWith('/media/');
}

export async function assertOwnedStorageKey(userId, storageKey, { folders } = {}) {
  if (!storageKey || typeof storageKey !== 'string') {
    throw badRequest('A storage key is required');
  }
  if (isPublicMediaKey(storageKey)) return;
  if (storageKey.includes('..') || storageKey.startsWith('/') || storageKey.includes('\\')) {
    throw badRequest('Invalid storage key');
  }
  const grant = await prisma.uploadGrant.findUnique({ where: { key: storageKey } });
  if (!grant || grant.userId !== userId) {
    throw forbidden('This upload does not belong to the current user');
  }
  if (folders && !folders.includes(grant.folder)) {
    throw badRequest('This upload cannot be used here');
  }
}

export async function assertOwnedStorageKeys(userId, storageKeys, options) {
  for (const storageKey of storageKeys || []) {
    await assertOwnedStorageKey(userId, storageKey, options);
  }
}
