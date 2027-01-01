'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, t } from '@/lib/api';
import { storeImages } from '@/lib/media';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';

export default function StorefrontsPage() {
  const { locale } = useLocale();
  const [stores, setStores] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api('/api/v1/storefronts')
      .then((data) => setStores(data.data))
      .catch((err) => setError(err));
  }, []);

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'الصانعات', 'The makers')}
        title={t(locale, 'أسر وجمعيات موثّقة', 'Verified families and NGOs')}
        lede={t(
          locale,
          'كل متجر يحمل قصة صاحبته والقضايا التي يدعمها عملها.',
          'Each store carries the maker’s story and the causes her work supports.',
        )}
      />
      <div className="section" style={{ paddingTop: 0 }}>
        {error ? <StatusMessage error={error} /> : null}
        {!error && stores && stores.length === 0 ? (
          <StatusMessage
            empty={t(locale, 'لا توجد متاجر معروضة حالياً.', 'No stores are live yet.')}
          />
        ) : null}
        <div className="maker-cards">
          {(stores || []).map((store) => (
            <Link key={store.id} href={`/storefronts/${store.slug}`} className="maker-tile">
              <img src={storeImages[store.slug] || '/media/hands.jpg'} alt="" />
              <div className="kicker">
                {store.sellerType === 'NGO'
                  ? t(locale, 'جمعية', 'NGO')
                  : t(locale, 'أسرة منتجة', 'Family')}
              </div>
              <h3>{t(locale, store.nameAr, store.nameEn)}</h3>
              <p className="muted">{t(locale, store.storyAr, store.storyEn)}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
