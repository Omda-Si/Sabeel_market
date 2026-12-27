import { mockShippingProvider } from './mock.js';

export function getShippingProvider() {
  // Torod / OTO adapters plug in here when credentials exist.
  return mockShippingProvider;
}
