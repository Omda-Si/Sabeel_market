import { Router } from 'express';
import { z } from 'zod';
import { env } from '../../config/env.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { forbidden } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { completeMockPayment, handleProviderWebhook } from './service.js';

export const paymentsRouter = Router();

paymentsRouter.post(
  '/webhooks/moyasar',
  asyncHandler(async (req, res) => {
    const result = await handleProviderWebhook({
      headers: req.headers,
      body: req.body,
      rawBody: req.rawBody,
    });
    res.json(result);
  }),
);

paymentsRouter.post(
  '/webhooks/mock',
  asyncHandler(async (req, res) => {
    if (env.isProd) throw forbidden('Mock payment webhooks are disabled in production');
    const result = await handleProviderWebhook({
      headers: req.headers,
      body: req.body,
      rawBody: req.rawBody,
    });
    res.json(result);
  }),
);

paymentsRouter.post(
  '/mock/complete',
  requireAuth,
  validate({ body: z.object({ paymentId: z.string() }) }),
  asyncHandler(async (req, res) => {
    if (env.isProd) throw forbidden('Mock payments are disabled in production');
    const order = await completeMockPayment(req.body.paymentId, req.user);
    res.json({ ok: true, orderId: order.id, status: 'PAID' });
  }),
);

paymentsRouter.get(
  '/mock/complete',
  requireAuth,
  asyncHandler(async (req, res) => {
    if (env.isProd) throw forbidden('Mock payments are disabled in production');
    const order = await completeMockPayment(String(req.query.paymentId || ''), req.user);
    res.json({ ok: true, orderId: order.id, status: 'PAID' });
  }),
);
