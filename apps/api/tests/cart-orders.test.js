import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/db.js';
import { app, login, resetDb, seedCatalog } from './helpers.js';

describe('cart, addresses, stock, and guest merge', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('lets a guest add items and merge them into the buyer cart on login', async () => {
    const data = await seedCatalog();
    const guest = await request(app)
      .post('/api/v1/cart/items')
      .send({ variantId: data.productA.variants[0].id, quantity: 2 });
    expect(guest.status).toBe(201);
    const token = guest.body.cart.guestToken;
    expect(token).toBeTruthy();

    const buyer = await login(request(app), data.buyer.phone);
    const merged = await request(app)
      .get('/api/v1/cart')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .set('X-Guest-Token', token);
    expect(merged.body.cart.items).toHaveLength(1);
    expect(merged.body.cart.items[0].quantity).toBe(2);
    expect(merged.body.cart.guestToken).toBeNull();
  });

  it('rejects adding more than available stock, including repeated adds', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    const first = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ variantId: data.productA.variants[0].id, quantity: 3 });
    expect(first.status).toBe(201);
    const second = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ variantId: data.productA.variants[0].id, quantity: 3 });
    expect(second.status).toBe(400);
  });

  it('updates and clears cart items', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    const added = await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ variantId: data.productA.variants[0].id, quantity: 1 });
    const itemId = added.body.cart.items[0].id;
    const patched = await request(app)
      .patch(`/api/v1/cart/items/${itemId}`)
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ quantity: 2 });
    expect(patched.body.cart.items[0].quantity).toBe(2);
    const cleared = await request(app)
      .delete('/api/v1/cart')
      .set('Authorization', `Bearer ${buyer.accessToken}`);
    expect(cleared.body.cart.items).toHaveLength(0);
  });

  it('creates, lists, and validates addresses', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    const invalid = await request(app)
      .post('/api/v1/users/me/addresses')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ city: 'Riyadh' });
    expect(invalid.status).toBe(400);

    const created = await request(app)
      .post('/api/v1/users/me/addresses')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({
        recipientName: 'Noura',
        phone: data.buyer.phone,
        city: 'Jeddah',
        street: 'Tahlia',
        isDefault: true,
      });
    expect(created.status).toBe(201);
    const list = await request(app)
      .get('/api/v1/users/me/addresses')
      .set('Authorization', `Bearer ${buyer.accessToken}`);
    expect(list.body.data.length).toBeGreaterThan(0);
  });

  it('decrements stock at checkout and restores it when payment fails', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ variantId: data.productA.variants[0].id, quantity: 2 });
    const checkout = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ addressId: data.address.id });
    expect(checkout.status).toBe(201);

    const afterCheckout = await prisma.productVariant.findUnique({
      where: { id: data.productA.variants[0].id },
    });
    expect(afterCheckout.stock).toBe(3);

    const failed = await request(app).post('/api/v1/payments/webhooks/mock').send({
      id: 'evt_fail_1',
      paymentId: checkout.body.payment.id,
      status: 'FAILED',
      amountHalalas: checkout.body.payment.amountHalalas,
      secret_token: 'test-webhook-secret',
    });
    expect(failed.status).toBe(200);

    const restored = await prisma.productVariant.findUnique({
      where: { id: data.productA.variants[0].id },
    });
    expect(restored.stock).toBe(5);
    const order = await prisma.order.findUnique({ where: { id: checkout.body.order.id } });
    expect(order.status).toBe('CANCELLED');
  });

  it('rejects checkout with an empty cart or a foreign address', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    const empty = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ addressId: data.address.id });
    expect(empty.status).toBe(400);

    const other = await login(request(app), '+966555555555');
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${other.accessToken}`)
      .send({ variantId: data.productA.variants[0].id, quantity: 1 });
    const stolen = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${other.accessToken}`)
      .send({ addressId: data.address.id });
    expect(stolen.status).toBe(404);
  });
});
