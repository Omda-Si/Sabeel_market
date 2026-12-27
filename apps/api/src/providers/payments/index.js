import { env } from '../../config/env.js';
import { mockPaymentProvider } from './mock.js';
import { moyasarPaymentProvider } from './moyasar.js';

export function getPaymentProvider() {
  if (env.paymentProvider === 'moyasar') return moyasarPaymentProvider;
  return mockPaymentProvider;
}
