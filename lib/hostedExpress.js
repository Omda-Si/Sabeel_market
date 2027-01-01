import http from 'node:http';
import https from 'node:https';
import { URL } from 'node:url';

function applyHostedDefaults() {
  process.env.DEMO_ACCOUNTS_ENABLED = process.env.DEMO_ACCOUNTS_ENABLED || 'true';
  process.env.OTP_DEV_CODE = process.env.OTP_DEV_CODE || '123456';
  process.env.SABEEL_EMBED_API = process.env.SABEEL_EMBED_API || '1';
  // Same-origin browser calls do not need CORS. Never default to "*".
}

export function shouldEmbedApi() {
  if (process.env.SABEEL_EMBED_API === '0') return false;
  if (process.env.SABEEL_EMBED_API === '1') return true;
  if (process.env.CURSOR_APP_ID) return true;
  return process.env.NODE_ENV === 'production';
}

export function remapApiRequestUrl(url) {
  if (!url) return '/';
  if (url.startsWith('/api/_uploads')) {
    return url.replace(/^\/api\/_uploads/, '/uploads');
  }
  return url;
}

let preparePromise;
let expressApp;

async function prepareOnce() {
  if (preparePromise) return preparePromise;
  preparePromise = (async () => {
    applyHostedDefaults();

    // Build already runs migrate+seed (host-build.mjs). Avoid spawning prisma/npx
    // on every serverless cold start — that often 500s on the hosted runtime.
    if (process.env.SABEEL_RUNTIME_PREPARE === 'full') {
      const { prepareRuntime } = await import('../apps/api/src/bootstrap.js');
      await prepareRuntime();
      return;
    }

    if (!process.env.DATABASE_URL) {
      throw new Error('Missing required environment variable: DATABASE_URL');
    }

    try {
      const { ensureJwtSecrets } = await import('../apps/api/src/lib/hostedSecrets.js');
      await ensureJwtSecrets();
    } catch (error) {
      // First boot or missing tables: fall back to migrate/seed once.
      console.error('hosted secrets bootstrap failed; running full prepare', error);
      const { prepareRuntime } = await import('../apps/api/src/bootstrap.js');
      await prepareRuntime();
    }
  })().catch((error) => {
    preparePromise = undefined;
    throw error;
  });
  return preparePromise;
}

export async function getExpressApp() {
  await prepareOnce();
  if (!expressApp) {
    const { createApp } = await import('../apps/api/src/app.js');
    expressApp = createApp();
  }
  return expressApp;
}

export async function warmHostedExpress() {
  if (!shouldEmbedApi()) return null;
  return getExpressApp();
}

export function proxyToApi(req, res) {
  const targetBase = process.env.API_PROXY_TARGET || 'http://127.0.0.1:4000';
  const target = new URL(req.url || '/', targetBase);
  const transport = target.protocol === 'https:' ? https : http;
  const headers = { ...req.headers, host: target.host };

  const upstream = transport.request(
    {
      protocol: target.protocol,
      hostname: target.hostname,
      port: target.port || (target.protocol === 'https:' ? 443 : 80),
      path: `${target.pathname}${target.search}`,
      method: req.method,
      headers,
    },
    (incoming) => {
      res.writeHead(incoming.statusCode || 502, incoming.headers);
      incoming.pipe(res);
    },
  );

  upstream.on('error', (error) => {
    if (!res.headersSent) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: {
            code: 'API_PROXY_ERROR',
            message: error.message || 'Upstream API unavailable',
          },
        }),
      );
    } else {
      res.end();
    }
  });

  req.pipe(upstream);
}
