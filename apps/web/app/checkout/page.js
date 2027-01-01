'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, formatSar, t } from '@/lib/api';
import { useAuth, useCart, useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

const emptyAddress = {
  recipientName: '',
  phone: '',
  city: '',
  district: '',
  street: '',
  building: '',
  nationalAddress: '',
};

export default function CheckoutPage() {
  const { locale } = useLocale();
  const { user, ready } = useAuth();
  const { cart, refreshCart } = useCart();
  const router = useRouter();
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState('');
  const [form, setForm] = useState(emptyAddress);
  const [error, setError] = useState('');
  const [paymentComingSoon, setPaymentComingSoon] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    api('/api/v1/users/me/addresses')
      .then((data) => {
        setAddresses(data.data);
        setAddressId(data.data[0]?.id || '');
      })
      .catch((err) => setError(err));
  }, [user]);

  async function saveAddress(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const saved = await api('/api/v1/users/me/addresses', {
        method: 'POST',
        body: { ...form, isDefault: true },
      });
      setAddresses((current) => [saved.address, ...current]);
      setAddressId(saved.address.id);
      setForm(emptyAddress);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function placeOrder(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setPaymentComingSoon(false);
    try {
      const checkout = await api('/api/v1/checkout', {
        method: 'POST',
        body: { addressId },
      });
      if (checkout.payment?.provider === 'mock' && checkout.payment?.status !== 'PAID') {
        await api('/api/v1/payments/mock/complete', {
          method: 'POST',
          body: { paymentId: checkout.payment.id },
        });
      } else if (checkout.payment?.checkoutUrl && checkout.payment?.status !== 'PAID') {
        await refreshCart();
        window.location.assign(checkout.payment.checkoutUrl);
        return;
      }
      await refreshCart();
      router.push(`/orders/${checkout.order.id}`);
    } catch (err) {
      if (err?.details?.code === 'PAYMENTS_UNAVAILABLE' || err?.status === 503) {
        setPaymentComingSoon(true);
      } else {
        setError(err);
      }
    } finally {
      setBusy(false);
    }
  }

  if (!ready) {
    return <div className="shell section skeleton" style={{ height: 240 }} />;
  }

  if (!user) {
    return (
      <div className="shell">
        <PageHeader
          kicker={t(locale, 'خطوة أخيرة', 'Final step')}
          title={t(locale, 'إتمام الشراء', 'Checkout')}
          lede={t(locale, 'سجّل الدخول لإتمام الشراء.', 'Sign in to complete checkout.')}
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
        kicker={t(locale, 'خطوة أخيرة', 'Final step')}
        title={t(locale, 'إتمام الشراء', 'Checkout')}
        lede={t(
          locale,
          'اختر عنوان التوصيل. كل بائع يجهّز شحنته بعد تأكيد الدفع.',
          'Choose a delivery address. Each seller prepares their shipment after payment is confirmed.',
        )}
      />
      <div className="section checkout-layout" style={{ paddingTop: 0 }}>
        <div>
          {addresses.length ? (
            <form className="form" onSubmit={placeOrder}>
              <Field label={t(locale, 'عنوان التوصيل', 'Delivery address')}>
                <select value={addressId} onChange={(event) => setAddressId(event.target.value)}>
                  {addresses.map((address) => (
                    <option key={address.id} value={address.id}>
                      {address.recipientName} · {address.city} · {address.street}
                    </option>
                  ))}
                </select>
              </Field>
              <p className="muted">
                {t(
                  locale,
                  'بعد تأكيد الدفع يجهّز كل بائع شحنته على حدة.',
                  'After payment is confirmed, each seller prepares their own shipment.',
                )}
              </p>
              {paymentComingSoon ? (
                <div className="status-card" role="status">
                  <strong>
                    {t(locale, 'الدفع الإلكتروني قريباً', 'Online payment is coming soon')}
                  </strong>
                  <p>
                    {t(
                      locale,
                      'يمكنك متابعة التصفح وإضافة القطع إلى السلة حتى يتوفر الدفع.',
                      'You can keep browsing and adding items to your cart until checkout opens.',
                    )}
                  </p>
                </div>
              ) : null}
              {error ? <StatusMessage error={error} /> : null}
              <button
                className="primary-btn"
                disabled={!addressId || busy || paymentComingSoon}
                type="submit"
              >
                {t(locale, 'ادفع الآن', 'Pay now')}
              </button>
            </form>
          ) : (
            <form className="form" onSubmit={saveAddress}>
              <h2>{t(locale, 'أضف عنوان التوصيل', 'Add a delivery address')}</h2>
              <Field label={t(locale, 'اسم المستلم', 'Recipient name')}>
                <input
                  value={form.recipientName}
                  onChange={(event) => setForm({ ...form, recipientName: event.target.value })}
                  required
                />
              </Field>
              <Field label={t(locale, 'الجوال', 'Phone')}>
                <input
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                  required
                />
              </Field>
              <Field label={t(locale, 'المدينة', 'City')}>
                <input
                  value={form.city}
                  onChange={(event) => setForm({ ...form, city: event.target.value })}
                  required
                />
              </Field>
              <Field label={t(locale, 'الحي', 'District')}>
                <input
                  value={form.district}
                  onChange={(event) => setForm({ ...form, district: event.target.value })}
                />
              </Field>
              <Field label={t(locale, 'الشارع', 'Street')}>
                <input
                  value={form.street}
                  onChange={(event) => setForm({ ...form, street: event.target.value })}
                  required
                />
              </Field>
              <Field label={t(locale, 'المبنى', 'Building')}>
                <input
                  value={form.building}
                  onChange={(event) => setForm({ ...form, building: event.target.value })}
                />
              </Field>
              <Field label={t(locale, 'العنوان الوطني', 'National address')}>
                <input
                  value={form.nationalAddress}
                  onChange={(event) => setForm({ ...form, nationalAddress: event.target.value })}
                />
              </Field>
              {error ? <StatusMessage error={error} /> : null}
              <button className="primary-btn" disabled={busy} type="submit">
                {t(locale, 'حفظ العنوان', 'Save address')}
              </button>
            </form>
          )}
        </div>
        <aside className="summary-card">
          <div className="kicker">{t(locale, 'طلبك', 'Your order')}</div>
          <p className="muted">
            {t(
              locale,
              'الأسعار شاملة الضريبة. كل بائع يجهّز شحنته.',
              'Prices include VAT. Each seller prepares their own shipment.',
            )}
          </p>
          {(cart?.items || []).map((item) => (
            <div key={item.id} className="order-row" style={{ gridTemplateColumns: '1fr auto' }}>
              <div>
                <strong>{t(locale, item.product.titleAr, item.product.titleEn)}</strong>
                <div className="muted">
                  {t(locale, item.seller.nameAr, item.seller.nameEn)} × {item.quantity}
                </div>
              </div>
              <div className="price">{formatSar(item.lineTotalHalalas, locale)}</div>
            </div>
          ))}
          <div className="price" style={{ fontSize: '1.6rem', marginTop: 16 }}>
            {formatSar(cart?.subtotalHalalas || 0, locale)}
          </div>
        </aside>
      </div>
    </div>
  );
}
