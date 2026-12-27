import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/db.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { notFound } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { publicUser } from '../auth/service.js';

export const usersRouter = Router();

const profileSchema = z.object({
  name: z.string().min(1).max(80).optional(),
  locale: z.enum(['ar', 'en']).optional(),
});

const addressSchema = z.object({
  label: z.string().max(40).optional(),
  recipientName: z.string().min(1).max(80),
  phone: z.string().min(9).max(20),
  nationalAddress: z.string().max(20).optional(),
  city: z.string().min(1).max(80),
  district: z.string().max(80).optional(),
  street: z.string().min(1).max(120),
  building: z.string().max(40).optional(),
  postalCode: z.string().max(12).optional(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  isDefault: z.boolean().optional(),
});

usersRouter.use(requireAuth);

usersRouter.patch(
  '/me',
  validate({ body: profileSchema }),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: req.body,
    });
    res.json({ user: publicUser(user) });
  }),
);

usersRouter.get(
  '/me/addresses',
  asyncHandler(async (req, res) => {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ data: addresses });
  }),
);

usersRouter.post(
  '/me/addresses',
  validate({ body: addressSchema }),
  asyncHandler(async (req, res) => {
    if (req.body.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.id },
        data: { isDefault: false },
      });
    }
    const address = await prisma.address.create({
      data: { ...req.body, userId: req.user.id },
    });
    res.status(201).json({ address });
  }),
);

usersRouter.patch(
  '/me/addresses/:id',
  validate({
    params: z.object({ id: z.string() }),
    body: addressSchema.partial(),
  }),
  asyncHandler(async (req, res) => {
    const existing = await prisma.address.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) throw notFound('Address not found');
    if (req.body.isDefault) {
      await prisma.address.updateMany({
        where: { userId: req.user.id },
        data: { isDefault: false },
      });
    }
    const address = await prisma.address.update({
      where: { id: existing.id },
      data: req.body,
    });
    res.json({ address });
  }),
);

usersRouter.delete(
  '/me/addresses/:id',
  validate({ params: z.object({ id: z.string() }) }),
  asyncHandler(async (req, res) => {
    const existing = await prisma.address.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) throw notFound('Address not found');
    await prisma.address.delete({ where: { id: existing.id } });
    res.json({ ok: true });
  }),
);
