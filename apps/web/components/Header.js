'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Logo } from './Logo';
import { CartIcon } from './CartIcon';
import { useAuth, useCart, useLocale } from './Providers';
import { t } from '@/lib/api';

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="6.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M16 16.5 20 20.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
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

export function Header() {
  const { locale, setLocale } = useLocale();
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const count = cart?.itemCount || 0;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  function search(event) {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : '/products');
    setOpen(false);
  }

  const sellerLink =
    user?.roles?.includes('SELLER') || user?.roles?.includes('NGO') ? '/seller' : '/seller/apply';

  return (
    <header className="site-header">
      <a className="skip-link" href="#content">
        {t(locale, 'تخطَّ إلى المحتوى', 'Skip to content')}
      </a>
      <div className="top-bar">
        <div className="shell top-bar-inner">
          <span>
            {t(locale, 'تسوق الحرفة، وادعم الصانع', 'Shop the craft, and support the maker')}
          </span>
          <div className="top-bar-links">
            <Link href={user ? '/orders' : '/login'}>
              {t(locale, 'تتبع طلبك', 'Track your order')}
            </Link>
            <Link href="/about">{t(locale, 'مساعدة', 'Help')}</Link>
            <Link href={user ? '/account' : '/login'}>{t(locale, 'حسابي', 'Account')}</Link>
          </div>
        </div>
      </div>
      <div className="shell header-inner">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <Logo />
          <strong>{t(locale, 'سبيل', 'Sabeel')}</strong>
        </Link>

        <form className="header-search hide-mobile" onSubmit={search} role="search">
          <SearchIcon />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t(locale, 'ابحث عن منتج...', 'Search for a product...')}
            aria-label={t(locale, 'بحث', 'Search')}
          />
          <button type="submit">{t(locale, 'بحث', 'Search')}</button>
        </form>

        <div className="header-actions">
          <button
            className="lang-btn"
            type="button"
            onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
          >
            {locale === 'ar' ? 'EN' : 'عربي'}
          </button>
          <Link
            className="icon-circle hide-mobile"
            href={user ? '/account' : '/login'}
            aria-label={t(locale, 'حسابي', 'Account')}
          >
            <UserIcon />
          </Link>
          <Link className="cart-link" href="/cart" aria-label={t(locale, 'السلة', 'Cart')}>
            <CartIcon />
            <span className="cart-link-label">{t(locale, 'السلة', 'Cart')}</span>
            {count ? <em aria-live="polite">{count}</em> : null}
          </Link>
          {user ? (
            <>
              {user.roles?.includes('ADMIN') ? (
                <Link className="hide-mobile text-link" href="/admin">
                  {t(locale, 'الإدارة', 'Admin')}
                </Link>
              ) : null}
              <Link className="hide-mobile text-link" href={sellerLink}>
                {user.roles?.includes('SELLER') || user.roles?.includes('NGO')
                  ? t(locale, 'البائع', 'Seller')
                  : t(locale, 'بِع معنا', 'Sell')}
              </Link>
              <button className="icon-btn hide-mobile" type="button" onClick={logout}>
                {t(locale, 'خروج', 'Log out')}
              </button>
            </>
          ) : (
            <Link className="btn btn-primary primary-btn hide-mobile" href="/login">
              {t(locale, 'دخول', 'Sign in')}
            </Link>
          )}
          <button
            className="icon-btn menu-btn"
            type="button"
            aria-expanded={open}
            aria-controls="mobile-nav"
            onClick={() => setOpen((value) => !value)}
          >
            {open ? t(locale, 'إغلاق', 'Close') : t(locale, 'القائمة', 'Menu')}
          </button>
        </div>
      </div>
      <nav
        className="shell site-nav hide-mobile"
        aria-label={t(locale, 'التنقل الرئيسي', 'Primary')}
      >
        <Link href="/" aria-current={pathname === '/' ? 'page' : undefined}>
          {t(locale, 'الرئيسية', 'Home')}
        </Link>
        <Link
          href="/products"
          aria-current={pathname?.startsWith('/products') ? 'page' : undefined}
        >
          {t(locale, 'الأقسام', 'Categories')}
        </Link>
        <Link href="/impact" aria-current={pathname?.startsWith('/impact') ? 'page' : undefined}>
          {t(locale, 'عروض الأثر', 'Impact offers')}
        </Link>
        <Link
          href="/storefronts"
          aria-current={pathname?.startsWith('/storefronts') ? 'page' : undefined}
        >
          {t(locale, 'الصانعات', 'Makers')}
        </Link>
        <Link href="/about" aria-current={pathname?.startsWith('/about') ? 'page' : undefined}>
          {t(locale, 'من نحن', 'About')}
        </Link>
      </nav>
      {open ? (
        <div className="mobile-drawer" id="mobile-nav">
          <div className="shell">
            <form className="header-search mobile-search" onSubmit={search} role="search">
              <SearchIcon />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t(locale, 'ابحث عن منتج...', 'Search for a product...')}
                aria-label={t(locale, 'بحث', 'Search')}
              />
              <button type="submit">{t(locale, 'بحث', 'Search')}</button>
            </form>
            <Link href="/" onClick={() => setOpen(false)}>
              {t(locale, 'الرئيسية', 'Home')}
            </Link>
            <Link href="/products" onClick={() => setOpen(false)}>
              {t(locale, 'المتجر', 'Shop')}
            </Link>
            <Link href="/impact" onClick={() => setOpen(false)}>
              {t(locale, 'تسوق بالأثر', 'Shop by impact')}
            </Link>
            <Link href="/storefronts" onClick={() => setOpen(false)}>
              {t(locale, 'الصانعات', 'Makers')}
            </Link>
            <Link href="/about" onClick={() => setOpen(false)}>
              {t(locale, 'عن سبيل', 'About')}
            </Link>
            <Link href={sellerLink} onClick={() => setOpen(false)}>
              {t(locale, 'بِع معنا', 'Sell with us')}
            </Link>
            <button type="button" onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}>
              {locale === 'ar' ? 'English' : 'العربية'}
            </button>
            {user?.roles?.includes('ADMIN') ? (
              <Link href="/admin" onClick={() => setOpen(false)}>
                {t(locale, 'الإدارة', 'Admin')}
              </Link>
            ) : null}
            {user ? (
              <>
                <Link href="/account" onClick={() => setOpen(false)}>
                  {t(locale, 'حسابي', 'My account')}
                </Link>
                <Link href="/orders" onClick={() => setOpen(false)}>
                  {t(locale, 'طلباتي', 'Orders')}
                </Link>
                <button type="button" onClick={logout}>
                  {t(locale, 'خروج', 'Log out')}
                </button>
              </>
            ) : (
              <Link href="/login" onClick={() => setOpen(false)}>
                {t(locale, 'دخول بالجوال', 'Phone sign-in')}
              </Link>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
