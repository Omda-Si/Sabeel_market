'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, t } from '@/lib/api';
import { useAuth, useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';

export default function LoginPage() {
  const { locale } = useLocale();
  const { login } = useAuth();
  const router = useRouter();
  const [phone, setPhone] = useState('+966500000002');
  const [code, setCode] = useState('123456');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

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
      router.push('/');
    } catch (err) {
      setError(err);
    }
  }

  return (
    <div className="shell section" style={{ maxWidth: 520 }}>
      <h1 className="page-title">{t(locale, 'الدخول برقم الجوال', 'Sign in with your phone')}</h1>
      <form className="form" onSubmit={sent ? verify : requestOtp}>
        <label>
          {t(locale, 'رقم الجوال', 'Phone')}
          <input value={phone} onChange={(event) => setPhone(event.target.value)} />
        </label>
        {sent ? (
          <label>
            {t(locale, 'رمز التحقق', 'OTP')}
            <input value={code} onChange={(event) => setCode(event.target.value)} />
          </label>
        ) : null}
        {error ? <StatusMessage error={error} /> : null}
        <button className="primary-btn" type="submit">
          {sent ? t(locale, 'تأكيد', 'Verify') : t(locale, 'إرسال الرمز', 'Send code')}
        </button>
      </form>
    </div>
  );
}
