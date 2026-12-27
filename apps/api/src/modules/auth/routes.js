import { Router } from 'express';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { validate } from '../../middleware/validate.js';
import { otpRequestLimiter, otpVerifyLimiter } from '../../middleware/rateLimit.js';
import { requireAuth } from '../../middleware/auth.js';
import { otpRequestSchema, otpVerifySchema, refreshSchema } from './schemas.js';
import { logout, publicUser, refreshSession, requestOtp, verifyOtp } from './service.js';

export const authRouter = Router();

authRouter.post(
  '/otp/request',
  otpRequestLimiter,
  validate({ body: otpRequestSchema }),
  asyncHandler(async (req, res) => {
    const result = await requestOtp(req.body.phone);
    res.json(result);
  }),
);

authRouter.post(
  '/otp/verify',
  otpVerifyLimiter,
  validate({ body: otpVerifySchema }),
  asyncHandler(async (req, res) => {
    const result = await verifyOtp(req.body);
    res.json(result);
  }),
);

authRouter.post(
  '/refresh',
  validate({ body: refreshSchema }),
  asyncHandler(async (req, res) => {
    const result = await refreshSession(req.body.refreshToken);
    res.json(result);
  }),
);

authRouter.post(
  '/logout',
  validate({ body: refreshSchema.partial() }),
  asyncHandler(async (req, res) => {
    await logout(req.body.refreshToken);
    res.json({ ok: true });
  }),
);

authRouter.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.json({ user: publicUser(req.user) });
  }),
);
