'use client';

import Link from 'next/link';
import { Logo } from './Logo';
import { useLocale } from './Providers';
import { t } from '@/lib/api';

const SOCIALS = [
  {
    name: 'X',
    href: 'https://x.com',
    labelAr: 'سبيل على إكس',
    labelEn: 'Sabeel on X',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M14.7 10.4 22.2 2h-1.8l-6.5 7.3L8.7 2H3.2l7.9 11.2L3.2 22h1.8l6.9-7.8L15.3 22h5.5l-6.1-11.6Zm-2.4 2.8-.8-1.1L5.2 3.3h2.7l5.1 7.2.8 1.1 6.7 9.3h-2.7l-5.5-7.7Z"
        />
      </svg>
    ),
  },
  {
    name: 'Instagram',
    href: 'https://www.instagram.com',
    labelAr: 'سبيل على إنستغرام',
    labelEn: 'Sabeel on Instagram',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect
          x="3.5"
          y="3.5"
          width="17"
          height="17"
          rx="5"
          stroke="currentColor"
          strokeWidth="1.8"
        />
        <circle cx="12" cy="12" r="3.6" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17.2" cy="6.8" r="1" fill="currentColor" />
      </svg>
    ),
  },
  {
    name: 'Snapchat',
    href: 'https://www.snapchat.com',
    labelAr: 'سبيل على سناب شات',
    labelEn: 'Sabeel on Snapchat',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M12 3.4c2.8 0 4.8 2.2 4.8 5.1 0 1.4-.2 2.4-.2 3.1.8.4 1.7.7 2.4.8-.4.8-1.4 1.3-2.3 1.6.4.6 1.3 1.3 2.6 1.6-.8 1.2-2.4 1.5-3.5 1.7-.3.7-.9 1.8-2.3 2.4-.5.2-1 .3-1.5.3s-1-.1-1.5-.3c-1.4-.6-2-1.7-2.3-2.4-1.1-.2-2.7-.5-3.5-1.7 1.3-.3 2.2-1 2.6-1.6-.9-.3-1.9-.8-2.3-1.6.7-.1 1.6-.4 2.4-.8 0-.7-.2-1.7-.2-3.1 0-2.9 2-5.1 4.8-5.1Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
  {
    name: 'TikTok',
    href: 'https://www.tiktok.com',
    labelAr: 'سبيل على تيك توك',
    labelEn: 'Sabeel on TikTok',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M14.2 4v9.1a3.7 3.7 0 1 1-3.2-3.7"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <path
          d="M14.2 6.2c.8 1.8 2.3 3 4.3 3.3"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    name: 'WhatsApp',
    href: 'https://www.whatsapp.com',
    labelAr: 'سبيل على واتساب',
    labelEn: 'Sabeel on WhatsApp',
    icon: (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M5.2 18.4 6 15.6A7.4 7.4 0 1 1 8.6 18l-3.4.4Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path
          d="M9.2 9.4c.2 1.8 1.7 3.6 3.6 4.3l1.2-1.1c.2-.2.5-.2.7 0l1.6 1c.2.1.3.4.1.6-.6.9-1.7 1.3-2.8 1-2.6-.7-4.7-2.8-5.4-5.4-.3-1.1.1-2.2 1-2.8.2-.2.5-.1.6.1l1 1.6c.1.2.1.5 0 .7Z"
          fill="currentColor"
        />
      </svg>
    ),
  },
];

