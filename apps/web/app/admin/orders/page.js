'use client';

import { useEffect, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { labelStatus } from '@/lib/labels';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { DashNav } from '@/components/DashNav';

export default function AdminOrdersPage() {
  const { locale } = useLocale();
  const [orders, setOrders] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    api('/api/v1/admin/orders')
      .then((data) => setOrders(data.data))
      .catch((err) => setError(err));
  }, []);

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'الإدارة', 'Admin')}
        title={t(locale, 'الطلبات', 'Orders')}
        lede={t(
          locale,
          'آخر الطلبات في السوق، مع حالتها وإجماليها.',
          'Latest marketplace orders, with status and total.',
        )}
      />
      <div className="section" style={{ paddingTop: 0 }}>
        <DashNav
          links={[
            { href: '/admin', label: t(locale, 'نظرة عامة', 'Overview') },
            { href: '/admin/sellers', label: t(locale, 'توثيق البائعين', 'Seller verification') },
            { href: '/admin/products', label: t(locale, 'مراجعة المنتجات', 'Product moderation') },
            { href: '/admin/orders', label: t(locale, 'الطلبات', 'Orders') },
            { href: '/admin/payouts', label: t(locale, 'المدفوعات', 'Payouts') },
          ]}
        />
        {error ? <StatusMessage error={error} /> : null}
        {orders.length === 0 ? (
          <StatusMessage empty={t(locale, 'لا توجد طلبات بعد.', 'No orders yet.')} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t(locale, 'الطلب', 'Order')}</th>
                  <th>{t(locale, 'المشتري', 'Buyer')}</th>
                  <th>{t(locale, 'الحالة', 'Status')}</th>
                  <th>{t(locale, 'الإجمالي', 'Total')}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td>{order.id.slice(-8)}</td>
                    <td>{order.buyer?.name || order.buyer?.phone}</td>
                    <td>{labelStatus(locale, order.status)}</td>
                    <td>{formatSar(order.grandTotalHalalas, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
