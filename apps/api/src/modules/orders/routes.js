import { Router } from 'express';
import { prisma } from '../../lib/db.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { notFound } from '../../lib/errors.js';
import { requireAuth } from '../../middleware/auth.js';
import { serializeOrder } from '../checkout/service.js';

export const ordersRouter = Router();

ordersRouter.use(requireAuth);

ordersRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const orders = await prisma.order.findMany({
      where: { buyerId: req.user.id },
      include: { sellerOrders: { include: { items: true, shipment: true } } },
      orderBy: { createdAt: 'desc' },
    });
    res.json({ data: orders.map(serializeOrder) });
  }),
);

ordersRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findFirst({
      where: { id: req.params.id, buyerId: req.user.id },
      include: { sellerOrders: { include: { items: true, shipment: true } }, payments: true },
    });
    if (!order) throw notFound('Order not found');
    res.json({ order: serializeOrder(order), payments: order.payments });
  }),
);
