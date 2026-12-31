import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../../.env') });

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

const nodeEnv = process.env.NODE_ENV || 'development';

export const env = {
  nodeEnv,
  isProd: nodeEnv === 'production',
  isTest: nodeEnv === 'test',
  port: Number(process.env.API_PORT || process.env.PORT || 4000),
  logLevel: process.env.LOG_LEVEL || (nodeEnv === 'test' ? 'silent' : 'info'),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000,http://127.0.0.1:3000',
  databaseUrl: required('DATABASE_URL', nodeEnv === 'test' ? process.env.DATABASE_URL : undefined),
  redisUrl: process.env.REDIS_URL || '',
  jwtAccessSecret: required(
    'JWT_ACCESS_SECRET',
    nodeEnv === 'production' ? undefined : 'dev-access-secret-change-me',
  ),
  jwtRefreshSecret: required(
    'JWT_REFRESH_SECRET',
    nodeEnv === 'production' ? undefined : 'dev-refresh-secret-change-me',
  ),
  jwtAccessTtl: process.env.JWT_ACCESS_TTL || '15m',
  jwtRefreshTtl: process.env.JWT_REFRESH_TTL || '30d',
  otpTtlSeconds: Number(process.env.OTP_TTL_SECONDS || 300),
  otpDevCode: process.env.OTP_DEV_CODE || '',
  demoAccountsEnabled: ['1', 'true', 'yes'].includes(
    String(process.env.DEMO_ACCOUNTS_ENABLED || '').toLowerCase(),
  ),
  smsProvider: process.env.SMS_PROVIDER || 'console',
  smsApiKey: process.env.SMS_API_KEY || '',
  smsSenderId: process.env.SMS_SENDER_ID || 'SABEEL',
  paymentProvider:
    process.env.PAYMENT_PROVIDER || (nodeEnv === 'production' ? '' : 'mock'),
  maxUploadBytes: Number(process.env.MAX_UPLOAD_BYTES || 5 * 1024 * 1024),
  moyasarSecretKey: process.env.MOYASAR_SECRET_KEY || '',
  moyasarPublishableKey: process.env.MOYASAR_PUBLISHABLE_KEY || '',
  moyasarWebhookSecret:
    process.env.MOYASAR_WEBHOOK_SECRET || (nodeEnv === 'production' ? '' : 'dev-webhook-secret'),
  moyasarApiBase: process.env.MOYASAR_API_BASE || 'https://api.moyasar.com/v1',
  shippingProvider: process.env.SHIPPING_PROVIDER || 'mock',
  shippingApiKey: process.env.SHIPPING_API_KEY || '',
  shippingApiBase: process.env.SHIPPING_API_BASE || '',
  storageProvider: process.env.STORAGE_PROVIDER || 'local',
  storageLocalDir: process.env.STORAGE_LOCAL_DIR || path.resolve(__dirname, '../../uploads'),
  storagePublicBaseUrl: process.env.STORAGE_PUBLIC_BASE_URL || '/uploads',
  searchProvider: process.env.SEARCH_PROVIDER || 'postgres',
  defaultCommissionBps: Number(process.env.DEFAULT_COMMISSION_BPS || 1000),
  vatBps: Number(process.env.VAT_BPS || 1500),
  defaultShippingHalalas: Number(process.env.DEFAULT_SHIPPING_HALALAS || 1500),
};
