import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../src/config/env.js';
import { prisma } from '../src/lib/db.js';
import { app, resetDb } from './helpers.js';

describe('auth OTP production safeguards', () => {
  const snapshot = {
    isProd: env.isProd,
    demoAccountsEnabled: env.demoAccountsEnabled,
    smsProvider: env.smsProvider,
    otpDevCode: env.otpDevCode,
  };

  beforeEach(async () => {
    await resetDb();
    Object.assign(env, snapshot);
  });

  afterAll(async () => {
    Object.assign(env, snapshot);
    await prisma.$disconnect();
  });

  it('never returns demoCode and blocks non-demo phones when console SMS is used in production', async () => {
    env.isProd = true;
    env.demoAccountsEnabled = true;
    env.smsProvider = 'console';
    env.otpDevCode = '123456';

    const blocked = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ phone: '+966500000099' });
    expect(blocked.status).toBe(400);
    expect(blocked.body.error.message).toBe('SMS sign-in not available yet');
    expect(blocked.body.demoCode).toBeUndefined();
    expect(blocked.body.error).not.toHaveProperty('demoCode');

    const demo = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ phone: '+966500000002' });
    expect(demo.status).toBe(200);
    expect(demo.body.demoCode).toBeUndefined();
    expect(demo.body).not.toHaveProperty('demoCode');
    expect(demo.body.phone).toBe('+966500000002');

    const verified = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+966500000002', code: '123456' });
    expect(verified.status).toBe(200);
    expect(verified.body.accessToken).toBeTruthy();
  });

  it('blocks every phone in production console mode when demo accounts are disabled', async () => {
    env.isProd = true;
    env.demoAccountsEnabled = false;
    env.smsProvider = 'console';
    env.otpDevCode = '123456';

    const response = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ phone: '+966500000001' });
    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('SMS sign-in not available yet');
    expect(response.body).not.toHaveProperty('demoCode');
  });
});
