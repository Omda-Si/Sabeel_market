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

const EXT_TO_MIME = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

export function detectImageMagic(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }

  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }

  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return { mime: 'image/webp', ext: '.webp' };
  }

  return null;
}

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

export function contentTypeForUploadKey(key) {
  const ext = path.extname(key || '').toLowerCase();
  return EXT_TO_MIME[ext] || null;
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
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw badRequest('Image data is required');
    }
    if (buffer.length > env.maxUploadBytes) {
      throw badRequest('Image must be 5MB or smaller');
    }

    const detected = detectImageMagic(buffer);
    if (!detected) {
      throw badRequest('Only JPEG, PNG, and WebP images can be uploaded');
    }

    const folder = path.posix.dirname(key).replace(/\\/g, '/');
    if (!folder || folder === '.') {
      throw badRequest('Invalid storage key');
    }
    const base = path.posix.basename(key, path.posix.extname(key));
    const finalKey = `${folder}/${base}${detected.ext}`;
    const dest = resolveStoragePath(finalKey);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, buffer);
    return { key: finalKey, mime: detected.mime, path: dest };
  },
};
