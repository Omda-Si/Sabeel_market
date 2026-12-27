'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { useAuth, useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';

export default function OrdersPage() {
  const { locale } = useLocale();
  const { user } = useAuth();
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    api('/api/v1/orders')
      .then((data) => setOrders(data.data))
      .catch((err) => setError(err));
  }, [user]);

  if (!user)
    return (
      <div className="shell section">
        {t(locale, 'سجّل الدخول لعرض الطلبات.', 'Sign in to view orders.')}
      </div>
    );
  if (error) {
    return (
      <div className="shell section">
        <StatusMessage error={error} />
      </div>
    );
  }

  return (
    <div className="shell section">
      <h1 className="page-title">{t(locale, 'طلباتي', 'My orders')}</h1>
      {!orders ? <div className="skeleton" style={{ height: 180 }} /> : null}
      {orders?.length === 0 ? (
        <div className="empty">{t(locale, 'لا توجد طلبات بعد.', 'No orders yet.')}</div>
      ) : null}
      {orders?.map((order) => (
        <Link
          key={order.id}
          href={`/orders/${order.id}`}
          className="panel"
          style={{ display: 'block', marginBottom: 12 }}
        >
          <strong>{order.status}</strong>
          <div className="muted">
            {new Date(order.createdAt).toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-SA')}
          </div>
          <div className="price">{formatSar(order.grandTotalHalalas, locale)}</div>
        </Link>
      ))}
    </div>
  );
}
