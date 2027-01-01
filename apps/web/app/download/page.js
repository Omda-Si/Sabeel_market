'use client';

import Link from 'next/link';
import { useLocale } from '@/components/Providers';
import { PageHeader } from '@/components/ui/PageHeader';
import { t } from '@/lib/api';

export default function DownloadPage() {
  const { locale } = useLocale();
  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'التطبيق', 'The app')}
        title={t(locale, 'تطبيق سبيل قريباً', 'The Sabeel app is coming soon')}
        lede={t(
          locale,
          'سنطلق التطبيق على آب ستور وجوجل بلاي بعد استقرار السوق. حتى ذلك الحين يمكنك التسوق من الموقع.',
          'The App Store and Google Play apps will launch after the marketplace is stable. Until then, you can shop on the website.',
        )}
      />
      <div className="download-panel">
        <div className="store-badges">
          <Link href="/products" className="store-badge">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.9-3.5.9s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.4-.9-2.5-3.9ZM14.7 6.3c.6-.8 1.1-1.9.9-3-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.8-.9 2.9 1 .1 2-.5 2.7-1.3Z"
              />
            </svg>
            <span>
              <small>{t(locale, 'قريباً على', 'Coming soon to')}</small>
              <strong>App Store</strong>
            </span>
          </Link>
          <Link href="/products" className="store-badge">
            <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#34a853"
                d="M3.6 20.4 13.2 12 3.6 3.6A2 2 0 0 0 3 5v14a2 2 0 0 0 .6 1.4Z"
              />
              <path
                fill="#fbbc04"
                d="m13.2 12 2.7-2.4 3.8 2.2c.8.4.8 1.6 0 2.1l-3.8 2.2L13.2 12Z"
              />
              <path fill="#ea4335" d="M3.6 3.6 13.2 12l2.7-2.4-8.7-5c-.7-.4-1.5-.2-1.6 1Z" />
              <path fill="#4285f4" d="M3.6 20.4c.2 1.1 1 .1 1.6-.1l8-4.6L13.2 12 3.6 20.4Z" />
            </svg>
            <span>
              <small>{t(locale, 'قريباً على', 'Coming soon to')}</small>
              <strong>Google Play</strong>
            </span>
          </Link>
        </div>
        <Link href="/products" className="btn btn-primary primary-btn">
          {t(locale, 'ابدأ التسوق', 'Start shopping')}
        </Link>
      </div>
    </div>
  );
}
