import { randomToken } from '../../lib/crypto.js';

export const mockShippingProvider = {
  name: 'mock',
  async createShipment({ sellerOrderId, city }) {
    return {
      courier: 'MOCK-SMSA',
      trackingNumber: `SB${randomToken(5).toUpperCase()}`,
      status: 'LABEL_CREATED',
      labelUrl: `https://example.invalid/labels/${sellerOrderId}.pdf`,
      events: [{ status: 'LABEL_CREATED', city, at: new Date().toISOString() }],
    };
  },
};
