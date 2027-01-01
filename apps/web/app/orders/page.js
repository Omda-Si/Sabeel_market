'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { labelStatus } from '@/lib/labels';
import { useAuth, useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';

export default function OrdersPage() {
  const { locale } = useLocale();
  const { user, ready } = useAuth();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    api('/api/v1/orders')
      .then((data) => setOrders(data.data))
      .catch((err) => setError(err));
  }, [user]);

  if (!ready) return <div className="shell section skeleton" style={{ height: 180 }} />;
  if (!user) {
    return (
      <div className="shell">
        <PageHeader
          title={t(locale, 'طلباتي', 'My orders')}
          lede={t(locale, 'سجّل الدخول لعرض الطلبات.', 'Sign in to view orders.')}
        />
        <div className="section" style={{ paddingTop: 0 }}>
          <Button href="/login">{t(locale, 'دخول', 'Sign in')}</Button>
        </div>
      </div>
    );
  }
  if (error) {
    return (
      <div className="shell section">
        <StatusMessage error={error} />
      </div>
    );
  }

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'حسابك', 'Your account')}
        action={
          <Button href="/account" variant="secondary">
            {t(locale, 'حسابي', 'My account')}
          </Button>
        }
        title={t(locale, 'طلباتي', 'My orders')}
        lede={t(
          locale,
          'كل طلب قد يصل على أكثر من شحنة إذا تعددت الصانعات.',
          'Each order may arrive in more than one shipment if several makers are involved.',
        )}
      />
      <div className="section" style={{ paddingTop: 0 }}>
        {!orders ? <div className="skeleton" style={{ height: 180 }} /> : null}
        {orders?.length === 0 ? (
          <StatusMessage empty={t(locale, 'لا توجد طلبات بعد.', 'No orders yet.')}>
            <Button href="/products">{t(locale, 'ابدأ التسوق', 'Start shopping')}</Button>
          </StatusMessage>
        ) : null}
        {orders?.map((order) => (
          <Link key={order.id} href={`/orders/${order.id}`} className="order-card">
            <strong>{labelStatus(locale, order.status)}</strong>
            <div className="muted">
              {new Date(order.createdAt).toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-SA')}
            </div>
            <div className="price">{formatSar(order.grandTotalHalalas, locale)}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
