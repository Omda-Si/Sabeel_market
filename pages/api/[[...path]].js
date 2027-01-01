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
  req.url = remapApiRequestUrl(req.url);

  if (!shouldEmbedApi()) {
    proxyToApi(req, res);
    return;
  }

  const app = await getExpressApp();
  app(req, res);
}
