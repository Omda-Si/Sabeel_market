import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/db.js';
import { app, login, resetDb, seedCatalog } from './helpers.js';

describe('cart, checkout, split and commission', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('checks out a multi-seller cart into seller orders with commission math', async () => {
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

    expect(checkout.status).toBe(201);
    expect(checkout.body.order.sellerOrders).toHaveLength(2);
    expect(checkout.body.order.itemsSubtotalHalalas).toBe(30000);
    expect(checkout.body.order.shippingHalalas).toBe(3000);
    expect(checkout.body.order.grandTotalHalalas).toBe(33000);
    expect(checkout.body.payment.amountHalalas).toBe(33000);

    const zero = checkout.body.order.sellerOrders.find(
      (row) => row.sellerId === data.family.seller.id,
    );
    const twelve = checkout.body.order.sellerOrders.find(
      (row) => row.sellerId === data.other.seller.id,
    );
    expect(zero.commissionHalalas).toBe(0);
    expect(zero.sellerNetHalalas).toBe(10000);
    expect(twelve.commissionBps).toBe(1200);
    expect(twelve.commissionHalalas).toBe(2400);
    expect(twelve.sellerNetHalalas).toBe(17600);

    const paid = await request(app)
      .post('/api/v1/payments/mock/complete')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ paymentId: checkout.body.payment.id });
    expect(paid.status).toBe(200);

    const ledger = await prisma.ledgerEntry.findMany();
    expect(
      ledger.some((entry) => entry.type === 'COMMISSION' && entry.amountHalalas === 2400),
    ).toBe(true);
  });
});
