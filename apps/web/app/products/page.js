'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { api, t } from '@/lib/api';
import { useLocale } from '@/components/Providers';
import { ProductCard, ProductSkeleton } from '@/components/ProductCard';
import { StatusMessage } from '@/components/StatusMessage';

function ProductsInner() {
  const { locale } = useLocale();
  const params = useSearchParams();
  const [products, setProducts] = useState(null);
  const [causes, setCauses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState(null);
  const [q, setQ] = useState(params.get('q') || '');

  const query = useMemo(() => {
    const search = new URLSearchParams();
    ['category', 'cause', 'sellerType', 'sort'].forEach((key) => {
      if (params.get(key)) search.set(key, params.get(key));
    });
    if (q) search.set('q', q);
    search.set('limit', '24');
    return search.toString();
  }, [params, q]);

  useEffect(() => {
    api('/api/v1/causes').then((data) => setCauses(data.data));
    api('/api/v1/categories').then((data) => setCategories(data.data));
  }, []);

  useEffect(() => {
    setProducts(null);
    api(`/api/v1/products?${query}`)
      .then((data) => setProducts(data.data))
      .catch((err) => setError(err));
  }, [query]);

  return (
    <div className="shell section">
      <h1 className="page-title">{t(locale, 'المتجر', 'Shop')}</h1>
      <div className="filters">
        <aside className="filter-box">
          <label>
            {t(locale, 'بحث', 'Search')}
            <input value={q} onChange={(event) => setQ(event.target.value)} />
          </label>
          <label>
            {t(locale, 'التصنيف', 'Category')}
            <select
              defaultValue={params.get('category') || ''}
              onChange={(event) => {
                const url = new URL(window.location.href);
                if (event.target.value) url.searchParams.set('category', event.target.value);
                else url.searchParams.delete('category');
                window.location.href = url.toString();
              }}
            >
              <option value=""> {t(locale, 'الكل', 'All')}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {t(locale, category.nameAr, category.nameEn)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t(locale, 'الأثر', 'Cause')}
            <select
              defaultValue={params.get('cause') || ''}
              onChange={(event) => {
                const url = new URL(window.location.href);
                if (event.target.value) url.searchParams.set('cause', event.target.value);
                else url.searchParams.delete('cause');
                window.location.href = url.toString();
              }}
            >
              <option value="">{t(locale, 'الكل', 'All')}</option>
              {causes.map((cause) => (
                <option key={cause.id} value={cause.slug}>
                  {t(locale, cause.labelAr, cause.labelEn)}
                </option>
              ))}
            </select>
          </label>
        </aside>
        <div>
          {error ? <StatusMessage error={error} /> : null}
          {products && products.length === 0 ? (
            <StatusMessage empty={t(locale, 'لا توجد منتجات مطابقة.', 'No matching products.')} />
          ) : (
            <div className="grid-3" data-testid="product-grid">
              {(products || Array.from({ length: 6 })).map((product, index) =>
                product ? (
                  <ProductCard key={product.id} product={product} />
                ) : (
                  <ProductSkeleton key={index} />
                ),
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div className="shell section skeleton" style={{ height: 280 }} />}>
      <ProductsInner />
    </Suspense>
  );
}
