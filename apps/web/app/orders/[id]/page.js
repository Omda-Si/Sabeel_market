'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api, formatSar, t } from '@/lib/api';
import { labelStatus } from '@/lib/labels';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';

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
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'طلبك', 'Your order')}
        title={t(locale, 'تأكيد الطلب', 'Order confirmation')}
        lede={`${labelStatus(locale, order.status)} · ${formatSar(order.grandTotalHalalas, locale)}`}
      />
      <div className="section" style={{ paddingTop: 0 }}>
        <div className="track-card">
          <div className="kicker" style={{ color: '#c8e64a' }}>
            {labelStatus(locale, order.status)}
          </div>
          <h2 style={{ margin: '8px 0 6px' }}>
            {t(locale, 'طلبك قيد المتابعة', 'Your order is being followed')}
          </h2>
          <p>
            {t(
              locale,
              'كل بائع يجهّز شحنته بعد تأكيد الدفع.',
              'Each seller prepares their shipment after payment is confirmed.',
            )}
          </p>
          <div className="track-steps">
            {[
              [t(locale, 'تم الطلب', 'Placed'), true],
              [
                t(locale, 'مدفوع', 'Paid'),
                ['PAID', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'COMPLETED'].includes(
                  order.status,
                ),
              ],
              [
                t(locale, 'تجهيز', 'Packed'),
                ['CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'COMPLETED'].includes(
                  order.status,
                ),
              ],
              [t(locale, 'تسليم', 'Delivered'), ['DELIVERED', 'COMPLETED'].includes(order.status)],
            ].map(([label, done]) => (
              <div key={label} className={done ? 'is-done' : ''}>
                <span />
                {label}
              </div>
            ))}
          </div>
        </div>
        {order.address ? (
          <p className="muted">
            {order.address.recipientName} · {order.address.city} · {order.address.street}
          </p>
        ) : null}
        <p>
          {t(locale, 'الشامل', 'Total')}:{' '}
          <span className="price">{formatSar(order.grandTotalHalalas, locale)}</span>
        </p>
        {order.shippingHalalas ? (
          <p className="muted">
            {t(locale, 'الشحن', 'Shipping')}: {formatSar(order.shippingHalalas, locale)}
          </p>
        ) : null}
        {order.sellerOrders.map((sellerOrder) => (
          <section key={sellerOrder.id} className="seller-group">
            <h2>{t(locale, 'شحنة البائع', 'Seller shipment')}</h2>
            <p className="muted">{labelStatus(locale, sellerOrder.status)}</p>
            {sellerOrder.items.map((item) => (
              <div key={item.id} className="order-row" style={{ gridTemplateColumns: '1fr auto' }}>
                <div>
                  {t(locale, item.productTitleAr, item.productTitleEn)} × {item.quantity}
                </div>
                <div className="price">
                  {formatSar(item.unitPriceHalalas * item.quantity, locale)}
                </div>
              </div>
            ))}
            {sellerOrder.shipment ? (
              <p>
                {sellerOrder.shipment.courier} · {sellerOrder.shipment.trackingNumber}
              </p>
            ) : (
              <p className="muted">
                {t(locale, 'بانتظار تجهيز الشحنة.', 'Waiting for the shipment to be prepared.')}
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
