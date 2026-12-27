import { randomToken } from '../../lib/crypto.js';

export const mockPaymentProvider = {
  name: 'mock',
  async createCheckout({ paymentId, amountHalalas, orderId }) {
    const providerRef = `mock_${randomToken(8)}`;
    return {
      provider: 'mock',
      providerRef,
      checkoutUrl: `http://localhost:4000/api/v1/payments/mock/complete?paymentId=${paymentId}`,
      publishableKey: null,
      amountHalalas,
      orderId,
    };
  },
  verifyWebhook({ body, headers }) {
    const secret = headers['x-webhook-secret'] || body?.secret_token;
    return Boolean(secret);
  },
  parseWebhook(body) {
    return {
      eventId: body.id || body.eventId,
      paymentRef: body.paymentRef || body.providerRef,
      status: body.status,
      amountHalalas: body.amountHalalas,
    };
  },
};
