process.env.NODE_ENV = 'test';
if (!String(process.env.DATABASE_URL || '').includes('sabeel_test')) {
  process.env.DATABASE_URL = 'postgresql://sabeel:sabeel@127.0.0.1:5432/sabeel_test';
}
process.env.JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'test-access-secret-change-me';
process.env.JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'test-refresh-secret-change-me';
process.env.OTP_DEV_CODE = process.env.OTP_DEV_CODE || '123456';
process.env.SMS_PROVIDER = 'console';
process.env.PAYMENT_PROVIDER = 'mock';
process.env.SHIPPING_PROVIDER = 'mock';
process.env.STORAGE_PROVIDER = 'local';
process.env.SEARCH_PROVIDER = 'postgres';
process.env.MOYASAR_WEBHOOK_SECRET = process.env.MOYASAR_WEBHOOK_SECRET || 'test-webhook-secret';
process.env.LOG_LEVEL = 'silent';
process.env.CORS_ORIGIN = 'http://localhost:3000';
