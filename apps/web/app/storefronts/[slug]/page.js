'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api, t } from '@/lib/api';
import { useLocale } from '@/components/Providers';
import { ProductCard } from '@/components/ProductCard';

export default function StorefrontPage() {
  const { slug } = useParams();
  const { locale } = useLocale();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/v1/storefronts/${slug}`)
      .then(setData)
      .catch((err) => setError(err.message));
  }, [slug]);

  if (error) return <div className="shell error">{error}</div>;
  if (!data) return <div className="shell section skeleton" style={{ height: 280 }} />;

  return (
    <div className="shell section">
      <div className="panel" style={{ marginBottom: 28 }}>
        <div className="eyebrow">
          {data.storefront.sellerType === 'NGO'
            ? t(locale, 'جمعية', 'NGO')
            : t(locale, 'أسرة منتجة', 'Family')}
        </div>
        <h1 className="page-title">{t(locale, data.storefront.nameAr, data.storefront.nameEn)}</h1>
        <p className="lede">{t(locale, data.storefront.storyAr, data.storefront.storyEn)}</p>
      </div>
      <div className="grid-3">
        {data.products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}
