import { Router } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { checkout } from './service.js';

export const checkoutRouter = Router();

checkoutRouter.post(
  '/',
  requireAuth,
  validate({ body: z.object({ addressId: z.string() }) }),
  asyncHandler(async (req, res) => {
    const result = await checkout({ user: req.user, addressId: req.body.addressId });
    res.status(201).json(result);
  }),
);
