import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/db.js';
import { app, login, resetDb, seedCatalog } from './helpers.js';

describe('payment webhook idempotency', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('marks a payment paid once and ignores duplicate events', async () => {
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

    const payload = {
      id: 'evt_1',
      paymentId: checkout.body.payment.id,
      providerRef: checkout.body.payment.providerRef,
      status: 'PAID',
      amountHalalas: checkout.body.payment.amountHalalas,
      currency: 'SAR',
      secret_token: 'test-webhook-secret',
    };

    const first = await request(app).post('/api/v1/payments/webhooks/mock').send(payload);
    expect(first.status).toBe(200);
    expect(first.body.duplicate).toBe(false);

    const second = await request(app).post('/api/v1/payments/webhooks/mock').send(payload);
    expect(second.status).toBe(200);
    expect(second.body.duplicate).toBe(true);

    const order = await prisma.order.findUnique({ where: { id: checkout.body.order.id } });
    expect(order.status).toBe('PAID');
    const payments = await prisma.payment.findMany({ where: { orderId: order.id } });
    expect(payments[0].status).toBe('PAID');
    const events = await prisma.paymentWebhookEvent.findMany();
    expect(events).toHaveLength(1);
    const ledger = await prisma.ledgerEntry.findMany();
    expect(ledger.length).toBeGreaterThan(0);
  });

  it('rejects a webhook with a bad secret', async () => {
    const response = await request(app).post('/api/v1/payments/webhooks/mock').send({
      id: 'evt_bad',
      secret_token: 'wrong',
      status: 'PAID',
    });
    expect(response.status).toBe(400);
  });
});
