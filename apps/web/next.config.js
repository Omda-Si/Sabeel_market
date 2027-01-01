const embedApi =
  process.env.SABEEL_EMBED_API === '1' ||
  Boolean(process.env.CURSOR_APP_ID) ||
  (process.env.SABEEL_EMBED_API !== '0' && process.env.NODE_ENV === 'production');

const apiOrigin = process.env.API_PROXY_TARGET || 'http://127.0.0.1:4000';

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  serverExternalPackages: [
    '@prisma/client',
    'prisma',
    'express',
    'swagger-ui-express',
    'pino',
    'pino-http',
    'helmet',
    'cors',
    'express-rate-limit',
    'bullmq',
    'ioredis',
    'dotenv',
    'zod',
    'jsonwebtoken',
    'uuid',
  ],
  outputFileTracingIncludes: {
    '/api/**/*': [
      './node_modules/.prisma/**/*',
      './node_modules/@prisma/**/*',
      './apps/api/prisma/**/*',
    ],
  },
  async rewrites() {
    // Hosted/production: serve Express in-process via pages/api (no private hostname).
    if (embedApi) {
      return [{ source: '/uploads/:path*', destination: '/api/_uploads/:path*' }];
    }
    return [
      { source: '/api/:path*', destination: `${apiOrigin}/api/:path*` },
      { source: '/uploads/:path*', destination: `${apiOrigin}/uploads/:path*` },
    ];
  },
};

module.exports = nextConfig;
