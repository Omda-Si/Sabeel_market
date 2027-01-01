'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api, t } from '@/lib/api';
import { useLocale } from '@/components/Providers';
import { ProductCard, ProductSkeleton } from '@/components/ProductCard';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

function ProductsInner() {
  const { locale } = useLocale();
  const params = useSearchParams();
  const router = useRouter();
  const [products, setProducts] = useState(null);
  const [meta, setMeta] = useState(null);
  const [causes, setCauses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState(null);
  const [q, setQ] = useState(params.get('q') || '');

  const page = Number(params.get('page') || 1);

  const query = useMemo(() => {
    const search = new URLSearchParams();
    ['category', 'cause', 'sellerType', 'sort'].forEach((key) => {
      if (params.get(key)) search.set(key, params.get(key));
    });
    if (params.get('q')) search.set('q', params.get('q'));
    search.set('limit', '12');
    search.set('page', String(page));
    return search.toString();
  }, [params, page]);

  useEffect(() => {
    api('/api/v1/causes').then((data) => setCauses(data.data));
    api('/api/v1/categories').then((data) => setCategories(data.data));
  }, []);

  useEffect(() => {
    setQ(params.get('q') || '');
  }, [params]);

  useEffect(() => {
    setProducts(null);
    setError(null);
    api(`/api/v1/products?${query}`)
      .then((data) => {
        setProducts(data.data);
        setMeta(data.meta);
      })
      .catch((err) => setError(err));
  }, [query]);

  function updateParam(key, value) {
    const url = new URLSearchParams(params.toString());
    if (value) url.set(key, value);
    else url.delete(key);
    url.delete('page');
    router.push(`/products?${url.toString()}`);
  }

  function submitSearch(event) {
    event.preventDefault();
    updateParam('q', q.trim());
  }

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'المتجر', 'The shop')}
        title={t(locale, 'قطع مختارة من أسر وجمعيات', 'Selected pieces from families and NGOs')}
        lede={t(
          locale,
          'صفِّ حسب التصنيف أو القضية أو نوع الصانعة. الأسعار بالريال وشاملة الضريبة.',
          'Filter by category, cause, or maker type. Prices are in riyals and include VAT.',
        )}
      />
      <div className="chip-row" role="group" aria-label={t(locale, 'التصنيف', 'Category')}>
        <button
          type="button"
          className="chip"
          aria-pressed={!params.get('category')}
          onClick={() => updateParam('category', '')}
        >
          {t(locale, 'الكل', 'All')}
        </button>
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            className="chip"
            aria-pressed={params.get('category') === category.slug}
            onClick={() => updateParam('category', category.slug)}
          >
            {t(locale, category.nameAr, category.nameEn)}
          </button>
        ))}
      </div>
      <div className="filters section" style={{ paddingTop: 0 }}>
        <aside className="filter-box">
          <form onSubmit={submitSearch}>
            <Field label={t(locale, 'بحث', 'Search')}>
              <input
                value={q}
                onChange={(event) => setQ(event.target.value)}
                placeholder={t(locale, 'عباءة، عود، أو خط', 'Abaya, oud, or calligraphy')}
              />
            </Field>
            <Button type="submit" variant="secondary">
              {t(locale, 'بحث', 'Search')}
            </Button>
          </form>
          <Field label={t(locale, 'التصنيف', 'Category')}>
            <select
              value={params.get('category') || ''}
              onChange={(event) => updateParam('category', event.target.value)}
            >
              <option value="">{t(locale, 'الكل', 'All')}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.slug}>
                  {t(locale, category.nameAr, category.nameEn)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t(locale, 'الأثر', 'Cause')}>
            <select
              value={params.get('cause') || ''}
              onChange={(event) => updateParam('cause', event.target.value)}
            >
              <option value="">{t(locale, 'الكل', 'All')}</option>
              {causes.map((cause) => (
                <option key={cause.id} value={cause.slug}>
                  {t(locale, cause.labelAr, cause.labelEn)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t(locale, 'الصانعة', 'Maker')}>
            <select
              value={params.get('sellerType') || ''}
              onChange={(event) => updateParam('sellerType', event.target.value)}
            >
              <option value="">{t(locale, 'الكل', 'All')}</option>
              <option value="FAMILY">{t(locale, 'أسرة منتجة', 'Family')}</option>
              <option value="NGO">{t(locale, 'جمعية', 'NGO')}</option>
            </select>
          </Field>
          <Field label={t(locale, 'الترتيب', 'Sort')}>
            <select
              value={params.get('sort') || 'newest'}
              onChange={(event) => updateParam('sort', event.target.value)}
            >
              <option value="newest">{t(locale, 'الأحدث', 'Newest')}</option>
              <option value="price_asc">
                {t(locale, 'السعر: من الأقل', 'Price: low to high')}
              </option>
              <option value="price_desc">
                {t(locale, 'السعر: من الأعلى', 'Price: high to low')}
              </option>
            </select>
          </Field>
        </aside>
        <div>
          {error ? <StatusMessage error={error} /> : null}
          {products && products.length === 0 ? (
            <StatusMessage empty={t(locale, 'لا توجد منتجات مطابقة.', 'No matching products.')}>
              <Button href="/products" variant="secondary">
                {t(locale, 'عرض كل القطع', 'View all pieces')}
              </Button>
            </StatusMessage>
          ) : (
            <div className="product-grid" data-testid="product-grid">
              {(products || Array.from({ length: 6 })).map((product, index) =>
                product ? (
                  <ProductCard key={product.id} product={product} />
                ) : (
                  <ProductSkeleton key={index} />
                ),
              )}
            </div>
          )}
          {meta && meta.pageCount > 1 ? (
            <div className="hero-actions">
              <Button
                variant="secondary"
                disabled={page <= 1}
                onClick={() => {
                  const url = new URLSearchParams(params.toString());
                  url.set('page', String(page - 1));
                  router.push(`/products?${url.toString()}`);
                }}
              >
                {t(locale, 'السابق', 'Previous')}
              </Button>
              <span className="muted">
                {t(
                  locale,
                  `صفحة ${page} من ${meta.pageCount}`,
                  `Page ${page} of ${meta.pageCount}`,
                )}
              </span>
              <Button
                variant="secondary"
                disabled={page >= meta.pageCount}
                onClick={() => {
                  const url = new URLSearchParams(params.toString());
                  url.set('page', String(page + 1));
                  router.push(`/products?${url.toString()}`);
                }}
              >
                {t(locale, 'التالي', 'Next')}
              </Button>
            </div>
          ) : null}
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
