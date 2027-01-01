'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { labelStatus } from '@/lib/labels';
import { useAuth, useLocale } from '@/components/Providers';
import { DashNav } from '@/components/DashNav';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';

export default function SellerProductsPage() {
  const { locale } = useLocale();
  const { user, ready } = useAuth();
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    api('/api/v1/seller/products')
      .then((data) => setProducts(data.data))
      .catch((err) => setError(err));
  }, [user]);

  if (!ready) return <div className="shell section skeleton" style={{ height: 180 }} />;
  if (!user) {
    return (
      <div className="shell section">
        <StatusMessage empty={t(locale, 'سجّل الدخول.', 'Please sign in.')} />
      </div>
    );
  }

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'البائع', 'Seller')}
        title={t(locale, 'منتجات المتجر', 'Store products')}
        action={
          <Button href="/seller/products/new">{t(locale, 'منتج جديد', 'New product')}</Button>
        }
      />
      <div className="section" style={{ paddingTop: 0 }}>
        <DashNav
          links={[
            { href: '/seller', label: t(locale, 'نظرة عامة', 'Overview') },
            { href: '/seller/products', label: t(locale, 'المنتجات', 'Products') },
            { href: '/seller/products/new', label: t(locale, 'منتج جديد', 'New product') },
          ]}
        />
        {error ? <StatusMessage error={error} /> : null}
        {!products ? <div className="skeleton" style={{ height: 160 }} /> : null}
        {products && products.length === 0 ? (
          <StatusMessage
            empty={t(locale, 'لم تضيفي أي قطعة بعد.', 'You have not added a piece yet.')}
          >
            <Button href="/seller/products/new">
              {t(locale, 'أضيفي أول قطعة', 'Add the first piece')}
            </Button>
          </StatusMessage>
        ) : null}
        {products && products.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t(locale, 'المنتج', 'Product')}</th>
                  <th>{t(locale, 'الحالة', 'Status')}</th>
                  <th>{t(locale, 'السعر', 'Price')}</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>
                      <Link href={`/seller/products/${product.id}`}>
                        {t(locale, product.titleAr, product.titleEn)}
                      </Link>
                    </td>
                    <td>{labelStatus(locale, product.status)}</td>
                    <td>{formatSar(product.minPriceHalalas, locale)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </div>
    </div>
  );
}
