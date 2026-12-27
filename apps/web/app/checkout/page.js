'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, formatSar, t } from '@/lib/api';
import { useAuth, useCart, useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';

export default function CheckoutPage() {
  const { locale } = useLocale();
  const { user } = useAuth();
  const { cart, refreshCart } = useCart();
  const router = useRouter();
  const [addresses, setAddresses] = useState([]);
  const [addressId, setAddressId] = useState('');
  const [error, setError] = useState('');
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

  async function placeOrder(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const checkout = await api('/api/v1/checkout', {
        method: 'POST',
        body: { addressId },
      });
      await api('/api/v1/payments/mock/complete', {
        method: 'POST',
        body: { paymentId: checkout.payment.id },
      });
      await refreshCart();
      router.push(`/orders/${checkout.order.id}`);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  if (!user) {
    return (
      <div className="shell section">
        <p>{t(locale, 'سجّل الدخول لإتمام الشراء.', 'Sign in to complete checkout.')}</p>
        <a className="primary-btn" href="/login">
          {t(locale, 'دخول', 'Sign in')}
        </a>
      </div>
    );
  }

  return (
    <div className="shell section" style={{ maxWidth: 720 }}>
      <h1 className="page-title">{t(locale, 'إتمام الشراء', 'Checkout')}</h1>
      <form className="form" onSubmit={placeOrder}>
        <label>
          {t(locale, 'عنوان التوصيل', 'Delivery address')}
          <select value={addressId} onChange={(event) => setAddressId(event.target.value)}>
            {addresses.map((address) => (
              <option key={address.id} value={address.id}>
                {address.city} · {address.street}
              </option>
            ))}
          </select>
        </label>
        <p className="muted">
          {t(
            locale,
            'الدفع التجريبي يؤكد الطلب فوراً. بوابة ميسر تُربط لاحقاً.',
            'The mock payment marks the order paid immediately. Moyasar will be connected later.',
          )}
        </p>
        <p className="price">{formatSar(cart?.subtotalHalalas || 0, locale)}</p>
        {error ? <StatusMessage error={error} /> : null}
        <button className="primary-btn" disabled={!addressId || busy} type="submit">
          {t(locale, 'ادفع الآن', 'Pay now')}
        </button>
      </form>
    </div>
  );
}
