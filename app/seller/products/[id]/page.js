'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api, t } from '@/lib/api';
import { ProductForm } from '@/components/ProductForm';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { useLocale } from '@/components/Providers';

export default function EditProductPage() {
  const { id } = useParams();
  const { locale } = useLocale();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/v1/products/${id}`)
      .then((data) => setProduct(data.product))
      .catch((err) => setError(err));
  }, [id, locale]);

  if (error) {
    return (
      <div className="shell section">
        <StatusMessage error={error} />
      </div>
    );
  }
  if (!product) return <div className="shell section skeleton" style={{ height: 240 }} />;
  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'البائع', 'Seller')}
        title={t(locale, product.titleAr, product.titleEn)}
      />
      <div className="section" style={{ paddingTop: 0, maxWidth: 720 }}>
        <ProductForm product={product} />
      </div>
    </div>
  );
}
