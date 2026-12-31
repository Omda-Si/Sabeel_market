import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';
import { randomToken } from '../../lib/crypto.js';
import { badRequest } from '../../lib/errors.js';

const ALLOWED_UPLOADS = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function resolveStoragePath(key) {
  const root = path.resolve(env.storageLocalDir);
  const dest = path.resolve(root, key);
  if (dest !== root && !dest.startsWith(`${root}${path.sep}`)) {
    throw badRequest('Invalid storage key');
  }
  return dest;
}

export function assertImageUpload({ contentType, filename }) {
  const ext = ALLOWED_UPLOADS[contentType];
  if (!ext) {
    throw badRequest('Only JPEG, PNG, and WebP images can be uploaded');
  }
  const incoming = path.extname(filename || '').toLowerCase();
  if (incoming && !['.jpg', '.jpeg', '.png', '.webp'].includes(incoming)) {
    throw badRequest('Only JPEG, PNG, and WebP images can be uploaded');
  }
  return ext;
}

export const localStorageProvider = {
  name: 'local',
  async createUpload({ filename, contentType, folder = 'misc' }) {
    const ext = assertImageUpload({ filename, contentType });
    const key = `${folder}/${Date.now()}-${randomToken(6)}${ext}`;
    await fs.mkdir(path.join(env.storageLocalDir, folder), { recursive: true });
    return {
      key,
      method: 'PUT',
      uploadUrl: `/api/v1/uploads/local/${encodeURIComponent(key)}`,
      publicUrl: `${env.storagePublicBaseUrl}/${key}`,
      headers: { 'Content-Type': contentType },
    };
  },
  async saveLocal(key, buffer) {
    const dest = resolveStoragePath(key);
    const ext = path.extname(key).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext)) {
      throw badRequest('Only JPEG, PNG, and WebP images can be uploaded');
    }
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, buffer);
    return dest;
  },
};
