import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/db.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { notFound } from '../../lib/errors.js';
import { requireAuth, requireRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { productInclude, serializeProduct } from '../catalog/serialize.js';
import { enqueue } from '../../jobs/queue.js';
import {
  createAdminProduct,
  deleteAdminProduct,
  getAdminOverview,
  getAdminSystem,
  listAdminAudit,
  listAdminUsers,
  listApplications,
  listCatalogMeta,
  listListings,
  updateAdminOrderStatus,
  updateAdminProduct,
  updateAdminSeller,
} from './service.js';

export const adminRouter = Router();

adminRouter.use(requireAuth, requireRole('ADMIN'));

async function audit(adminUserId, action, targetType, targetId, meta) {
  await prisma.auditLog.create({
    data: { adminUserId, action, targetType, targetId, meta },
  });
}

adminRouter.get(
  '/sellers',
  asyncHandler(async (req, res) => {
    const status = req.query.status;
    const sellers = await prisma.seller.findMany({
      where: status ? { verificationStatus: status } : undefined,
      include: { storefront: true, owner: true, ngoProfile: true, documents: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ data: sellers });
  }),
);

adminRouter.post(
  '/sellers/:id/verify',
  validate({
    params: z.object({ id: z.string() }),
    body: z.object({
      status: z.enum(['APPROVED', 'REJECTED', 'SUSPENDED']),
      note: z.string().optional(),
      commissionBps: z.number().int().min(0).max(10000).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const seller = await prisma.seller.findUnique({
      where: { id: req.params.id },
      include: { storefront: true },
    });
    if (!seller) throw notFound('Seller not found');

    const updated = await prisma.seller.update({
      where: { id: seller.id },
      data: {
        verificationStatus: req.body.status,
        verificationNote: req.body.note,
        ...(req.body.commissionBps !== undefined ? { commissionBps: req.body.commissionBps } : {}),
        storefront:
          req.body.status === 'APPROVED'
            ? { update: { status: 'LIVE' } }
            : req.body.status === 'SUSPENDED'
              ? { update: { status: 'HIDDEN' } }
              : undefined,
      },
      include: { storefront: true },
    });
    await audit(req.user.id, 'seller.verify', 'seller', seller.id, req.body);
    res.json({ seller: updated });
  }),
);

adminRouter.get(
  '/products',
  asyncHandler(async (req, res) => {
    const status = req.query.status || 'IN_REVIEW';
    const products = await prisma.product.findMany({
      where: { status },
      include: productInclude,
      orderBy: { updatedAt: 'desc' },
    });
    res.json({
      data: products.map((product) => serializeProduct(product, { includePrivate: true })),
    });
  }),
);

adminRouter.post(
  '/products/:id/moderate',
  validate({
    params: z.object({ id: z.string() }),
    body: z.object({
      status: z.enum(['LIVE', 'REJECTED']),
      halalReviewNote: z.string().optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) throw notFound('Product not found');
    const updated = await prisma.product.update({
      where: { id: product.id },
      data: { status: req.body.status, halalReviewNote: req.body.halalReviewNote },
      include: productInclude,
    });
    await audit(req.user.id, 'product.moderate', 'product', product.id, req.body);
    res.json({ product: serializeProduct(updated, { includePrivate: true }) });
  }),
);

adminRouter.get(
  '/orders',
  asyncHandler(async (_req, res) => {
    const orders = await prisma.order.findMany({
      include: {
        buyer: true,
        payments: true,
        sellerOrders: { include: { seller: true, items: true, shipment: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ data: orders });
  }),
);

adminRouter.get(
  '/payouts',
  asyncHandler(async (_req, res) => {
    const payouts = await prisma.payout.findMany({
      include: { seller: { include: { storefront: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ data: payouts });
  }),
);

adminRouter.post(
  '/payouts/run',
  asyncHandler(async (req, res) => {
    const sellers = await prisma.seller.findMany({
      where: { verificationStatus: 'APPROVED' },
    });
    const created = [];
    for (const seller of sellers) {
      const ledger = await prisma.ledgerEntry.findMany({ where: { sellerId: seller.id } });
      const available = ledger.reduce((sum, entry) => {
        if (entry.accountType !== 'SELLER') return sum;
        if (entry.type === 'SALE' || entry.type === 'SHIPPING') return sum + entry.amountHalalas;
        if (entry.type === 'PAYOUT' || entry.type === 'REFUND')
          return sum - Math.abs(entry.amountHalalas);
        return sum;
      }, 0);
      if (available <= 0) continue;
      const payout = await prisma.payout.create({
        data: {
          sellerId: seller.id,
          amountHalalas: available,
          status: 'PENDING',
        },
      });
      await prisma.ledgerEntry.create({
        data: {
          accountType: 'SELLER',
          sellerId: seller.id,
          type: 'PAYOUT',
          amountHalalas: available,
          referenceType: 'payout',
          referenceId: payout.id,
        },
      });
      created.push(payout);
    }
    await enqueue('payouts', 'payout.run', { count: created.length });
    await audit(req.user.id, 'payout.run', 'payout', 'batch', { count: created.length });
    res.json({ data: created });
  }),
);

adminRouter.get(
  '/audit-logs',
  asyncHandler(async (_req, res) => {
    const logs = await prisma.auditLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    res.json({ data: logs });
  }),
);

adminRouter.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    res.json(await getAdminOverview());
  }),
);

adminRouter.get(
  '/users',
  asyncHandler(async (_req, res) => {
    res.json({ data: await listAdminUsers() });
  }),
);

adminRouter.get(
  '/applications',
  asyncHandler(async (req, res) => {
    res.json({
      data: await listApplications({ q: req.query.q, status: req.query.status }),
    });
  }),
);

adminRouter.post(
  '/applications/:id/approve',
  validate({ params: z.object({ id: z.string() }) }),
  asyncHandler(async (req, res) => {
    const seller = await updateAdminSeller(req.user.id, req.params.id, {
      verificationStatus: 'APPROVED',
    });
    res.json({ seller });
  }),
);

adminRouter.post(
  '/applications/:id/reject',
  validate({
    params: z.object({ id: z.string() }),
    body: z.object({ reason: z.string().max(240).optional() }),
  }),
  asyncHandler(async (req, res) => {
    const seller = await updateAdminSeller(req.user.id, req.params.id, {
      verificationStatus: 'REJECTED',
      verificationNote: req.body.reason,
    });
    res.json({ seller });
  }),
);

adminRouter.patch(
  '/sellers/:id',
  validate({
    params: z.object({ id: z.string() }),
    body: z.object({
      nameEn: z.string().min(1).max(120).optional(),
      nameAr: z.string().min(1).max(120).optional(),
      storyEn: z.string().max(2000).optional(),
      storyAr: z.string().max(2000).optional(),
      commissionBps: z.number().int().min(0).max(10000).optional(),
      verificationStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED']).optional(),
      verificationNote: z.string().max(240).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const seller = await updateAdminSeller(req.user.id, req.params.id, req.body);
    res.json({ seller });
  }),
);

adminRouter.get(
  '/listings',
  asyncHandler(async (req, res) => {
    res.json({
      data: await listListings({
        q: req.query.q,
        categoryId: req.query.categoryId,
        sellerId: req.query.sellerId,
        status: req.query.status,
        visibility: req.query.visibility,
        halal: req.query.halal,
      }),
    });
  }),
);

adminRouter.post(
  '/listings',
  validate({
    body: z.object({
      sellerId: z.string(),
      categoryId: z.string(),
      causeId: z.string().nullable().optional(),
      titleEn: z.string().min(1).max(160),
      titleAr: z.string().min(1).max(160),
      descriptionEn: z.string().optional(),
      descriptionAr: z.string().optional(),
      storyEn: z.string().optional(),
      storyAr: z.string().optional(),
      priceHalalas: z.number().int().positive(),
      stock: z.number().int().nonnegative().optional(),
      sku: z.string().max(40).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const listing = await createAdminProduct(req.user.id, req.body);
    res.status(201).json(listing);
  }),
);

adminRouter.patch(
  '/listings/:id',
  validate({
    params: z.object({ id: z.string() }),
    body: z.object({
      titleEn: z.string().min(1).max(160).optional(),
      titleAr: z.string().min(1).max(160).optional(),
      descriptionEn: z.string().optional(),
      descriptionAr: z.string().optional(),
      storyEn: z.string().optional(),
      storyAr: z.string().optional(),
      categoryId: z.string().optional(),
      causeId: z.string().nullable().optional(),
      priceHalalas: z.number().int().positive().optional(),
      stock: z.number().int().nonnegative().optional(),
      listingStatus: z.enum(['visible', 'hidden']).optional(),
      halalVerified: z.boolean().optional(),
      status: z.enum(['DRAFT', 'IN_REVIEW', 'LIVE', 'REJECTED', 'ARCHIVED']).optional(),
      halalReviewNote: z.string().max(400).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    res.json(await updateAdminProduct(req.user.id, req.params.id, req.body));
  }),
);

adminRouter.delete(
  '/listings/:id',
  validate({ params: z.object({ id: z.string() }) }),
  asyncHandler(async (req, res) => {
    res.json(await deleteAdminProduct(req.user.id, req.params.id));
  }),
);

adminRouter.patch(
  '/orders/:id/status',
  validate({
    params: z.object({ id: z.string() }),
    body: z.object({ status: z.enum(['CANCELLED']) }),
  }),
  asyncHandler(async (req, res) => {
    const order = await updateAdminOrderStatus(req.user.id, req.params.id, req.body.status);
    res.json({ order });
  }),
);

adminRouter.get(
  '/system',
  asyncHandler(async (_req, res) => {
    res.json(await getAdminSystem());
  }),
);

adminRouter.get(
  '/audit',
  asyncHandler(async (_req, res) => {
    res.json({ data: await listAdminAudit() });
  }),
);

adminRouter.get(
  '/catalog-meta',
  asyncHandler(async (_req, res) => {
    res.json(await listCatalogMeta());
  }),
);
