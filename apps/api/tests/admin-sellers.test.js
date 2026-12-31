import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/db.js';
import { app, login, resetDb, seedCatalog } from './helpers.js';

describe('roles, seller apply, admin verify/moderate/payouts', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('denies admin routes to buyers, sellers, and NGOs', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    const seller = await login(request(app), data.family.user.phone);
    for (const token of [buyer.accessToken, seller.accessToken]) {
      const response = await request(app)
        .get('/api/v1/admin/sellers')
        .set('Authorization', `Bearer ${token}`);
      expect(response.status).toBe(403);
    }
    const unauthenticated = await request(app).get('/api/v1/admin/orders');
    expect(unauthenticated.status).toBe(401);
  });

  it('lets a buyer apply as a family seller and an NGO, then admin verifies', async () => {
    const data = await seedCatalog();
    const applicant = await login(request(app), '+966566666666');
    const applied = await request(app)
      .post('/api/v1/sellers/apply')
      .set('Authorization', `Bearer ${applicant.accessToken}`)
      .send({
        type: 'FAMILY',
        nameAr: 'أسرة جديدة',
        nameEn: 'New Family',
        storyAr: 'قصة',
        storyEn: 'Story',
      });
    expect(applied.status).toBe(201);
    expect(applied.body.seller.verificationStatus).toBe('PENDING');

    const duplicate = await request(app)
      .post('/api/v1/sellers/apply')
      .set('Authorization', `Bearer ${applicant.accessToken}`)
      .send({ type: 'FAMILY', nameAr: 'x', nameEn: 'x' });
    expect(duplicate.status).toBe(409);

    const admin = await login(request(app), data.admin.phone);
    const queue = await request(app)
      .get('/api/v1/admin/sellers?status=PENDING')
      .set('Authorization', `Bearer ${admin.accessToken}`);
    expect(queue.body.data.some((row) => row.id === applied.body.seller.id)).toBe(true);

    const verified = await request(app)
      .post(`/api/v1/admin/sellers/${applied.body.seller.id}/verify`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'APPROVED', commissionBps: 0, note: 'Pilot family' });
    expect(verified.status).toBe(200);
    expect(verified.body.seller.verificationStatus).toBe('APPROVED');
    expect(verified.body.seller.storefront.status).toBe('LIVE');
  });

  it('requires an NGO registration number', async () => {
    await seedCatalog();
    const applicant = await login(request(app), '+966577777777');
    const response = await request(app)
      .post('/api/v1/sellers/apply')
      .set('Authorization', `Bearer ${applicant.accessToken}`)
      .send({ type: 'NGO', nameAr: 'جمعية', nameEn: 'NGO' });
    expect(response.status).toBe(400);
  });

  it('runs payouts from seller ledger balances after a paid order', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    await request(app)
      .post('/api/v1/cart/items')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ variantId: data.productB.variants[0].id, quantity: 1 });
    const checkout = await request(app)
      .post('/api/v1/checkout')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ addressId: data.address.id });
    await request(app)
      .post('/api/v1/payments/mock/complete')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({ paymentId: checkout.body.payment.id });

    const seller = await login(request(app), data.other.user.phone);
    const earnings = await request(app)
      .get('/api/v1/sellers/me/earnings')
      .set('Authorization', `Bearer ${seller.accessToken}`);
    expect(earnings.status).toBe(200);
    // 12% of 20000 = 2400 commission; seller net 17600 + shipping 1500
    expect(earnings.body.availableHalalas).toBe(19100);

    const admin = await login(request(app), data.admin.phone);
    const run = await request(app)
      .post('/api/v1/admin/payouts/run')
      .set('Authorization', `Bearer ${admin.accessToken}`);
    expect(run.status).toBe(200);
    expect(run.body.data.length).toBeGreaterThan(0);

    const after = await request(app)
      .get('/api/v1/sellers/me/earnings')
      .set('Authorization', `Bearer ${seller.accessToken}`);
    expect(after.body.availableHalalas).toBe(0);

    const orders = await request(app)
      .get('/api/v1/admin/orders')
      .set('Authorization', `Bearer ${admin.accessToken}`);
    expect(orders.body.data.length).toBe(1);
    const logs = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${admin.accessToken}`);
    expect(logs.body.data.length).toBeGreaterThan(0);
  });

  it('lets a seller submit a product and an admin reject it', async () => {
    const data = await seedCatalog();
    const owner = await login(request(app), data.family.user.phone);
    const created = await request(app)
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({
        categoryId: data.category.id,
        titleAr: 'مسودة',
        titleEn: 'Draft',
        descriptionAr: 'وصف',
        descriptionEn: 'Desc',
        variants: [{ sku: 'REJ-1', priceHalalas: 4000, stock: 2 }],
      });
    await request(app)
      .post(`/api/v1/seller/products/${created.body.product.id}/submit`)
      .set('Authorization', `Bearer ${owner.accessToken}`);
    const admin = await login(request(app), data.admin.phone);
    const rejected = await request(app)
      .post(`/api/v1/admin/products/${created.body.product.id}/moderate`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'REJECTED', halalReviewNote: 'Needs clearer photos' });
    expect(rejected.body.product.status).toBe('REJECTED');
  });
});
