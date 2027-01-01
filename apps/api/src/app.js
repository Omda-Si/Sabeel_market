import express from 'express';
import path from 'node:path';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { prisma } from './lib/db.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { openApiSpec } from './docs/openapi.js';
import { contentTypeForUploadKey } from './providers/storage/index.js';
import { authRouter } from './modules/auth/routes.js';
import { usersRouter } from './modules/users/routes.js';
import { catalogRouter } from './modules/catalog/routes.js';
import { sellersRouter } from './modules/sellers/routes.js';
import { cartRouter } from './modules/cart/routes.js';
import { checkoutRouter } from './modules/checkout/routes.js';
import { ordersRouter } from './modules/orders/routes.js';
import { paymentsRouter } from './modules/payments/routes.js';
import { adminRouter } from './modules/admin/routes.js';
import { uploadsRouter } from './modules/uploads/routes.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(
    helmet({
      contentSecurityPolicy: env.isProd ? undefined : false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        const allowed = env.corsOrigin.split(',').map((value) => value.trim());
        if (allowed.includes('*') || allowed.includes(origin)) {
          callback(null, true);
          return;
        }
        const local = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin);
        let hosted = false;
        try {
          hosted = /\.apps\.grok\.bot$/i.test(new URL(origin).hostname);
        } catch {
          hosted = false;
        }
        callback(null, local || hosted);
      },
      credentials: true,
    }),
  );
  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    }),
  );
  app.use(pinoHttp({ logger, autoLogging: !env.isTest }));
  app.use(apiLimiter);

  async function health(_req, res) {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ ok: true, service: 'sabeel-api' });
  }

  app.get('/health', health);
  app.get('/api/v1/health', health);

  if (!env.isProd) {
    app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));
    app.get('/docs.json', (_req, res) => res.json(openApiSpec));
  }

  app.use('/uploads', (req, res) => {
    if (req.path === '/documents' || req.path.startsWith('/documents/')) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found' } });
      return;
    }
    if (!/\.(jpe?g|png|webp)$/i.test(req.path)) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found' } });
      return;
    }

    const relative = decodeURIComponent(req.path.replace(/^\/+/, ''));
    const root = path.resolve(env.storageLocalDir);
    const absolute = path.resolve(root, relative);
    if (absolute !== root && !absolute.startsWith(`${root}${path.sep}`)) {
      res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found' } });
      return;
    }

    const mime = contentTypeForUploadKey(absolute);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Security-Policy', "default-src 'none'");
    if (mime) res.type(mime);
    res.sendFile(absolute, (error) => {
      if (error) {
        res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Not found' } });
      }
    });
  });

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/users', usersRouter);
  app.use('/api/v1', catalogRouter);
  app.use('/api/v1/sellers', sellersRouter);
  app.use('/api/v1/cart', cartRouter);
  app.use('/api/v1/checkout', checkoutRouter);
  app.use('/api/v1/orders', ordersRouter);
  app.use('/api/v1/payments', paymentsRouter);
  app.use('/api/v1/admin', adminRouter);
  app.use('/api/v1/uploads', uploadsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
