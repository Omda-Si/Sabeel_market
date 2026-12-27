import { z } from 'zod';

export const otpRequestSchema = z.object({
  phone: z.string().min(9).max(20),
});

export const otpVerifySchema = z.object({
  phone: z.string().min(9).max(20),
  code: z.string().regex(/^\d{6}$/),
  name: z.string().min(1).max(80).optional(),
  locale: z.enum(['ar', 'en']).optional(),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(20),
});
