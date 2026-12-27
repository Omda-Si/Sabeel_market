'use client';

import Link from 'next/link';
import { useAuth, useLocale } from '@/components/Providers';
import { DashNav } from '@/components/DashNav';
import { t } from '@/lib/api';

export default function AdminHomePage() {
  const { locale } = useLocale();
  const { user } = useAuth();
  if (!user?.roles?.includes('ADMIN')) {
    return <div className="shell section">{t(locale, 'هذه الصفحة للمشرفين.', 'Admins only.')}</div>;
  }
  return (
    <div className="shell section">
      <h1 className="page-title">{t(locale, 'لوحة الإدارة', 'Admin')}</h1>
      <DashNav
        links={[
          { href: '/admin/sellers', label: t(locale, 'توثيق البائعين', 'Seller verification') },
          { href: '/admin/products', label: t(locale, 'مراجعة المنتجات', 'Product moderation') },
          { href: '/admin/orders', label: t(locale, 'الطلبات', 'Orders') },
          { href: '/admin/payouts', label: t(locale, 'المدفوعات', 'Payouts') },
        ]}
      />
      <div className="grid-2">
        <Link className="panel" href="/admin/sellers">
          {t(locale, 'راجع طلبات الأسر والجمعيات.', 'Review family and NGO applications.')}
        </Link>
        <Link className="panel" href="/admin/products">
          {t(locale, 'اعتمد المنتجات قبل ظهورها.', 'Approve products before they go live.')}
        </Link>
      </div>
    </div>
  );
}
