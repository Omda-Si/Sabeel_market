'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, t } from '@/lib/api';
import { useAuth, useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';

export default function SellerApplyPage() {
  const { locale } = useLocale();
  const { user } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    type: 'FAMILY',
    nameAr: '',
    nameEn: '',
    storyAr: '',
    storyEn: '',
    registrationNumber: '',
  });
  const [error, setError] = useState('');

  async function submit(event) {
    event.preventDefault();
    try {
      await api('/api/v1/sellers/apply', { method: 'POST', body: form });
      router.push('/seller');
    } catch (err) {
      setError(err);
    }
  }

  if (!user)
    return (
      <div className="shell section">{t(locale, 'سجّل الدخول للتقديم.', 'Sign in to apply.')}</div>
    );

  return (
    <div className="shell section" style={{ maxWidth: 680 }}>
      <h1 className="page-title">{t(locale, 'طلب فتح متجر', 'Apply to sell')}</h1>
      <form className="form" onSubmit={submit}>
        <label>
          {t(locale, 'النوع', 'Type')}
          <select
            value={form.type}
            onChange={(event) => setForm({ ...form, type: event.target.value })}
          >
            <option value="FAMILY">{t(locale, 'أسرة منتجة', 'Family')}</option>
            <option value="NGO">{t(locale, 'جمعية', 'NGO')}</option>
          </select>
        </label>
        <label>
          {t(locale, 'الاسم بالعربية', 'Arabic name')}
          <input
            value={form.nameAr}
            onChange={(event) => setForm({ ...form, nameAr: event.target.value })}
          />
        </label>
        <label>
          {t(locale, 'الاسم بالإنجليزية', 'English name')}
          <input
            value={form.nameEn}
            onChange={(event) => setForm({ ...form, nameEn: event.target.value })}
          />
        </label>
        {form.type === 'NGO' ? (
          <label>
            {t(locale, 'رقم التسجيل', 'Registration number')}
            <input
              value={form.registrationNumber}
              onChange={(event) => setForm({ ...form, registrationNumber: event.target.value })}
            />
          </label>
        ) : null}
        {error ? <StatusMessage error={error} /> : null}
        <button className="primary-btn" type="submit">
          {t(locale, 'إرسال الطلب', 'Submit application')}
        </button>
      </form>
    </div>
  );
}
