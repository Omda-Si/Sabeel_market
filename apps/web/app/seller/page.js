'use client';

import { useEffect, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { useAuth, useLocale } from '@/components/Providers';
import { DashNav } from '@/components/DashNav';
import { StatusMessage } from '@/components/StatusMessage';

export default function SellerDashboardPage() {
  const { locale } = useLocale();
  const { user } = useAuth();
  const [seller, setSeller] = useState(null);
  const [orders, setOrders] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    Promise.all([
      api('/api/v1/sellers/me'),
      api('/api/v1/sellers/me/orders'),
      api('/api/v1/sellers/me/earnings'),
    ])
      .then(([sellerData, orderData, earningData]) => {
        setSeller(sellerData.seller);
        setOrders(orderData.data);
        setEarnings(earningData);
      })
      .catch((err) => setError(err));
  }, [user]);

  if (!user)
    return <div className="shell section">{t(locale, 'سجّل الدخول.', 'Please sign in.')}</div>;
  if (error) {
    return (
      <div className="shell section">
        <StatusMessage error={error} />
      </div>
    );
  }

  return (
    <div className="shell section">
      <h1 className="page-title">{t(locale, 'لوحة البائع', 'Seller dashboard')}</h1>
      <DashNav
        links={[
          { href: '/seller', label: t(locale, 'نظرة عامة', 'Overview') },
          { href: '/seller/products', label: t(locale, 'المنتجات', 'Products') },
        ]}
      />
      {!seller ? <div className="skeleton" style={{ height: 160 }} /> : null}
      {seller ? (
        <div className="grid-3">
          <div className="panel">
            <div className="muted">{t(locale, 'حالة التوثيق', 'Verification')}</div>
            <strong>{seller.verificationStatus}</strong>
          </div>
          <div className="panel">
            <div className="muted">{t(locale, 'الرصيد المتاح', 'Available balance')}</div>
            <strong>{formatSar(earnings?.availableHalalas || 0, locale)}</strong>
          </div>
          <div className="panel">
            <div className="muted">{t(locale, 'الطلبات', 'Orders')}</div>
            <strong>{orders.length}</strong>
          </div>
        </div>
      ) : null}
      <div className="table-wrap" style={{ marginTop: 20 }}>
        <table>
          <thead>
            <tr>
              <th>{t(locale, 'الطلب', 'Order')}</th>
              <th>{t(locale, 'الحالة', 'Status')}</th>
              <th>{t(locale, 'الصافي', 'Net')}</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.id.slice(-6)}</td>
                <td>{order.status}</td>
                <td>{formatSar(order.sellerNetHalalas, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
