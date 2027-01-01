'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth, useCart, useLocale } from './Providers';
import { CartIcon } from './CartIcon';
import { t } from '@/lib/api';

function HomeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 10.5 12 4l8 6.5V20a1 1 0 0 1-1 1h-5v-6H10v6H5a1 1 0 0 1-1-1v-9.5Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function ShopIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 8h14l-1.2 11.2A2 2 0 0 1 15.8 21H8.2a2 2 0 0 1-2-1.8L5 8Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
      <path d="M9 8V7a3 3 0 0 1 6 0v1" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

function ImpactIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 20s-7-4.4-7-9.2A3.8 3.8 0 0 1 12 8a3.8 3.8 0 0 1 7 2.8C19 15.6 12 20 12 20Z"
        stroke="currentColor"
        strokeWidth="1.7"
      />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M5 19c1.4-3.2 4-4.8 7-4.8s5.6 1.6 7 4.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const { locale } = useLocale();
  const { user } = useAuth();
  const { cart } = useCart();
  const count = cart?.itemCount || 0;
  const accountHref = user ? '/account' : '/login';

  return (
    <nav className="bottom-nav" aria-label={t(locale, 'تنقل الجوال', 'Mobile navigation')}>
      <div className="bottom-nav-pill">
        <Link href="/" aria-current={pathname === '/' ? 'page' : undefined}>
          <HomeIcon />
          <span>{t(locale, 'الرئيسية', 'Home')}</span>
        </Link>
        <Link
          href="/products"
          aria-current={pathname?.startsWith('/products') ? 'page' : undefined}
        >
          <ShopIcon />
          <span>{t(locale, 'المتجر', 'Shop')}</span>
        </Link>
        <Link href="/impact" aria-current={pathname?.startsWith('/impact') ? 'page' : undefined}>
          <ImpactIcon />
          <span>{t(locale, 'الأثر', 'Impact')}</span>
        </Link>
        <Link
          href={accountHref}
          aria-current={
            pathname?.startsWith('/account') ||
            pathname?.startsWith('/orders') ||
            pathname === '/login'
              ? 'page'
              : undefined
          }
        >
          <UserIcon />
          <span>{t(locale, 'حسابي', 'Account')}</span>
        </Link>
      </div>
      <Link className="bottom-cart" href="/cart" aria-label={t(locale, 'السلة', 'Cart')}>
        <CartIcon size={24} />
        {count ? <em>{count}</em> : null}
      </Link>
    </nav>
  );
}
