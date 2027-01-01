'use client';

import { useAuth, useLocale } from '@/components/Providers';
import { AdminDashboard } from '@/components/AdminDashboard';
import { AdminNav } from '@/components/AdminNav';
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
        title={t(locale, 'مركز تحكم الإدارة', 'Admin control center')}
        lede={t(
          locale,
          'راجعي الطلبات والمتاجر والكتالوج والطلبات والمدفوعات.',
          'Review applications, stores, the catalog, orders, and payouts.',
        )}
      />
      <div className="section" style={{ paddingTop: 0 }}>
        <AdminNav locale={locale} />
        <AdminDashboard locale={locale} />
      </div>
    </div>
  );
}
