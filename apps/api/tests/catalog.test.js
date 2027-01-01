import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../src/lib/db.js';
import { app, resetDb, seedCatalog } from './helpers.js';

describe('catalog listing, filters, and search', () => {
  beforeEach(async () => {
    await resetDb();
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('returns categories, causes, and live storefronts', async () => {
    await seedCatalog();
    const categories = await request(app).get('/api/v1/categories');
    const causes = await request(app).get('/api/v1/causes');
    const storefronts = await request(app).get('/api/v1/storefronts');
    expect(categories.status).toBe(200);
    expect(causes.body.data[0].labelAr).toBeTruthy();
    expect(storefronts.body.data.length).toBe(2);
  });

  it('paginates products and filters by category, cause, price, and seller type', async () => {
    await seedCatalog();
    const page = await request(app).get('/api/v1/products?page=1&limit=1');
    expect(page.body.data).toHaveLength(1);
    expect(page.body.meta.total).toBe(2);
    expect(page.body.meta.pageCount).toBe(2);

    const byCategory = await request(app).get('/api/v1/products?category=modest-clothing');
    expect(byCategory.body.data.every((row) => row.category.slug === 'modest-clothing')).toBe(true);

    const byCause = await request(app).get('/api/v1/products?cause=support-widows');
    expect(byCause.body.meta.total).toBe(2);

    const byPrice = await request(app).get('/api/v1/products?minPrice=15000&maxPrice=25000');
    expect(byPrice.body.data).toHaveLength(1);
    expect(byPrice.body.data[0].slug).toBe('tray-one');

    const families = await request(app).get('/api/v1/products?sellerType=FAMILY');
    expect(families.body.meta.total).toBe(2);
  });

  it('searches Arabic and English product text', async () => {
    await seedCatalog();
    const arabic = await request(app).get('/api/v1/products?q=' + encodeURIComponent('عباءة'));
    expect(arabic.body.data).toHaveLength(1);
    expect(arabic.body.data[0].titleAr).toContain('عباءة');

    const english = await request(app).get('/api/v1/products?q=Tray');
    expect(english.body.data).toHaveLength(1);
    expect(english.body.data[0].titleEn).toBe('Tray');
  });

  it('sorts by price across the full result set before paginating', async () => {
    await seedCatalog();
    const sorted = await request(app).get('/api/v1/products?sort=price_asc&limit=1');
    expect(sorted.body.data[0].minPriceHalalas).toBe(10000);
    const desc = await request(app).get('/api/v1/products?sort=price_desc&limit=1');
    expect(desc.body.data[0].minPriceHalalas).toBe(20000);
  });

  it('returns a public storefront and hides unknown slugs', async () => {
    await seedCatalog();
    const found = await request(app).get('/api/v1/storefronts/family-one');
    expect(found.status).toBe(200);
    expect(found.body.products.length).toBeGreaterThan(0);
    const missing = await request(app).get('/api/v1/storefronts/does-not-exist');
    expect(missing.status).toBe(404);
  });

  it('rejects invalid product list query values', async () => {
    const response = await request(app).get('/api/v1/products?sellerType=SHOP');
    expect(response.status).toBe(400);
  });

  it('rejects non-whitelisted sort values and caps page size', async () => {
    await seedCatalog();
    const badSort = await request(app).get('/api/v1/products?sort=discount');
    expect(badSort.status).toBe(400);

    const capped = await request(app).get('/api/v1/products?limit=999');
    expect(capped.status).toBe(200);
    expect(capped.body.meta.limit).toBeLessThanOrEqual(24);
  });
});
