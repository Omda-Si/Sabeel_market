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

  it('allows only the demo buyer phone with a fixed OTP in production console mode', async () => {
    env.isProd = true;
    env.demoAccountsEnabled = true;
    env.smsProvider = 'console';
    env.otpDevCode = '123456';

    for (const phone of ['+966500000001', '+966500000003', '+966500000004', '+966500000005']) {
      const blocked = await request(app).post('/api/v1/auth/otp/request').send({ phone });
      expect(blocked.status).toBe(400);
      expect(blocked.body.error.message).toBe('SMS sign-in not available yet');
      expect(blocked.body).not.toHaveProperty('demoCode');
    }

    const other = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ phone: '+966500000099' });
    expect(other.status).toBe(400);
    expect(other.body.error.message).toBe('SMS sign-in not available yet');

    const demo = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ phone: '+966500000002' });
    expect(demo.status).toBe(200);
    expect(demo.body).not.toHaveProperty('demoCode');

    const verified = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+966500000002', code: '123456' });
    expect(verified.status).toBe(200);
    expect(verified.body.user.roles).toEqual(['BUYER']);
    expect(verified.body.user.name).toBe('Demo buyer');
    expect(verified.body.user.phone).toBe('+966500000002');
  });

  it('isolates each production demo login so visitors do not share account data', async () => {
    env.isProd = true;
    env.demoAccountsEnabled = true;
    env.smsProvider = 'console';
    env.otpDevCode = '123456';

    await request(app).post('/api/v1/auth/otp/request').send({ phone: '+966500000002' });
    const first = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+966500000002', code: '123456' });
    expect(first.status).toBe(200);

    await request(app).post('/api/v1/auth/otp/request').send({ phone: '+966500000002' });
    const second = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+966500000002', code: '123456' });
    expect(second.status).toBe(200);
    expect(second.body.user.id).not.toBe(first.body.user.id);

    await request(app)
      .post('/api/v1/users/me/addresses')
      .set('Authorization', `Bearer ${first.body.accessToken}`)
      .send({
        recipientName: 'First Demo',
        phone: '+966500000002',
        city: 'Riyadh',
        street: 'Demo Street 1',
        isDefault: true,
      });

    const firstAddresses = await request(app)
      .get('/api/v1/users/me/addresses')
      .set('Authorization', `Bearer ${first.body.accessToken}`);
    const secondAddresses = await request(app)
      .get('/api/v1/users/me/addresses')
      .set('Authorization', `Bearer ${second.body.accessToken}`);

    expect(firstAddresses.status).toBe(200);
    expect(secondAddresses.status).toBe(200);
    expect(firstAddresses.body.data?.length || firstAddresses.body.length || 0).toBeGreaterThan(0);
    const secondList = secondAddresses.body.data || secondAddresses.body || [];
    expect(Array.isArray(secondList) ? secondList.length : 0).toBe(0);
  });

  it('blocks seller applications from the demo buyer', async () => {
    env.isProd = true;
    env.demoAccountsEnabled = true;
    env.smsProvider = 'console';
    env.otpDevCode = '123456';

    await request(app).post('/api/v1/auth/otp/request').send({ phone: '+966500000002' });
    const session = await request(app)
      .post('/api/v1/auth/otp/verify')
      .send({ phone: '+966500000002', code: '123456' });

    const apply = await request(app)
      .post('/api/v1/sellers/apply')
      .set('Authorization', `Bearer ${session.body.accessToken}`)
      .send({ type: 'FAMILY', nameAr: 'تجربة', nameEn: 'Demo shop' });
    expect(apply.status).toBe(403);
    expect(apply.body.error.message).toMatch(/demo buyer/i);
  });

  it('blocks every phone in production console mode when demo accounts are disabled', async () => {
    env.isProd = true;
    env.demoAccountsEnabled = false;
    env.smsProvider = 'console';
    env.otpDevCode = '123456';

    const response = await request(app)
      .post('/api/v1/auth/otp/request')
      .send({ phone: '+966500000002' });
    expect(response.status).toBe(400);
    expect(response.body.error.message).toBe('SMS sign-in not available yet');
  });
});
