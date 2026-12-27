'use client';

import { useEffect, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';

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
    <div className="shell section">
      <h1 className="page-title">{t(locale, 'الطلبات', 'Orders')}</h1>
      {error ? <StatusMessage error={error} /> : null}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>{t(locale, 'الحالة', 'Status')}</th>
              <th>{t(locale, 'الإجمالي', 'Total')}</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.id.slice(-8)}</td>
                <td>{order.status}</td>
                <td>{formatSar(order.grandTotalHalalas, locale)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
