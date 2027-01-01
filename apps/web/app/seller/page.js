'use client';

import { useEffect, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { labelStatus } from '@/lib/labels';
import { useAuth, useLocale } from '@/components/Providers';
import { DashNav } from '@/components/DashNav';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';

export default function SellerDashboardPage() {
  const { locale } = useLocale();
  const { user, ready } = useAuth();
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

  if (!ready) return <div className="shell section skeleton" style={{ height: 180 }} />;
  if (!user) {
    return (
      <div className="shell">
        <PageHeader
          title={t(locale, 'لوحة البائع', 'Seller dashboard')}
          lede={t(locale, 'سجّل الدخول.', 'Please sign in.')}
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
        kicker={t(locale, 'البائع', 'Seller')}
        title={t(locale, 'لوحة البائع', 'Seller dashboard')}
        lede={
          seller
            ? t(locale, seller.storefront?.nameAr, seller.storefront?.nameEn)
            : t(locale, 'نظرة على متجرك وطلباتك.', 'An overview of your store and orders.')
        }
      />
      <div className="section" style={{ paddingTop: 0 }}>
        <DashNav
          links={[
            { href: '/seller', label: t(locale, 'نظرة عامة', 'Overview') },
            { href: '/seller/products', label: t(locale, 'المنتجات', 'Products') },
          ]}
        />
        {!seller ? <div className="skeleton" style={{ height: 160 }} /> : null}
        {seller ? (
          <div className="stat-row">
            <div>
              <div className="muted">{t(locale, 'حالة التوثيق', 'Verification')}</div>
              <strong>{labelStatus(locale, seller.verificationStatus)}</strong>
            </div>
            <div>
              <div className="muted">{t(locale, 'الرصيد المتاح', 'Available balance')}</div>
              <strong>{formatSar(earnings?.availableHalalas || 0, locale)}</strong>
            </div>
            <div>
              <div className="muted">{t(locale, 'الطلبات', 'Orders')}</div>
              <strong>{orders.length}</strong>
            </div>
          </div>
        ) : null}
        {seller?.verificationStatus === 'PENDING' ? (
          <p className="muted">
            {t(
              locale,
              'طلبك قيد المراجعة. سيظهر المتجر بعد الاعتماد.',
              'Your application is under review. The store goes live after approval.',
            )}
          </p>
        ) : null}
        <div className="table-wrap">
          {orders.length === 0 ? (
            <StatusMessage empty={t(locale, 'لا توجد طلبات بعد.', 'No orders yet.')} />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>{t(locale, 'الطلب', 'Order')}</th>
                  <th>{t(locale, 'الحالة', 'Status')}</th>
                  <th>{t(locale, 'الشحنة', 'Shipment')}</th>
                  <th>{t(locale, 'الصافي', 'Net')}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.id.slice(-6)}</td>
                    <td>{labelStatus(locale, order.status)}</td>
                    <td>
                      {order.shipment
                        ? `${order.shipment.courier} · ${order.shipment.trackingNumber}`
                        : t(locale, 'بانتظار التجهيز', 'Waiting to prepare')}
                    </td>
                    <td>{formatSar(order.sellerNetHalalas, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
