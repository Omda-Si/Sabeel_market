import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/db.js';
import { app, login, resetDb, seedCatalog } from './helpers.js';

describe('products and permissions', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('lists live products and filters by cause', async () => {
    await seedCatalog();
    const list = await request(app).get('/api/v1/products?cause=support-widows');
    expect(list.status).toBe(200);
    expect(list.body.data.length).toBe(2);
    expect(list.body.meta.total).toBe(2);
  });

  it('lets a seller create a product and blocks another seller from editing it', async () => {
    const data = await seedCatalog();
    const owner = await login(request(app), data.family.user.phone);
    const stranger = await login(request(app), data.other.user.phone);

    const created = await request(app)
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({
        categoryId: data.category.id,
        causeId: data.cause.id,
        titleAr: 'منتج جديد',
        titleEn: 'New product',
        descriptionAr: 'وصف',
        descriptionEn: 'Description',
        variants: [{ sku: 'NEW-1', priceHalalas: 5000, stock: 3 }],
      });
    expect(created.status).toBe(201);
    expect(created.body.product.status).toBe('DRAFT');

    const forbidden = await request(app)
      .patch(`/api/v1/seller/products/${created.body.product.id}`)
      .set('Authorization', `Bearer ${stranger.accessToken}`)
      .send({ titleEn: 'Hacked' });
    expect(forbidden.status).toBe(404);

    const buyer = await login(request(app), data.buyer.phone);
    const buyerCreate = await request(app)
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${buyer.accessToken}`)
      .send({
        categoryId: data.category.id,
        titleAr: 'x',
        titleEn: 'x',
        descriptionAr: 'x',
        descriptionEn: 'x',
        variants: [{ sku: 'X-1', priceHalalas: 1000, stock: 1 }],
      });
    expect(buyerCreate.status).toBe(403);
  });

  it('lets an admin moderate a submitted product to live', async () => {
    const data = await seedCatalog();
    const owner = await login(request(app), data.family.user.phone);
    const admin = await login(request(app), data.admin.phone);

    const created = await request(app)
      .post('/api/v1/seller/products')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({
        categoryId: data.category.id,
        titleAr: 'مسودة',
        titleEn: 'Draft item',
        descriptionAr: 'وصف',
        descriptionEn: 'Description',
        variants: [{ sku: 'DR-1', priceHalalas: 7000, stock: 2 }],
      });

    await request(app)
      .post(`/api/v1/seller/products/${created.body.product.id}/submit`)
      .set('Authorization', `Bearer ${owner.accessToken}`);

    const hidden = await request(app).get(`/api/v1/products/${created.body.product.id}`);
    expect(hidden.status).toBe(404);

    const moderated = await request(app)
      .post(`/api/v1/admin/products/${created.body.product.id}/moderate`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ status: 'LIVE', halalReviewNote: 'Fits modest clothing guidelines' });
    expect(moderated.status).toBe(200);

    const visible = await request(app).get(`/api/v1/products/${created.body.product.id}`);
    expect(visible.status).toBe(200);
    expect(visible.body.product.titleEn).toBe('Draft item');
  });
});
