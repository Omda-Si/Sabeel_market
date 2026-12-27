'use client';

import { ProductForm } from '@/components/ProductForm';
import { useLocale } from '@/components/Providers';
import { t } from '@/lib/api';

export default function NewProductPage() {
  const { locale } = useLocale();
  return (
    <div className="shell section" style={{ maxWidth: 720 }}>
      <h1 className="page-title">{t(locale, 'منتج جديد', 'New product')}</h1>
      <ProductForm />
    </div>
  );
}
