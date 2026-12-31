'use client';

import { useLocale } from '@/components/Providers';
import { PageHeader } from '@/components/ui/PageHeader';
import { t } from '@/lib/api';

export default function AboutPage() {
  const { locale } = useLocale();
  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'عن سبيل', 'About Sabeel')}
        title={t(locale, 'سوق يليق بالحرفة والأثر', 'A market worthy of craft and impact')}
        lede={t(
          locale,
          'سبيل يجمع الأسر المنتجة والجمعيات في مكان واحد، حتى يعرف المشتري من صنع القطعة ولماذا تستحق الشراء.',
          'Sabeel brings productive families and NGOs into one place, so a buyer can see who made a piece and why it is worth buying.',
        )}
      />
      <div className="section about-grid" style={{ paddingTop: 0 }}>
        <article>
          <h2>{t(locale, 'توثيق قبل الظهور', 'Verification before a store goes live')}</h2>
          <p className="muted">
            {t(
              locale,
              'كل أسرة أو جمعية تمر بمراجعة. المتجر لا يظهر للمشتري قبل الاعتماد، والمنتج لا يُعرض قبل مراجعة ثانية.',
              'Every family or NGO is reviewed. A store stays hidden until approval, and a product stays hidden until a second review.',
            )}
          </p>
        </article>
        <article>
          <h2>{t(locale, 'سعر واضح', 'A clear price')}</h2>
          <p className="muted">
            {t(
              locale,
              'الأسعار بالريال السعودي وتشمل ضريبة القيمة المضافة 15٪. لا رسوم مخفية عند عرض القطعة.',
              'Prices are in Saudi riyals and include 15% VAT. The listed price is the price of the piece.',
            )}
          </p>
        </article>
        <article>
          <h2>{t(locale, 'سلة واحدة، شحنات متعددة', 'One cart, several shipments')}</h2>
          <p className="muted">
            {t(
              locale,
              'يمكنك الشراء من أكثر من صانعة في طلب واحد. يُقسَّم الطلب بعد الدفع، ويجهّز كل بائع شحنته.',
              'You can buy from more than one maker in a single order. After payment the order splits, and each seller prepares their shipment.',
            )}
          </p>
        </article>
        <article>
          <h2>{t(locale, 'أثر ظاهر', 'Visible impact')}</h2>
          <p className="muted">
            {t(
              locale,
              'القضية مكتوبة على القطعة وعلى المتجر: دعم الأرامل، أو برامج الإعاقة، أو الأيتام، أو التعليم.',
              'The cause is written on the piece and on the store: widows, disability programs, orphans, or education.',
            )}
          </p>
        </article>
      </div>
    </div>
  );
}
