'use client';

import { ProductForm } from '@/components/ProductForm';
import { useLocale } from '@/components/Providers';
import { PageHeader } from '@/components/ui/PageHeader';
import { t } from '@/lib/api';

export default function NewProductPage() {
  const { locale } = useLocale();
  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'البائع', 'Seller')}
        title={t(locale, 'منتج جديد', 'New product')}
        lede={t(
          locale,
          'اكتبي القصة والسعر بالريال. القطعة تُراجع قبل أن تظهر في المتجر.',
          'Write the story and the price in riyals. The piece is reviewed before it appears in the shop.',
        )}
      />
      <div className="section" style={{ paddingTop: 0, maxWidth: 720 }}>
        <ProductForm />
      </div>
    </div>
  );
}
