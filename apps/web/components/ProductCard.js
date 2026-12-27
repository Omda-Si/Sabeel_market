'use client';

import Link from 'next/link';
import { formatSar, t } from '@/lib/api';
import { useLocale } from './Providers';

export function ProductCard({ product }) {
  const { locale } = useLocale();
  const image = product.images?.[0]?.url;
  return (
    <Link href={`/products/${product.slug}`} className="product-card" data-testid="product-card">
      <div className="media">
        {image ? <img src={image} alt={t(locale, product.titleAr, product.titleEn)} /> : null}
      </div>
      <div className="body">
        <div className="muted">
          {t(locale, product.storefront?.nameAr, product.storefront?.nameEn)}
        </div>
        <strong>{t(locale, product.titleAr, product.titleEn)}</strong>
        <div className="price">{formatSar(product.minPriceHalalas, locale)}</div>
      </div>
    </Link>
  );
}

export function ProductSkeleton() {
  return (
    <div className="product-card">
      <div className="media skeleton" />
      <div className="body">
        <div className="skeleton" style={{ height: 16, marginBottom: 8 }} />
        <div className="skeleton" style={{ height: 16, width: '60%' }} />
      </div>
    </div>
  );
}
