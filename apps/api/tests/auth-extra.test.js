import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/db.js';
import { sha256 } from '../src/lib/crypto.js';
import { app, login, resetDb } from './helpers.js';

describe('auth validation, expiry, logout, and rate limits', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('rejects invalid phones and malformed OTP payloads', async () => {
    const badPhone = await request(app).post('/api/v1/auth/otp/request').send({ phone: '123' });
    expect(badPhone.status).toBe(400);

    const badCode = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+966500000002', code: '12' });
    expect(badCode.status).toBe(400);
  });

  it('rejects an expired OTP', async () => {
    const phone = '+966500000077';
    await prisma.otpChallenge.create({
      data: {
        phone,
        codeHash: sha256(`${phone}:123456`),
        expiresAt: new Date(Date.now() - 1000),
      },
    });
    const response = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ phone, code: '123456' });
    expect(response.status).toBe(401);
  });

  it('logs out and refuses the revoked refresh token', async () => {
    const session = await login(request(app), '+966500000066');
    const logout = await request(app)
      .post('/api/v1/auth/logout')
      .send({ refreshToken: session.refreshToken });
    expect(logout.status).toBe(200);
    const refresh = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: session.refreshToken });
    expect(refresh.status).toBe(401);
  });

  it('requires a bearer token for /auth/me', async () => {
    const response = await request(app).get('/api/v1/auth/me');
    expect(response.status).toBe(401);
  });
});
