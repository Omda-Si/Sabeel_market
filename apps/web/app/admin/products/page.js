'use client';

import { useEffect, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { DashNav } from '@/components/DashNav';
import { Button } from '@/components/ui/Button';

export default function AdminProductsPage() {
  const { locale } = useLocale();
  const [products, setProducts] = useState([]);
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(null);

  async function load() {
    const data = await api('/api/v1/admin/products?status=IN_REVIEW');
    setProducts(data.data);
  }

  useEffect(() => {
    load().catch((err) => setError(err));
  }, []);

  async function moderate(id, status) {
    await api(`/api/v1/admin/products/${id}/moderate`, { method: 'POST', body: { status } });
    setConfirm(null);
    await load();
  }

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'الإدارة', 'Admin')}
        title={t(locale, 'مراجعة المنتجات', 'Product moderation')}
        lede={t(
          locale,
          'القطعة لا تظهر في المتجر قبل الاعتماد.',
          'A piece does not appear in the shop until it is approved.',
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
        {!error && products.length === 0 ? (
          <StatusMessage
            empty={t(locale, 'لا توجد منتجات بانتظار المراجعة.', 'No products waiting for review.')}
          />
        ) : null}
        {products.map((product) => (
          <article className="queue-item" key={product.id}>
            <div className="kicker">
              {t(locale, product.storefront?.nameAr, product.storefront?.nameEn)}
            </div>
            <strong>{t(locale, product.titleAr, product.titleEn)}</strong>
            <p className="muted">{t(locale, product.descriptionAr, product.descriptionEn)}</p>
            <div className="price">{formatSar(product.minPriceHalalas, locale)}</div>
            <div className="queue-actions">
              <button
                className="primary-btn"
                type="button"
                onClick={() => moderate(product.id, 'LIVE')}
              >
                {t(locale, 'اعتماد', 'Approve')}
              </button>
              {confirm === product.id ? (
                <>
                  <Button variant="danger" onClick={() => moderate(product.id, 'REJECTED')}>
                    {t(locale, 'تأكيد الرفض', 'Confirm reject')}
                  </Button>
                  <Button variant="text" onClick={() => setConfirm(null)}>
                    {t(locale, 'إلغاء', 'Cancel')}
                  </Button>
                </>
              ) : (
                <Button variant="danger" onClick={() => setConfirm(product.id)}>
                  {t(locale, 'رفض', 'Reject')}
                </Button>
              )}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
