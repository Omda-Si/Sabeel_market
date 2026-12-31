import { env } from '../../config/env.js';
import { paymentsUnavailable } from '../../lib/errors.js';
import { mockPaymentProvider } from './mock.js';
import { moyasarPaymentProvider } from './moyasar.js';

export function getPaymentProvider() {
  if (env.paymentProvider === 'moyasar') return moyasarPaymentProvider;
  if (env.paymentProvider === 'mock' && !env.isProd) return mockPaymentProvider;
  throw paymentsUnavailable();
}
