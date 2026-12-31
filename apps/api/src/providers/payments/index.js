import { env } from '../../config/env.js';
import { badRequest } from '../../lib/errors.js';
import { mockPaymentProvider } from './mock.js';
import { moyasarPaymentProvider } from './moyasar.js';

export function getPaymentProvider() {
  if (env.paymentProvider === 'moyasar') return moyasarPaymentProvider;
  if (env.paymentProvider === 'mock') {
    if (env.isProd) throw badRequest('Mock payments are disabled in production');
    return mockPaymentProvider;
  }
  throw badRequest('Payments are not configured');
}
