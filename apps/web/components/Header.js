'use client';

import Link from 'next/link';
import { Logo } from './Logo';
import { useAuth, useCart, useLocale } from './Providers';
import { t } from '@/lib/api';

export function Header() {
  const { locale, setLocale } = useLocale();
  const { user, logout } = useAuth();
  const { cart } = useCart();
  const count = cart?.itemCount || 0;

  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link href="/" className="brand">
          <Logo compact />
          <div>
            <strong>Sabeel Market</strong>
            <span>{t(locale, 'تمكين التجارة الحلال بهدف', 'Halal commerce with purpose')}</span>
          </div>
        </Link>
        <nav className="nav">
          <Link className="hide-mobile" href="/products">
            {t(locale, 'المتجر', 'Shop')}
          </Link>
          <Link className="hide-mobile" href="/products?cause=support-widows">
            {t(locale, 'تسوق بالأثر', 'Shop by impact')}
          </Link>
          {user?.roles?.includes('ADMIN') ? (
            <Link className="hide-mobile" href="/admin">
              {t(locale, 'الإدارة', 'Admin')}
            </Link>
          ) : null}
          {user?.roles?.includes('SELLER') || user?.roles?.includes('NGO') ? (
            <Link className="hide-mobile" href="/seller">
              {t(locale, 'البائع', 'Seller')}
            </Link>
          ) : (
            <Link className="hide-mobile" href="/seller/apply">
              {t(locale, 'بِع معنا', 'Sell with us')}
            </Link>
          )}
          <button
            className="icon-btn"
            type="button"
            onClick={() => setLocale(locale === 'ar' ? 'en' : 'ar')}
          >
            {locale === 'ar' ? 'EN' : 'عربي'}
          </button>
          <Link href="/cart">
            {t(locale, 'السلة', 'Cart')} {count ? `(${count})` : ''}
          </Link>
          {user ? (
            <>
              <Link href="/orders">{t(locale, 'طلباتي', 'Orders')}</Link>
              <button className="icon-btn" type="button" onClick={logout}>
                {t(locale, 'خروج', 'Log out')}
              </button>
            </>
          ) : (
            <Link className="primary-btn" href="/login">
              {t(locale, 'دخول', 'Sign in')}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
