import {
  getExpressApp,
  proxyToApi,
  remapApiRequestUrl,
  shouldEmbedApi,
} from '../../lib/hostedExpress.js';

export const config = {
  api: {
    bodyParser: false,
    externalResolver: true,
    responseLimit: false,
  },
};

export default async function handler(req, res) {
  try {
    req.url = remapApiRequestUrl(req.url);

    if (!shouldEmbedApi()) {
      proxyToApi(req, res);
      return;
    }

    const app = await getExpressApp();
    app(req, res);
  } catch (error) {
    console.error('hosted api handler failed', error);
    if (res.headersSent) return;
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: {
          code: 'API_BOOT_FAILED',
          message: error?.message || 'API failed to start',
        },
      }),
    );
  }
}
