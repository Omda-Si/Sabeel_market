import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/db.js';
import { app, login, resetDb } from './helpers.js';

describe('auth', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('logs in with phone OTP and returns the current user', async () => {
    const session = await login(request(app), '0500000002');
    expect(session.accessToken).toBeTruthy();
    expect(session.user.phone).toBe('+966500000002');
    expect(session.user.roles).toContain('BUYER');

    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.user.phone).toBe('+966500000002');
  });

  it('rejects an invalid OTP', async () => {
    await request(app).post('/api/v1/auth/otp/request').send({ phone: '+966500000009' });
    const response = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+966500000009', code: '000000' });
    expect(response.status).toBe(401);
  });

  it('rotates refresh tokens', async () => {
    const session = await login(request(app), '+966500000008');
    const refreshed = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: session.refreshToken });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.accessToken).toBeTruthy();

    const reused = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: session.refreshToken });
    expect(reused.status).toBe(401);
  });
});
