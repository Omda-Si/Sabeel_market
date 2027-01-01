'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, t } from '@/lib/api';
import { useAuth, useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

export default function SellerApplyPage() {
  const { locale } = useLocale();
  const { user, ready } = useAuth();
  const router = useRouter();
  const [causes, setCauses] = useState([]);
  const [form, setForm] = useState({
    type: 'FAMILY',
    nameAr: '',
    nameEn: '',
    storyAr: '',
    storyEn: '',
    registrationNumber: '',
    payoutIban: '',
    causeIds: [],
  });
  const [error, setError] = useState('');

  useEffect(() => {
    api('/api/v1/causes').then((data) => setCauses(data.data));
  }, []);

  function toggleCause(id) {
    setForm((current) => ({
      ...current,
      causeIds: current.causeIds.includes(id)
        ? current.causeIds.filter((item) => item !== id)
        : [...current.causeIds, id],
    }));
  }

  async function submit(event) {
    event.preventDefault();
    try {
      await api('/api/v1/sellers/apply', { method: 'POST', body: form });
      router.push('/seller');
    } catch (err) {
      setError(err);
    }
  }

  if (!ready) return <div className="shell section skeleton" style={{ height: 180 }} />;
  if (!user) {
    return (
      <div className="shell">
        <PageHeader
          title={t(locale, 'طلب فتح متجر', 'Apply to sell')}
          lede={t(locale, 'سجّل الدخول للتقديم.', 'Sign in to apply.')}
        />
        <div className="section" style={{ paddingTop: 0 }}>
          <Button href="/login">{t(locale, 'دخول', 'Sign in')}</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'البائعون', 'Sellers')}
        title={t(locale, 'طلب فتح متجر', 'Apply to sell')}
        lede={t(
          locale,
          'أخبرينا من أنتِ، وما القصة التي يحملها متجرك، والقضايا التي يدعمها عملك.',
          'Tell us who you are, the story your store carries, and the causes your work supports.',
        )}
      />
      <div className="section" style={{ paddingTop: 0, maxWidth: 680 }}>
        <form className="form" onSubmit={submit}>
          <Field label={t(locale, 'النوع', 'Type')}>
            <select
              value={form.type}
              onChange={(event) => setForm({ ...form, type: event.target.value })}
            >
              <option value="FAMILY">{t(locale, 'أسرة منتجة', 'Family')}</option>
              <option value="NGO">{t(locale, 'جمعية', 'NGO')}</option>
            </select>
          </Field>
          <Field label={t(locale, 'الاسم بالعربية', 'Arabic name')}>
            <input
              value={form.nameAr}
              onChange={(event) => setForm({ ...form, nameAr: event.target.value })}
              required
            />
          </Field>
          <Field label={t(locale, 'الاسم بالإنجليزية', 'English name')}>
            <input
              value={form.nameEn}
              onChange={(event) => setForm({ ...form, nameEn: event.target.value })}
              required
            />
          </Field>
          <Field label={t(locale, 'قصة المتجر بالعربية', 'Store story in Arabic')}>
            <textarea
              value={form.storyAr}
              onChange={(event) => setForm({ ...form, storyAr: event.target.value })}
            />
          </Field>
          <Field label={t(locale, 'قصة المتجر بالإنجليزية', 'Store story in English')}>
            <textarea
              value={form.storyEn}
              onChange={(event) => setForm({ ...form, storyEn: event.target.value })}
            />
          </Field>
          {form.type === 'NGO' ? (
            <Field label={t(locale, 'رقم التسجيل', 'Registration number')}>
              <input
                value={form.registrationNumber}
                onChange={(event) => setForm({ ...form, registrationNumber: event.target.value })}
                required
              />
            </Field>
          ) : null}
          <Field
            label={t(locale, 'الآيبان للتحويل', 'Payout IBAN')}
            hint={t(locale, 'يُستخدم لاحقاً لتحويل المستحقات.', 'Used later for payouts.')}
          >
            <input
              value={form.payoutIban}
              onChange={(event) => setForm({ ...form, payoutIban: event.target.value })}
            />
          </Field>
          <fieldset style={{ border: 0, padding: 0, margin: '0 0 16px' }}>
            <legend className="field-label">
              {t(locale, 'القضايا التي تدعمينها', 'Causes you support')}
            </legend>
            {causes.map((cause) => (
              <label
                key={cause.id}
                style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}
              >
                <input
                  type="checkbox"
                  checked={form.causeIds.includes(cause.id)}
                  onChange={() => toggleCause(cause.id)}
                  style={{ width: 18, minHeight: 18, margin: 0 }}
                />
                {t(locale, cause.labelAr, cause.labelEn)}
              </label>
            ))}
          </fieldset>
          {error ? <StatusMessage error={error} /> : null}
          <button className="primary-btn" type="submit">
            {t(locale, 'إرسال الطلب', 'Submit application')}
          </button>
        </form>
      </div>
    </div>
  );
}
