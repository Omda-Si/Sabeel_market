'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, t } from '@/lib/api';
import { causeImages } from '@/lib/media';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';

const COPY = {
  'support-widows': [
    'قطع من أسر تعيل بيوتاً وتفتح عملاً للأرامل في الحي.',
    'Pieces from families who keep households going and open work for widows nearby.',
  ],
  'support-disability': [
    'ورش دامجة تشرك المستفيدين في صناعة الهدايا والفن.',
    'Inclusive workshops that involve participants in making gifts and art.',
  ],
  'support-orphans': [
    'مشتريات تدعم رعاية الأيتام وتعليمهم عبر شركاء موثّقين.',
    'Purchases that support the care and education of orphans through verified partners.',
  ],
  'support-education': [
    'حرفة بيتية يعود ريعها إلى حلقات تعليم الأطفال.',
    'Home craft whose proceeds return to children’s study circles.',
  ],
};

export default function ImpactPage() {
  const { locale } = useLocale();
  const [causes, setCauses] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api('/api/v1/causes')
      .then((data) => setCauses(data.data))
      .catch((err) => setError(err));
  }, []);

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'تسوق بالأثر', 'Shop by impact')}
        title={t(locale, 'القضية جزء من القطعة', 'The cause is part of the piece')}
        lede={t(
          locale,
          'كل منتج يوضح الأسرة أو الجمعية التي صنعته، والقضية التي تدعمها مشترياتك.',
          'Every product names the family or NGO that made it, and the cause your purchase supports.',
        )}
      />
      <div className="section" style={{ paddingTop: 0 }}>
        {error ? <StatusMessage error={error} /> : null}
        <div className="cause-cards">
          {(causes || []).map((cause) => (
            <Link key={cause.id} href={`/products?cause=${cause.slug}`} className="cause-tile">
              <img src={causeImages[cause.slug] || '/media/hands.jpg'} alt="" />
              <div>
                <strong>{t(locale, cause.labelAr, cause.labelEn)}</strong>
                <p className="muted">
                  {COPY[cause.slug]
                    ? t(locale, COPY[cause.slug][0], COPY[cause.slug][1])
                    : t(
                        locale,
                        'تصفح القطع المرتبطة بهذه القضية.',
                        'Browse pieces tied to this cause.',
                      )}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
