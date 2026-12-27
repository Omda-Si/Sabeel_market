import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';

export const unifonicSmsProvider = {
  name: 'unifonic',
  async sendOtp({ phone, code }) {
    if (!env.smsApiKey) {
      throw new AppError(500, 'SMS_NOT_CONFIGURED', 'SMS_API_KEY is required for Unifonic');
    }
    const body = new URLSearchParams({
      AppSid: env.smsApiKey,
      Recipient: phone.replace('+', ''),
      Body: `رمز دخول سبيل: ${code}`,
      SenderID: env.smsSenderId,
    });
    const response = await fetch('https://el.cloud.unifonic.com/rest/SMS/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!response.ok) {
      throw new AppError(502, 'SMS_FAILED', 'Failed to send OTP');
    }
    return { provider: 'unifonic' };
  },
};
