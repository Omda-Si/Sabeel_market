import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/db.js';
import { app, login, resetDb, seedCatalog } from './helpers.js';

describe('payment webhook failure paths and ledger sums', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function checkoutOne() {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ variantId: data.productA.variants[0].id, quantity: 1 });
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ variantId: data.productB.variants[0].id, quantity: 1 });
    const checkout = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ addressId: data.address.id });
    return { data, buyer, checkout };
  }

  it('rejects a webhook amount mismatch and allows a later valid retry', async () => {
    const { checkout } = await checkoutOne();
    const mismatch = await request(app).post('/api/v1/payments/webhooks/mock').send({
      id: 'evt_amount',
      paymentId: checkout.body.payment.id,
      providerRef: checkout.body.payment.providerRef,
      status: 'PAID',
      amountHalalas: 1,
      currency: 'SAR',
      secret_token: 'test-webhook-secret',
    });
    expect(mismatch.status).toBe(400);

    const missingAmount = await request(app).post('/api/v1/payments/webhooks/mock').send({
      id: 'evt_amount_missing',
      paymentId: checkout.body.payment.id,
      providerRef: checkout.body.payment.providerRef,
      status: 'PAID',
      currency: 'SAR',
      secret_token: 'test-webhook-secret',
    });
    expect(missingAmount.status).toBe(400);

    const badCurrency = await request(app).post('/api/v1/payments/webhooks/mock').send({
      id: 'evt_currency',
      paymentId: checkout.body.payment.id,
      providerRef: checkout.body.payment.providerRef,
      status: 'PAID',
      amountHalalas: checkout.body.payment.amountHalalas,
      currency: 'USD',
      secret_token: 'test-webhook-secret',
    });
    expect(badCurrency.status).toBe(400);

    const missingSecret = await request(app).post('/api/v1/payments/webhooks/mock').send({
      id: 'evt_nosecret',
      paymentId: checkout.body.payment.id,
      providerRef: checkout.body.payment.providerRef,
      status: 'PAID',
      amountHalalas: checkout.body.payment.amountHalalas,
      currency: 'SAR',
    });
    expect(missingSecret.status).toBe(400);

    const retry = await request(app).post('/api/v1/payments/webhooks/mock').send({
      id: 'evt_amount',
      paymentId: checkout.body.payment.id,
      providerRef: checkout.body.payment.providerRef,
      status: 'PAID',
      amountHalalas: checkout.body.payment.amountHalalas,
      currency: 'SAR',
      secret_token: 'test-webhook-secret',
    });
    expect(retry.status).toBe(200);
    expect(retry.body.duplicate).toBe(false);
  });

  it('keeps ledger rows balanced after a multi-seller paid order', async () => {
    const { buyer, checkout } = await checkoutOne();
    await request(app)
      .post('/api/v1/payments/mock/complete')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ paymentId: checkout.body.payment.id });

    const sellerOrders = await prisma.sellerOrder.findMany();
    const ledger = await prisma.ledgerEntry.findMany();
    for (const sellerOrder of sellerOrders) {
      const rows = ledger.filter((entry) => entry.referenceId === sellerOrder.id);
      const sale = rows.find((entry) => entry.type === 'SALE').amountHalalas;
      const commission = rows.find((entry) => entry.type === 'COMMISSION').amountHalalas;
      const shipping = rows.find((entry) => entry.type === 'SHIPPING').amountHalalas;
      expect(sale + commission).toBe(sellerOrder.subtotalHalalas);
      expect(shipping).toBe(sellerOrder.shippingHalalas);
    }
  });

  it('rounds commission to the nearest halala', async () => {
    const { commissionHalalas } = await import('../src/lib/money.js');
    expect(commissionHalalas(3333, 1200)).toBe(400);
    expect(commissionHalalas(1, 1200)).toBe(0);
  });

  it('signs local uploads for authenticated users', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    const signed = await request(app)
      .post('/api/v1/uploads/sign')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ filename: 'abaya.jpg', contentType: 'image/jpeg', folder: 'products' });
    expect(signed.status).toBe(200);
    expect(signed.body.key).toContain('products/');
    const denied = await request(app)
      .post('/api/v1/uploads/sign')
      .send({ filename: 'abaya.jpg', contentType: 'image/jpeg' });
    expect(denied.status).toBe(401);
  });
});
