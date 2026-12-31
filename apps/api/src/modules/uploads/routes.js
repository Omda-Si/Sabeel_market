import { Router } from 'express';
import express from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { getStorageProvider } from '../../providers/storage/index.js';

export const uploadsRouter = Router();

uploadsRouter.post(
  '/sign',
  requireAuth,
  validate({
    body: z.object({
      filename: z.string().min(1),
      contentType: z.string().min(1),
      folder: z.enum(['products', 'storefronts', 'documents', 'misc']).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const signed = await getStorageProvider().createUpload(req.body);
    res.json(signed);
  }),
);

uploadsRouter.put(
  '/local/:key(*)',
  requireAuth,
  express.raw({ type: '*/*', limit: '8mb' }),
  asyncHandler(async (req, res) => {
    const key = decodeURIComponent(req.params.key);
    await getStorageProvider().saveLocal(key, req.body);
    res.json({ ok: true, key });
  }),
);
