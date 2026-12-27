'use client';

import { useEffect, useState } from 'react';
import { api, t } from '@/lib/api';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';

export default function AdminProductsPage() {
  const { locale } = useLocale();
  const [products, setProducts] = useState([]);
  const [error, setError] = useState(null);

  async function load() {
    const data = await api('/api/v1/admin/products?status=IN_REVIEW');
    setProducts(data.data);
  }

  useEffect(() => {
    load().catch((err) => setError(err));
  }, []);

  async function moderate(id, status) {
    await api(`/api/v1/admin/products/${id}/moderate`, { method: 'POST', body: { status } });
    await load();
  }

  return (
    <div className="shell section">
      <h1 className="page-title">{t(locale, 'مراجعة المنتجات', 'Product moderation')}</h1>
      {error ? <StatusMessage error={error} /> : null}
      {!error && products.length === 0 ? (
        <div className="empty">
          {t(locale, 'لا توجد منتجات بانتظار المراجعة.', 'No products waiting for review.')}
        </div>
      ) : null}
      {products.map((product) => (
        <div className="panel" key={product.id} style={{ marginBottom: 12 }}>
          <strong>{t(locale, product.titleAr, product.titleEn)}</strong>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button
              className="primary-btn"
              type="button"
              onClick={() => moderate(product.id, 'LIVE')}
            >
              {t(locale, 'اعتماد', 'Approve')}
            </button>
            <button
              className="taupe-btn"
              type="button"
              onClick={() => moderate(product.id, 'REJECTED')}
            >
              {t(locale, 'رفض', 'Reject')}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
