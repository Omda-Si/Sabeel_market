import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../src/config/env.js';
import { prisma } from '../src/lib/db.js';
import { app, login, resetDb, seedCatalog } from './helpers.js';

describe('payment production safeguards', () => {
  const snapshot = {
    isProd: env.isProd,
    paymentProvider: env.paymentProvider,
  };

  beforeEach(async () => {
    await resetDb();
    Object.assign(env, snapshot);
  });

  afterAll(async () => {
    Object.assign(env, snapshot);
    await prisma.$disconnect();
  });

  it('returns 404 for mock payment completion in production', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    env.isProd = true;

    const post = await request(app)
      .post('/api/v1/payments/mock/complete')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ paymentId: 'pay_test' });
    expect(post.status).toBe(404);

    const get = await request(app)
      .get('/api/v1/payments/mock/complete')
      .query({ paymentId: 'pay_test' })
      .set('Authorization', `Bearer ${buyer.accessToken}`);
    expect(get.status).toBe(404);
  });

  it('fails checkout gracefully when production has no real payment provider', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ variantId: data.productA.variants[0].id, quantity: 1 });

    env.isProd = true;
    env.paymentProvider = '';

    const checkout = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ addressId: data.address.id });
    expect(checkout.status).toBe(503);
    expect(checkout.body.error.code).toBe('PAYMENTS_UNAVAILABLE');
    expect(checkout.body.error.message).toBe('Online payment is coming soon');
  });

  it('still completes mock payments outside production', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ variantId: data.productA.variants[0].id, quantity: 1 });

    const checkout = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ addressId: data.address.id });
    expect(checkout.status).toBe(201);

    const paid = await request(app)
      .post('/api/v1/payments/mock/complete')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ paymentId: checkout.body.payment.id });
    expect(paid.status).toBe(200);
    expect(paid.body.status).toBe('PAID');
  });
});
