import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { AppError } from '../lib/errors.js';

export function notFoundHandler(_req, _res, next) {
  next(new AppError(404, 'NOT_FOUND', 'Route not found'));
}

export function errorHandler(err, req, res, _next) {
  const status = err.status || 500;
  const hideDetails =
    env.isProd &&
    (status >= 500 ||
      err.code === 'PAYMENT_PROVIDER_ERROR' ||
      err.code === 'SMS_FAILED' ||
      err.code === 'PAYMENTS_NOT_CONFIGURED');
  const payload = {
    error: {
      code: err.code || 'INTERNAL_ERROR',
      message: status === 500 && env.isProd ? 'Internal server error' : err.message,
      ...(hideDetails || err.details === undefined ? {} : { details: err.details }),
    },
  };

  if (status >= 500) {
    logger.error({ err, path: req.path }, 'request failed');
  }

  res.status(status).json(payload);
}
