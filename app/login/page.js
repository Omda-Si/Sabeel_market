'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, t } from '@/lib/api';
import { useAuth, useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { Field } from '@/components/ui/Field';

const DEMO_ACCOUNTS = [
  { phone: '+966500000001', labelAr: 'مشرف', labelEn: 'Admin' },
  { phone: '+966500000002', labelAr: 'مشتري', labelEn: 'Buyer' },
  { phone: '+966500000003', labelAr: 'بائع عائلي', labelEn: 'Family seller' },
  { phone: '+966500000004', labelAr: 'جمعية', labelEn: 'NGO' },
  { phone: '+966500000005', labelAr: 'مشتري إضافي', labelEn: 'Extra buyer' },
];

export default function LoginPage() {
  const { locale } = useLocale();
  const { login } = useAuth();
  const router = useRouter();
  const [phone, setPhone] = useState('+966');
  const [code, setCode] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [nextPath, setNextPath] = useState('/');

  useEffect(() => {
    const value = new URLSearchParams(window.location.search).get('next');
    if (value && value.startsWith('/') && !value.startsWith('//')) setNextPath(value);
  }, []);

  async function requestOtp(event) {
    event.preventDefault();
    setError('');
    try {
      await api('/api/v1/auth/otp/request', { method: 'POST', body: { phone }, token: null });
      setSent(true);
    } catch (err) {
      setError(err);
    }
  }

  async function verify(event) {
    event.preventDefault();
    setError('');
    try {
      const session = await api('/api/v1/auth/otp/verify', {
        method: 'POST',
        body: { phone, code },
        token: null,
      });
      await login(session);
      router.push(nextPath);
    } catch (err) {
      setError(err);
    }
  }

  return (
    <div className="shell section">
      <div className="auth-layout">
        <div className="auth-visual">
          <img
            src="/media/prayer.jpg"
            alt={t(locale, 'ركن صلاة في بيت هادئ', 'A quiet prayer corner at home')}
          />
        </div>
        <div className="form auth-card">
          <div className="kicker">
            {t(locale, 'المملكة العربية السعودية', 'Kingdom of Saudi Arabia')}
          </div>
          <h1 className="page-title">
            {t(locale, 'الدخول برقم الجوال', 'Sign in with your phone')}
          </h1>
          <p className="lede">
            {t(
              locale,
              'أدخل رقمك بصيغة +966، ثم رمز التحقق الذي يصلك.',
              'Enter your number in +966 format, then the verification code you receive.',
            )}
          </p>
          <div
            className="muted"
            style={{ marginBottom: 16, fontSize: '0.92rem', lineHeight: 1.55 }}
          >
            <strong>{t(locale, 'حسابات التجربة', 'Demo accounts')}</strong>
            <ul style={{ margin: '8px 0 0', paddingInlineStart: '1.2rem' }}>
              {DEMO_ACCOUNTS.map((account) => (
                <li key={account.phone} dir="ltr">
                  {account.phone} · {t(locale, account.labelAr, account.labelEn)}
                </li>
              ))}
            </ul>
            <p style={{ margin: '8px 0 0' }}>
              {t(locale, 'رمز التجربة لهذه الأرقام: 123456', 'Demo OTP for these numbers: 123456')}
            </p>
          </div>
          <form onSubmit={sent ? verify : requestOtp}>
            <Field label={t(locale, 'رقم الجوال', 'Phone')}>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                inputMode="tel"
                autoComplete="tel"
                dir="ltr"
                required
              />
            </Field>
            {sent ? (
              <Field label={t(locale, 'رمز التحقق', 'OTP')}>
                <input
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                />
              </Field>
            ) : null}
            {error ? <StatusMessage error={error} /> : null}
            <button className="primary-btn" type="submit">
              {sent ? t(locale, 'تأكيد', 'Verify') : t(locale, 'إرسال الرمز', 'Send code')}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
