import { logger } from '../../lib/logger.js';

const lastMessages = new Map();

export const consoleSmsProvider = {
  name: 'console',
  async sendOtp({ phone, code }) {
    lastMessages.set(phone, { phone, code, sentAt: new Date().toISOString() });
    logger.info({ phone, code }, 'DEV SMS OTP');
    return { provider: 'console', id: `console-${Date.now()}` };
  },
  getLastMessage(phone) {
    return lastMessages.get(phone) || null;
  },
};
