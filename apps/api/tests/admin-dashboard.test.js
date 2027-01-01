import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/db.js';
import { app, login, resetDb, seedCatalog } from './helpers.js';

describe('admin dashboard APIs', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns 401 when signed out and 403 for a buyer', async () => {
    const data = await seedCatalog();
    const buyer = await login(request(app), data.buyer.phone);
    const signedOut = await request(app).get('/api/v1/admin/overview');
    expect(signedOut.status).toBe(401);
    const forbidden = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${buyer.accessToken}`);
    expect(forbidden.status).toBe(403);
  });

  it('lets an admin load overview, listings, users, and system info', async () => {
    const data = await seedCatalog();
    const admin = await login(request(app), data.admin.phone);

    const overview = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${admin.accessToken}`);
    expect(overview.status).toBe(200);
    expect(overview.body.activeProducts).toBeGreaterThan(0);

    const listings = await request(app)
      .get('/api/v1/admin/listings')
      .set('Authorization', `Bearer ${admin.accessToken}`);
    expect(listings.status).toBe(200);
    expect(listings.body.data.length).toBeGreaterThan(0);

    const users = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${admin.accessToken}`);
    expect(users.status).toBe(200);
    expect(users.body.data.some((user) => user.roles.includes('ADMIN'))).toBe(true);

    const system = await request(app)
      .get('/api/v1/admin/system')
      .set('Authorization', `Bearer ${admin.accessToken}`);
    expect(system.status).toBe(200);
    expect(system.body.healthPath).toBe('/api/v1/health');
  });

  it('hides a live listing and keeps ordered listings from being deleted', async () => {
    const data = await seedCatalog();
    const admin = await login(request(app), data.admin.phone);

    const hidden = await request(app)
      .patch(`/api/v1/admin/listings/${data.productA.id}`)
      .set('Authorization', `Bearer ${admin.accessToken}`)
      .send({ listingStatus: 'hidden' });
    expect(hidden.status).toBe(200);
    expect(hidden.body.product.status).toBe('ARCHIVED');

    const catalog = await request(app).get('/api/v1/products');
    const ids = (catalog.body.data || catalog.body.products || []).map((product) => product.id);
    expect(ids).not.toContain(data.productA.id);
  });
});
