import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/db.js';
import { badRequest, unauthorized } from '../../lib/errors.js';
import { normalizeSaudiPhone } from '../../lib/phone.js';
import { randomOtp, randomToken, sha256 } from '../../lib/crypto.js';
import { getSmsProvider } from '../../providers/sms/index.js';
import { signAccessToken } from '../../middleware/auth.js';

/** Only this seeded buyer may use the shared demo OTP in production. */
export const DEMO_BUYER_PHONE = '+966500000002';

export function isDemoBuyerPhone(phone) {
  return phone === DEMO_BUYER_PHONE;
}

function refreshExpiryDate() {
  const days = env.jwtRefreshTtl.endsWith('d') ? Number(env.jwtRefreshTtl.slice(0, -1)) : 30;
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

function demoLoginAllowed(phone) {
  return env.demoAccountsEnabled && isDemoBuyerPhone(phone) && Boolean(env.otpDevCode);
}

export async function requestOtp(phoneInput) {
  const phone = normalizeSaudiPhone(phoneInput);
  if (!phone) throw badRequest('Enter a valid Saudi mobile number');

  const consoleSms = env.smsProvider === 'console';
  const allowDemo = demoLoginAllowed(phone);

  if (env.isProd && consoleSms && !allowDemo) {
    throw badRequest('SMS sign-in not available yet');
  }

  const useFixedCode = (!env.isProd && Boolean(env.otpDevCode)) || (env.isProd && allowDemo);
  const code = useFixedCode ? env.otpDevCode : randomOtp();
  await prisma.otpChallenge.create({
    data: {
      phone,
      codeHash: sha256(`${phone}:${code}`),
      expiresAt: new Date(Date.now() + env.otpTtlSeconds * 1000),
    },
  });

  await getSmsProvider().sendOtp({ phone, code });
  return {
    phone,
    expiresIn: env.otpTtlSeconds,
    ...(!env.isProd && consoleSms && !useFixedCode
      ? { devHint: 'OTP is written to API logs when SMS_PROVIDER=console' }
      : {}),
  };
}

export async function verifyOtp({ phone: phoneInput, code, name, locale }) {
  const phone = normalizeSaudiPhone(phoneInput);
  if (!phone) throw badRequest('Enter a valid Saudi mobile number');

  if (env.isProd && env.smsProvider === 'console' && !demoLoginAllowed(phone)) {
    throw badRequest('SMS sign-in not available yet');
  }

  const challenge = await prisma.otpChallenge.findFirst({
    where: { phone, consumedAt: null },
    orderBy: { createdAt: 'desc' },
  });
  if (!challenge || challenge.expiresAt < new Date()) {
    throw unauthorized('OTP expired or not found');
  }
  if (challenge.attempts >= 5) {
    throw unauthorized('Too many invalid OTP attempts');
  }

  const matches = challenge.codeHash === sha256(`${phone}:${code}`);
  if (!matches) {
    await prisma.otpChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    });
    throw unauthorized('Invalid OTP');
  }

  await prisma.otpChallenge.update({
    where: { id: challenge.id },
    data: { consumedAt: new Date() },
  });

  const isSharedDemoBuyer = env.isProd && isDemoBuyerPhone(phone);
  const user = await prisma.user.upsert({
    where: { phone },
    update: {
      ...(name && !isSharedDemoBuyer ? { name } : {}),
      ...(locale ? { locale } : {}),
      ...(isSharedDemoBuyer ? { roles: ['BUYER'], name: 'Shared demo buyer' } : {}),
    },
    create: {
      phone,
      name: isSharedDemoBuyer ? 'Shared demo buyer' : name || null,
      locale: locale || 'ar',
      roles: ['BUYER'],
    },
  });

  return issueTokens(user);
}

export async function issueTokens(user) {
  const refreshToken = randomToken();
  await prisma.refreshToken.create({
    data: {
      userId: user.id,
      tokenHash: sha256(refreshToken),
      expiresAt: refreshExpiryDate(),
    },
  });
  return {
    user: publicUser(user),
    accessToken: signAccessToken(user),
    refreshToken,
    tokenType: 'Bearer',
  };
}

export async function refreshSession(refreshToken) {
  const stored = await prisma.refreshToken.findUnique({
    where: { tokenHash: sha256(refreshToken) },
    include: { user: true },
  });
  if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
    throw unauthorized('Invalid refresh token');
  }
  await prisma.refreshToken.update({
    where: { id: stored.id },
    data: { revokedAt: new Date() },
  });
  return issueTokens(stored.user);
}

export async function logout(refreshToken) {
  if (!refreshToken) return;
  await prisma.refreshToken.updateMany({
    where: { tokenHash: sha256(refreshToken), revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export function publicUser(user) {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    locale: user.locale,
    roles: user.roles,
  };
}

export function peekAccessToken(token) {
  return jwt.verify(token, env.jwtAccessSecret);
}
