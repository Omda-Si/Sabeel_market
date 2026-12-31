import { Router } from 'express';
import express from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/db.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { badRequest, forbidden } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { assertImageUpload, getStorageProvider } from '../../providers/storage/index.js';

export const uploadsRouter = Router();

uploadsRouter.post(
  '/sign',
  requireAuth,
  validate({
    body: z.object({
      filename: z.string().min(1),
      contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
      folder: z.enum(['products', 'storefronts', 'documents', 'misc']).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    assertImageUpload(req.body);
    const folder = req.body.folder || 'misc';
    const signed = await getStorageProvider().createUpload({ ...req.body, folder });
    await prisma.uploadGrant.create({
      data: { key: signed.key, userId: req.user.id, folder },
    });
    res.json(signed);
  }),
);

uploadsRouter.put(
  '/local/:key(*)',
  requireAuth,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '8mb' }),
  asyncHandler(async (req, res) => {
    const key = decodeURIComponent(req.params.key);
    const grant = await prisma.uploadGrant.findUnique({ where: { key } });
    if (!grant || grant.userId !== req.user.id) {
      throw forbidden('This upload does not belong to the current user');
    }
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      throw badRequest('Image data is required');
    }
    await getStorageProvider().saveLocal(key, req.body);
    res.json({ ok: true, key });
  }),
);
