'use client';

import Link from 'next/link';
import { useAuth, useLocale } from '@/components/Providers';
import { DashNav } from '@/components/DashNav';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { t } from '@/lib/api';

export default function AdminHomePage() {
  const { locale } = useLocale();
  const { user, ready } = useAuth();
  if (!ready) return <div className="shell section skeleton" style={{ height: 180 }} />;
  if (!user?.roles?.includes('ADMIN')) {
    return (
      <div className="shell">
        <PageHeader
          title={t(locale, 'لوحة الإدارة', 'Admin')}
          lede={t(locale, 'هذه الصفحة للمشرفين.', 'Admins only.')}
        />
        <div className="section" style={{ paddingTop: 0 }}>
          <Button href="/login">{t(locale, 'دخول', 'Sign in')}</Button>
        </div>
      </div>
    );
  }
  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'الإدارة', 'Admin')}
        title={t(locale, 'لوحة الإدارة', 'Admin')}
        lede={t(
          locale,
          'راجعي البائعين والمنتجات والطلبات والمدفوعات.',
          'Review sellers, products, orders, and payouts.',
        )}
      />
      <div className="section" style={{ paddingTop: 0 }}>
        <DashNav
          links={[
            { href: '/admin', label: t(locale, 'نظرة عامة', 'Overview') },
            { href: '/admin/sellers', label: t(locale, 'توثيق البائعين', 'Seller verification') },
            { href: '/admin/products', label: t(locale, 'مراجعة المنتجات', 'Product moderation') },
            { href: '/admin/orders', label: t(locale, 'الطلبات', 'Orders') },
            { href: '/admin/payouts', label: t(locale, 'المدفوعات', 'Payouts') },
          ]}
        />
        <div className="about-grid">
          <Link href="/admin/sellers">
            <h2>{t(locale, 'توثيق البائعين', 'Seller verification')}</h2>
            <p className="muted">
              {t(locale, 'راجعي طلبات الأسر والجمعيات.', 'Review family and NGO applications.')}
            </p>
          </Link>
          <Link href="/admin/products">
            <h2>{t(locale, 'مراجعة المنتجات', 'Product moderation')}</h2>
            <p className="muted">
              {t(locale, 'اعتمدي المنتجات قبل ظهورها.', 'Approve products before they go live.')}
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
