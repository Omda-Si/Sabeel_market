'use client';

import { t } from '@/lib/api';
import { DashNav } from '@/components/DashNav';

export function adminLinks(locale) {
  return [
    { href: '/admin', label: t(locale, 'نظرة عامة', 'Overview') },
    { href: '/admin/sellers', label: t(locale, 'توثيق البائعين', 'Seller verification') },
    { href: '/admin/products', label: t(locale, 'مراجعة المنتجات', 'Product moderation') },
    { href: '/admin/orders', label: t(locale, 'الطلبات', 'Orders') },
    { href: '/admin/payouts', label: t(locale, 'المدفوعات', 'Payouts') },
  ];
}

export function AdminNav({ locale }) {
  return <DashNav links={adminLinks(locale)} />;
}
