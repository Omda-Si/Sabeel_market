import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/db.js';
import { resetDb } from './helpers.js';

describe('OTP rate limiting', () => {
  let limitedApp;

  beforeAll(async () => {
    process.env.RATE_LIMIT_ENABLED = 'true';
    const { createApp } = await import('../src/app.js');
    limitedApp = createApp();
  });

  afterAll(async () => {
    process.env.RATE_LIMIT_ENABLED = 'false';
    await prisma.$disconnect();
  });

  it('blocks a sixth OTP request from the same client', async () => {
    await resetDb();
    const agent = request(limitedApp);
    for (let i = 0; i < 5; i += 1) {
      const response = await agent
        .post('/api/v1/auth/otp/request')
        .send({ phone: '+966500000055' });
      expect(response.status).toBe(200);
    }
    const blocked = await agent.post('/api/v1/auth/otp/request').send({ phone: '+966500000055' });
    expect(blocked.status).toBe(429);
  });
});
