import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { prisma } from '../lib/db.js';
import { forbidden, unauthorized } from '../lib/errors.js';
import { asyncHandler } from '../lib/asyncHandler.js';

export function signAccessToken(user) {
  return jwt.sign({ sub: user.id, roles: user.roles, phone: user.phone }, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessTtl,
  });
}

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    next();
    return;
  }
  try {
    const payload = jwt.verify(header.slice(7), env.jwtAccessSecret);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (user) req.user = user;
  } catch {
    // Ignore invalid tokens on optional routes.
  }
  next();
});

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    throw unauthorized('Missing access token');
  }
  try {
    const payload = jwt.verify(header.slice(7), env.jwtAccessSecret);
    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user) throw unauthorized('Invalid access token');
    req.user = user;
    next();
  } catch (error) {
    if (error.status) throw error;
    throw unauthorized('Invalid or expired access token');
  }
});

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      next(unauthorized());
      return;
    }
    const allowed = roles.some((role) => req.user.roles.includes(role));
    if (!allowed) {
      next(forbidden('Insufficient role'));
      return;
    }
    next();
  };
}

export function requireSellerRole(req, _res, next) {
  if (!req.user) {
    next(unauthorized());
    return;
  }
  if (
    req.user.roles.includes('SELLER') ||
    req.user.roles.includes('NGO') ||
    req.user.roles.includes('ADMIN')
  ) {
    next();
    return;
  }
  next(forbidden('Seller role required'));
}