function StoreBadge({ store, locale }) {
  const apple = store === 'apple';
  return (
    <Link href="/download" className="store-badge">
      {apple ? (
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path
            fill="currentColor"
            d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.9-3.5.9s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.4-.9-2.5-3.9ZM14.7 6.3c.6-.8 1.1-1.9.9-3-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-.9 2.9 1 .1 2-.5 2.7-1.3Z"
          />
        </svg>
      ) : (
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path fill="#34a853" d="M3.6 20.4 13.2 12 3.6 3.6A2 2 0 0 0 3 5v14a2 2 0 0 0 .6 1.4Z" />
          <path fill="#fbbc04" d="m13.2 12 2.7-2.4 3.8 2.2c.8.4.8 1.6 0 2.1l-3.8 2.2L13.2 12Z" />
          <path fill="#ea4335" d="M3.6 3.6 13.2 12l2.7-2.4-8.7-5c-.7-.4-1.5-.2-1.6 1Z" />
          <path fill="#4285f4" d="M3.6 20.4c.2 1.1 1 .1 1.6-.1l8-4.6L13.2 12 3.6 20.4Z" />
        </svg>
      )}
      <span>
        <small>
          {apple ? t(locale, 'حمّل من', 'Download on the') : t(locale, 'احصل عليه من', 'Get it on')}
        </small>
        <strong>{apple ? 'App Store' : 'Google Play'}</strong>
      </span>
    </Link>
  );
}

export function Footer() {
  const { locale } = useLocale();
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div>
          <div className="brand">
            <Logo />
            <strong>{t(locale, 'سبيل', 'Sabeel')}</strong>
          </div>
          <p>
            {t(
              locale,
              'سوق لحرفة الأسر والجمعيات في السعودية. قصة الصانعة تظهر مع كل قطعة.',
              'A Saudi market for family and NGO craft. Every piece names the maker who made it.',
            )}
          </p>
        </div>
        <div>
          <strong>{t(locale, 'المتجر', 'Shop')}</strong>
          <Link href="/products">{t(locale, 'كل القطع', 'All pieces')}</Link>
          <Link href="/impact">{t(locale, 'تسوق بالأثر', 'Shop by impact')}</Link>
          <Link href="/storefronts">{t(locale, 'الصانعات', 'Makers')}</Link>
        </div>
        <div>
          <strong>{t(locale, 'السوق', 'Market')}</strong>
          <Link href="/about">{t(locale, 'كيف يعمل سبيل', 'How Sabeel works')}</Link>
          <Link href="/seller/apply">{t(locale, 'افتح متجرك', 'Open a store')}</Link>
          <Link href="/seller">{t(locale, 'لوحة البائع', 'Seller dashboard')}</Link>
        </div>
        <div>
          <strong>{t(locale, 'الحساب', 'Account')}</strong>
          <Link href="/account">{t(locale, 'حسابي', 'My account')}</Link>
          <Link href="/login">{t(locale, 'دخول بالجوال', 'Phone sign-in')}</Link>
          <Link href="/orders">{t(locale, 'طلباتي', 'My orders')}</Link>
          <Link href="/cart">{t(locale, 'السلة', 'Cart')}</Link>
        </div>
      </div>

      <div className="shell footer-connect">
        <div>
          <strong>{t(locale, 'حمّل التطبيق', 'Download the app')}</strong>
          <p>{t(locale, 'تسوّق الحرفة من جوالك قريباً.', 'Shop the craft from your phone soon.')}</p>
          <div className="store-badges">
            <StoreBadge store="apple" locale={locale} />
            <StoreBadge store="google" locale={locale} />
          </div>
        </div>
        <div>
          <strong>{t(locale, 'تابع سبيل', 'Follow Sabeel')}</strong>
          <p>
            {t(locale, 'إكس وإنستغرام وباقي المنصات.', 'X, Instagram, and the other channels.')}
          </p>
          <div className="social-row">
            {SOCIALS.map((social) => (
              <a
                key={social.name}
                href={social.href}
                className="social-link"
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t(locale, social.labelAr, social.labelEn)}
              >
                {social.icon}
              </a>
            ))}
          </div>
        </div>
      </div>

      <div className="shell footer-base">
        <span>{t(locale, 'سبيل © سوق الأثر في السعودية', 'Sabeel © Saudi impact market')}</span>
        <span>{t(locale, 'الأسعار بالريال وشاملة الضريبة', 'Prices in SAR, VAT included')}</span>
      </div>
    </footer>
  );
}
