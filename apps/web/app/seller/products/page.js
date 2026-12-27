'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, t } from '@/lib/api';
import { useAuth, useLocale } from '@/components/Providers';
import { DashNav } from '@/components/DashNav';
import { StatusMessage } from '@/components/StatusMessage';

export default function SellerProductsPage() {
  const { locale } = useLocale();
  const { user } = useAuth();
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) return;
    api('/api/v1/seller/products')
      .then((data) => setProducts(data.data))
      .catch((err) => setError(err));
  }, [user]);

  return (
    <div className="shell section">
      <h1 className="page-title">{t(locale, 'منتجات المتجر', 'Store products')}</h1>
      <DashNav
        links={[
          { href: '/seller', label: t(locale, 'نظرة عامة', 'Overview') },
          { href: '/seller/products/new', label: t(locale, 'منتج جديد', 'New product') },
        ]}
      />
      {error ? <StatusMessage error={error} /> : null}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t(locale, 'المنتج', 'Product')}</th>
              <th>{t(locale, 'الحالة', 'Status')}</th>
            </tr>
          </thead>
          <tbody>
            {(products || []).map((product) => (
              <tr key={product.id}>
                <td>
                  <Link href={`/seller/products/${product.id}`}>
                    {t(locale, product.titleAr, product.titleEn)}
                  </Link>
                </td>
                <td>{product.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
