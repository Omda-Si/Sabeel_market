import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/db.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { badRequest, conflict, forbidden, notFound } from '../../lib/errors.js';
import { slugify } from '../../lib/slug.js';
import { requireAuth, requireSellerRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { env } from '../../config/env.js';
import { assertOwnedStorageKeys } from '../../lib/storageKeys.js';
import { isDemoBuyerPhone } from '../auth/service.js';

export const sellersRouter = Router();

const applySchema = z.object({
  type: z.enum(['FAMILY', 'NGO']),
  nameAr: z.string().min(1).max(120),
  nameEn: z.string().min(1).max(120),
  storyAr: z.string().optional(),
  storyEn: z.string().optional(),
  payoutIban: z.string().max(34).optional(),
  vatStatus: z.enum(['UNREGISTERED', 'REGISTERED']).optional(),
  vatNumber: z.string().optional(),
  registrationNumber: z.string().optional(),
  causeIds: z.array(z.string()).optional(),
  documents: z
    .array(
      z.object({
        kind: z.string(),
        storageKey: z.string(),
      }),
    )
    .optional(),
});

sellersRouter.post(
  '/apply',
  requireAuth,
  validate({ body: applySchema }),
  asyncHandler(async (req, res) => {
    if (isDemoBuyerPhone(req.user.phone)) {
      throw forbidden('The shared demo buyer account cannot apply to sell');
    }
    const existing = await prisma.seller.findUnique({ where: { ownerUserId: req.user.id } });
    if (existing) throw conflict('Seller application already exists');
    if (req.body.type === 'NGO' && !req.body.registrationNumber) {
      throw badRequest('NGO registration number is required');
    }
    await assertOwnedStorageKeys(
      req.user.id,
      (req.body.documents || []).map((doc) => doc.storageKey),
      { folders: ['documents', 'misc'] },
    );

    const role = req.body.type === 'NGO' ? 'NGO' : 'SELLER';
    const slugBase = slugify(req.body.nameEn) || 'store';
    const seller = await prisma.$transaction(async (tx) => {
      const created = await tx.seller.create({
        data: {
          ownerUserId: req.user.id,
          type: req.body.type,
          payoutIban: req.body.payoutIban,
          vatStatus: req.body.vatStatus || 'UNREGISTERED',
          vatNumber: req.body.vatNumber,
          commissionBps: env.defaultCommissionBps,
          storefront: {
            create: {
              slug: `${slugBase}-${Date.now().toString(36)}`,
              nameAr: req.body.nameAr,
              nameEn: req.body.nameEn,
              storyAr: req.body.storyAr,
              storyEn: req.body.storyEn,
              status: 'DRAFT',
              causes: req.body.causeIds
                ? { create: req.body.causeIds.map((causeId) => ({ causeId })) }
                : undefined,
            },
          },
          ngoProfile:
            req.body.type === 'NGO'
              ? { create: { registrationNumber: req.body.registrationNumber } }
              : undefined,
          documents: req.body.documents
            ? {
                create: req.body.documents.map((doc) => ({
                  kind: doc.kind,
                  storageKey: doc.storageKey,
                })),
              }
            : undefined,
        },
        include: { storefront: true, ngoProfile: true, documents: true },
      });

      const roles = Array.from(new Set([...req.user.roles, 'BUYER', role]));
      await tx.user.update({ where: { id: req.user.id }, data: { roles } });
      return created;
    });

    res.status(201).json({ seller });
  }),
);

sellersRouter.get(
  '/me',
  requireAuth,
  requireSellerRole,
  asyncHandler(async (req, res) => {
    const seller = await prisma.seller.findUnique({
      where: { ownerUserId: req.user.id },
      include: {
        storefront: { include: { causes: { include: { cause: true } } } },
        ngoProfile: true,
        documents: true,
      },
    });
    if (!seller) throw notFound('Seller profile not found');
    res.json({ seller });
  }),
);

sellersRouter.get(
  '/me/orders',
  requireAuth,
  requireSellerRole,
  asyncHandler(async (req, res) => {
    const seller = await prisma.seller.findUnique({ where: { ownerUserId: req.user.id } });
    if (!seller) throw notFound('Seller profile not found');
    const orders = await prisma.sellerOrder.findMany({
      where: { sellerId: seller.id },
      include: { items: true, shipment: true, order: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ data: orders });
  }),
);

sellersRouter.get(
  '/me/earnings',
  requireAuth,
  requireSellerRole,
  asyncHandler(async (req, res) => {
    const seller = await prisma.seller.findUnique({ where: { ownerUserId: req.user.id } });
    if (!seller) throw notFound('Seller profile not found');
    const [ledger, payouts] = await Promise.all([
      prisma.ledgerEntry.findMany({
        where: { sellerId: seller.id },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.payout.findMany({
        where: { sellerId: seller.id },
        orderBy: { createdAt: 'desc' },
      }),
    ]);
    const availableHalalas = ledger.reduce((sum, entry) => {
      if (entry.accountType !== 'SELLER') return sum;
      if (entry.type === 'SALE' || entry.type === 'SHIPPING') return sum + entry.amountHalalas;
      if (entry.type === 'PAYOUT' || entry.type === 'REFUND') {
        return sum - Math.abs(entry.amountHalalas);
      }
      return sum;
    }, 0);
    res.json({
      commissionBps: seller.commissionBps,
      availableHalalas,
      ledger,
      payouts,
    });
  }),
);
