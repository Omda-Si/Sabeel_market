import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';
import { randomToken } from '../../lib/crypto.js';
import { badRequest } from '../../lib/errors.js';

function resolveStoragePath(key) {
  const root = path.resolve(env.storageLocalDir);
  const dest = path.resolve(root, key);
  if (dest !== root && !dest.startsWith(`${root}${path.sep}`)) {
    throw badRequest('Invalid storage key');
  }
  return dest;
}

export const localStorageProvider = {
  name: 'local',
  async createUpload({ filename, contentType, folder = 'misc' }) {
    const ext = path.extname(filename || '').slice(0, 8);
    const key = `${folder}/${Date.now()}-${randomToken(6)}${ext}`;
    await fs.mkdir(path.join(env.storageLocalDir, folder), { recursive: true });
    return {
      key,
      method: 'PUT',
      uploadUrl: `/api/v1/uploads/local/${encodeURIComponent(key)}`,
      publicUrl: `${env.storagePublicBaseUrl}/${key}`,
      headers: { 'Content-Type': contentType || 'application/octet-stream' },
    };
  },
  async saveLocal(key, buffer) {
    const dest = resolveStoragePath(key);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, buffer);
    return dest;
  },
};
