'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api, formatSar, t } from '@/lib/api';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';

export default function OrderDetailPage() {
  const { id } = useParams();
  const { locale } = useLocale();
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/v1/orders/${id}`)
      .then((data) => setOrder(data.order))
      .catch((err) => setError(err));
  }, [id]);

  if (error) {
    return (
      <div className="shell section">
        <StatusMessage error={error} />
      </div>
    );
  }
  if (!order) return <div className="shell section skeleton" style={{ height: 220 }} />;

  return (
    <div className="shell section">
      <h1 className="page-title">{t(locale, 'تأكيد الطلب', 'Order confirmation')}</h1>
      <div className="panel">
        <p>
          {t(locale, 'الحالة', 'Status')}: {order.status}
        </p>
        <p className="price">{formatSar(order.grandTotalHalalas, locale)}</p>
        {order.sellerOrders.map((sellerOrder) => (
          <div key={sellerOrder.id} style={{ marginTop: 16 }}>
            <strong>{t(locale, 'طلب البائع', 'Seller order')}</strong>
            {sellerOrder.items.map((item) => (
              <div key={item.id} className="muted">
                {t(locale, item.productTitleAr, item.productTitleEn)} × {item.quantity}
              </div>
            ))}
            {sellerOrder.shipment ? (
              <div>
                {sellerOrder.shipment.courier} · {sellerOrder.shipment.trackingNumber}
              </div>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
