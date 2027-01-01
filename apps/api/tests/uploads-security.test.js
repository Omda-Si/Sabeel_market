import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../src/config/env.js';
import { prisma } from '../src/lib/db.js';
import { detectImageMagic } from '../src/providers/storage/local.js';
import { app, login, resetDb } from './helpers.js';

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);
const JPEG = Buffer.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0xff, 0xd9,
]);
const WEBP = Buffer.from([
  0x52, 0x49, 0x46, 0x46, 0x1a, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
]);

describe('upload security', () => {
  let storageDir;
  const previousStorageDir = env.storageLocalDir;

  beforeEach(async () => {
    await resetDb();
    storageDir = await fs.mkdtemp(path.join(os.tmpdir(), 'sabeel-uploads-'));
    env.storageLocalDir = storageDir;
  });

  afterAll(async () => {
    env.storageLocalDir = previousStorageDir;
    await prisma.$disconnect();
  });

  it('detects image types from magic bytes only', () => {
    expect(detectImageMagic(PNG)).toEqual({ mime: 'image/png', ext: '.png' });
    expect(detectImageMagic(JPEG)).toEqual({ mime: 'image/jpeg', ext: '.jpg' });
    expect(detectImageMagic(WEBP)).toEqual({ mime: 'image/webp', ext: '.webp' });
    expect(detectImageMagic(Buffer.from('<html>alert(1)</html>'))).toBeNull();
    expect(
      detectImageMagic(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')),
    ).toBeNull();
  });

  it('rejects HTML disguised as a PNG upload and accepts a real PNG', async () => {
    const session = await login(request(app), '+966500000002');

    const signedHtml = await request(app)
      .post('/api/v1/uploads/sign')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({ filename: 'note.png', contentType: 'image/png', folder: 'products' });
    expect(signedHtml.status).toBe(200);

    const htmlPut = await request(app)
      .put(`/api/v1/uploads/local/${encodeURIComponent(signedHtml.body.key)}`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .set('Content-Type', 'image/png')
      .send(Buffer.from('<!doctype html><script>alert(1)</script>'));
    expect(htmlPut.status).toBe(400);
    expect(htmlPut.body.error.message).toMatch(/JPEG, PNG, and WebP/i);

    const signedPng = await request(app)
      .post('/api/v1/uploads/sign')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({ filename: 'pixel.png', contentType: 'image/png', folder: 'products' });
    expect(signedPng.status).toBe(200);

    const pngPut = await request(app)
      .put(`/api/v1/uploads/local/${encodeURIComponent(signedPng.body.key)}`)
      .set('Authorization', `Bearer ${session.accessToken}`)
      .set('Content-Type', 'image/png')
      .send(PNG);
    expect(pngPut.status).toBe(200);
    expect(pngPut.body.key.endsWith('.png')).toBe(true);

    const served = await request(app).get(`/uploads/${pngPut.body.key}`);
    expect(served.status).toBe(200);
    expect(served.headers['content-type']).toMatch(/image\/png/);
    expect(served.headers['x-content-type-options']).toBe('nosniff');
    expect(served.headers['content-security-policy']).toBe("default-src 'none'");
  });

  it('rejects uploads over the size cap', async () => {
    const session = await login(request(app), '+966500000002');
    const signed = await request(app)
      .post('/api/v1/uploads/sign')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .send({ filename: 'big.png', contentType: 'image/png', folder: 'misc' });

    const previousMax = env.maxUploadBytes;
    env.maxUploadBytes = 32;
    try {
      const oversized = Buffer.concat([PNG, Buffer.alloc(64, 1)]);
      const response = await request(app)
        .put(`/api/v1/uploads/local/${encodeURIComponent(signed.body.key)}`)
        .set('Authorization', `Bearer ${session.accessToken}`)
        .set('Content-Type', 'image/png')
        .send(oversized);
      expect(response.status).toBe(400);
      expect(response.body.error.message).toMatch(/5MB/i);
    } finally {
      env.maxUploadBytes = previousMax;
    }
  });
});
