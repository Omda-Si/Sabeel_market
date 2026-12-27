import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/db.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { optionalAuth } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { addCartItem, resolveCart, serializeCart, updateCartItem } from './service.js';

export const cartRouter = Router();

cartRouter.use(optionalAuth);

function guestTokenFrom(req) {
  return req.headers['x-guest-token'] || req.query.guestToken;
}

cartRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const cart = await resolveCart({ user: req.user, guestToken: guestTokenFrom(req) });
    res.json({ cart: serializeCart(cart) });
  }),
);

cartRouter.post(
  '/items',
  validate({
    body: z.object({
      variantId: z.string(),
      quantity: z.number().int().positive().default(1),
    }),
  }),
  asyncHandler(async (req, res) => {
    const cart = await resolveCart({ user: req.user, guestToken: guestTokenFrom(req) });
    const updated = await addCartItem(cart, req.body);
    res.status(201).json({ cart: serializeCart(updated) });
  }),
);

cartRouter.patch(
  '/items/:id',
  validate({
    params: z.object({ id: z.string() }),
    body: z.object({ quantity: z.number().int() }),
  }),
  asyncHandler(async (req, res) => {
    const cart = await resolveCart({ user: req.user, guestToken: guestTokenFrom(req) });
    const updated = await updateCartItem(cart, req.params.id, req.body.quantity);
    res.json({ cart: serializeCart(updated) });
  }),
);

cartRouter.delete(
  '/items/:id',
  validate({ params: z.object({ id: z.string() }) }),
  asyncHandler(async (req, res) => {
    const cart = await resolveCart({ user: req.user, guestToken: guestTokenFrom(req) });
    const updated = await updateCartItem(cart, req.params.id, 0);
    res.json({ cart: serializeCart(updated) });
  }),
);

cartRouter.delete(
  '/',
  asyncHandler(async (req, res) => {
    const cart = await resolveCart({ user: req.user, guestToken: guestTokenFrom(req) });
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    const empty = await resolveCart({ user: req.user, guestToken: cart.guestToken });
    res.json({ cart: serializeCart(empty) });
  }),
);
