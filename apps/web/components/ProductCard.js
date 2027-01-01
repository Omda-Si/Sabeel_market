'use client';

import Link from 'next/link';
import { formatSar, t } from '@/lib/api';
import { useLocale } from './Providers';

export function ProductCard({ product, testId = 'product-card' }) {
  const { locale } = useLocale();
  const image = product.images?.[0]?.url;
  return (
    <Link
      href={`/products/${product.slug}`}
      className="product-card"
      {...(testId ? { 'data-testid': testId } : {})}
    >
      <div className="media">
        {image ? <img src={image} alt={t(locale, product.titleAr, product.titleEn)} /> : null}
        <span className="card-badge">{t(locale, 'حرفة', 'Craft')}</span>
        <span className="card-heart" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path
              d="M12 20s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.8C19 15.6 12 20 12 20Z"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
        </span>
        <span className="card-plus" aria-hidden="true">
          +
        </span>
      </div>
      <div className="body">
        <div className="maker">
          {t(locale, product.storefront?.nameAr, product.storefront?.nameEn)}
        </div>
        <strong>{t(locale, product.titleAr, product.titleEn)}</strong>
        <div className="price-row">
          <div className="price">{formatSar(product.minPriceHalalas, locale)}</div>
          <span className="vat-note">{t(locale, 'شامل الضريبة', 'VAT included')}</span>
        </div>
      </div>
    </Link>
  );
}

export function ProductSkeleton() {
  return (
    <div className="product-card" aria-hidden="true">
      <div className="media skeleton" />
      <div className="body">
        <div className="skeleton" style={{ height: 12, marginBottom: 8, width: '42%' }} />
        <div className="skeleton" style={{ height: 16, marginBottom: 10 }} />
        <div className="skeleton" style={{ height: 14, width: '36%' }} />
      </div>
    </div>
  );
}
