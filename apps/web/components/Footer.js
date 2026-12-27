'use client';

import { useLocale } from './Providers';
import { t } from '@/lib/api';

export function Footer() {
  const { locale } = useLocale();
  return (
    <footer className="site-footer">
      <div className="shell">
        <strong>Sabeel Market</strong>
        <p>
          {t(
            locale,
            'سوق عربي للضيافة الحلال والأثر الاجتماعي. الأسعار تشمل ضريبة القيمة المضافة.',
            'An Arabic-first marketplace for halal goods and social impact. Prices include VAT.',
          )}
        </p>
      </div>
    </footer>
  );
}
