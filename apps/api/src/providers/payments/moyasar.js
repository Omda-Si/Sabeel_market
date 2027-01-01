import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { timingSafeEqual } from '../../lib/crypto.js';

function authHeader() {
  if (!env.moyasarSecretKey) {
    throw new AppError(500, 'PAYMENTS_NOT_CONFIGURED', 'MOYASAR_SECRET_KEY is required');
  }
  return `Basic ${Buffer.from(`${env.moyasarSecretKey}:`).toString('base64')}`;
}

export const moyasarPaymentProvider = {
  name: 'moyasar',
  async createCheckout({ paymentId, amountHalalas, orderId, description }) {
    const response = await fetch(`${env.moyasarApiBase}/invoices`, {
      method: 'POST',
      headers: {
        Authorization: authHeader(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountHalalas,
        currency: 'SAR',
        description: description || `Sabeel order ${orderId}`,
        callback_url: undefined,
        metadata: { paymentId, orderId },
      }),
    });
    if (!response.ok) {
      const text = await response.text();
      throw new AppError(
        502,
        'PAYMENT_PROVIDER_ERROR',
        'Moyasar invoice creation failed',
        env.isProd ? undefined : { text },
      );
    }
    const invoice = await response.json();
    return {
      provider: 'moyasar',
      providerRef: invoice.id,
      checkoutUrl: invoice.url,
      publishableKey: env.moyasarPublishableKey,
      amountHalalas,
      orderId,
    };
  },
  verifyWebhook({ body, headers }) {
    if (!env.moyasarWebhookSecret) return false;
    const incoming = headers?.['x-webhook-secret'] || body?.secret_token || '';
    if (!incoming) return false;
    return timingSafeEqual(String(incoming), env.moyasarWebhookSecret);
  },
  parseWebhook(body) {
    const data = body?.data || body;
    const statusMap = {
      paid: 'PAID',
      failed: 'FAILED',
      refunded: 'REFUNDED',
    };
    const amount = Number(data.amount);
    return {
      eventId: body.id || data.id,
      paymentRef: data.id,
      status: statusMap[data.status] || String(data.status || '').toUpperCase(),
      amountHalalas: Number.isInteger(amount) ? amount : null,
      currency: data.currency || body.currency || null,
    };
  },
};
