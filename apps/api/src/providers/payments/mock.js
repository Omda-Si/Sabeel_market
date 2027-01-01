import { env } from '../../config/env.js';
import { randomToken, timingSafeEqual } from '../../lib/crypto.js';

export const mockPaymentProvider = {
  name: 'mock',
  async createCheckout({ paymentId, amountHalalas, orderId }) {
    const providerRef = `mock_${randomToken(8)}`;
    return {
      provider: 'mock',
      providerRef,
      checkoutUrl: `/api/v1/payments/mock/complete?paymentId=${paymentId}`,
      publishableKey: null,
      amountHalalas,
      orderId,
    };
  },
  verifyWebhook({ body, headers }) {
    const incoming = headers['x-webhook-secret'] || body?.secret_token || '';
    if (!env.moyasarWebhookSecret) return false;
    return timingSafeEqual(String(incoming), env.moyasarWebhookSecret);
  },
  parseWebhook(body) {
    const amount = Number(body.amountHalalas);
    return {
      eventId: body.id || body.eventId,
      paymentRef: body.paymentRef || body.providerRef,
      status: body.status,
      amountHalalas: Number.isInteger(amount) ? amount : null,
      currency: body.currency || 'SAR',
    };
  },
};
