import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../../config/env.js';
import { randomToken } from '../../lib/crypto.js';

export const localStorageProvider = {
  name: 'local',
  async createUpload({ filename, contentType, folder = 'misc' }) {
    const ext = path.extname(filename || '').slice(0, 8);
    const key = `${folder}/${Date.now()}-${randomToken(6)}${ext}`;
    await fs.mkdir(path.join(env.storageLocalDir, folder), { recursive: true });
    return {
      key,
      method: 'PUT',
      uploadUrl: `http://localhost:${env.port}/api/v1/uploads/local/${encodeURIComponent(key)}`,
      publicUrl: `${env.storagePublicBaseUrl}/${key}`,
      headers: { 'Content-Type': contentType || 'application/octet-stream' },
    };
  },
  async saveLocal(key, buffer) {
    const dest = path.join(env.storageLocalDir, key);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, buffer);
    return dest;
  },
};
