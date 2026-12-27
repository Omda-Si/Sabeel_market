'use client';

import Link from 'next/link';
import { Logo } from './Logo';
import { useLocale } from './Providers';
import { t } from '@/lib/api';

export function Footer() {
  const { locale } = useLocale();
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <div className="brand">
            <Logo compact />
            <div>
              <strong>Sabeel Market</strong>
              <span>{t(locale, 'تمكين التجارة الحلال بهدف', 'Halal commerce with purpose')}</span>
            </div>
          </div>
          <p>
            {t(
              locale,
              'سوق عربي للأزياء المحتشمة والحرفة والأثر. الأسعار تشمل ضريبة القيمة المضافة.',
              'An Arabic marketplace for modest fashion, craft, and impact. Prices include VAT.',
            )}
          </p>
        </div>
        <div>
          <strong>{t(locale, 'تسوق', 'Shop')}</strong>
          <Link href="/products">{t(locale, 'كل المنتجات', 'All products')}</Link>
          <Link href="/products?cause=support-widows">
            {t(locale, 'ادعم الأرامل', 'Support widows')}
          </Link>
          <Link href="/storefronts/umm-abdullah-atelier">
            {t(locale, 'مشغل أم عبدالله', 'Umm Abdullah Atelier')}
          </Link>
        </div>
        <div>
          <strong>{t(locale, 'البائعون', 'Sellers')}</strong>
          <Link href="/seller/apply">{t(locale, 'افتح متجرك', 'Open a store')}</Link>
          <Link href="/seller">{t(locale, 'لوحة البائع', 'Seller dashboard')}</Link>
        </div>
        <div>
          <strong>{t(locale, 'الحساب', 'Account')}</strong>
          <Link href="/login">{t(locale, 'دخول بالجوال', 'Phone sign-in')}</Link>
          <Link href="/orders">{t(locale, 'طلباتي', 'My orders')}</Link>
        </div>
      </div>
    </footer>
  );
}
