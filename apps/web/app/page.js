'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, t } from '@/lib/api';
import { categoryImages, causeImages, storeImages } from '@/lib/media';
import { useLocale } from '@/components/Providers';
import { ProductMarquee } from '@/components/ProductMarquee';
import { StatusMessage } from '@/components/StatusMessage';
import { Button } from '@/components/ui/Button';

const CATEGORY_TONES = ['#e8f8ee', '#f8efd0', '#e4f4ea', '#f3e4b8', '#eef6ff', '#f7efe4'];
const LIVE_OFFERS = [
  ['صانعات موثّقة', 'Verified makers'],
  ['سعر شامل الضريبة', 'VAT-inclusive prices'],
  ['سلة واحدة لأكثر من متجر', 'One cart for many stores'],
  ['جودة عالية وسعر مميز', 'Good quality and a good price'],
];

export default function HomePage() {
  const { locale } = useLocale();
  const [products, setProducts] = useState(null);
  const [causes, setCauses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stores, setStores] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      api('/api/v1/products?limit=8'),
      api('/api/v1/causes'),
      api('/api/v1/categories'),
      api('/api/v1/storefronts'),
    ])
      .then(([productData, causeData, categoryData, storeData]) => {
        setProducts(productData.data);
        setCauses(causeData.data);
        setCategories(categoryData.data);
        setStores(storeData.data);
      })
      .catch((err) => setError(err));
  }, []);

  return (
    <>
      <section className="shell">
        <div className="hero-market">
          <div className="hero-copy">
            <span className="hero-kicker">
              <i className="live-dot" aria-hidden="true" />
              {t(locale, 'صانعات موثّقة', 'Verified makers')}
            </span>
            <h1>
              <span>{t(locale, 'تسوق الحرفة،', 'Shop the craft,')}</span>
              <em>{t(locale, 'وادعم الصانع', 'and support the maker')}</em>
            </h1>
            <p>
              {t(
                locale,
                'كل ما تحتاجه في مكان واحد، بجودة عالية وسعر مميز.',
                'All you need in one place, with good quality and a good price.',
              )}
            </p>
            <Link href="/products" className="hero-cta">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M6 7h15l-1.4 8.2a2 2 0 0 1-2 1.8H9.2a2 2 0 0 1-2-1.7L6 7Z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M6 7 5.2 4H3"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
                <circle cx="10" cy="20" r="1.2" fill="currentColor" />
                <circle cx="17" cy="20" r="1.2" fill="currentColor" />
              </svg>
              {t(locale, 'ابدأ التسوق', 'Start shopping')}
            </Link>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <span className="hero-leaf" />
            <img className="hero-main" src="/media/abaya.jpg" alt="" />
            <img className="hero-side" src="/media/oud.jpg" alt="" />
            <img className="hero-third" src="/media/dates.jpg" alt="" />
          </div>
        </div>
        <div className="live-ticker" aria-hidden="true">
          <div className="live-ticker-track">
            {[...LIVE_OFFERS, ...LIVE_OFFERS].map(([ar, en], index) => (
              <span key={`${en}-${index}`}>
                <i />
                {t(locale, ar, en)}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="shell trust-wrap">
        <div className="trust-pills">
          <article>
            <span className="trust-icon">✓</span>
            <div>
              <strong>{t(locale, 'دفع آمن', 'Secure payment')}</strong>
              <span>
                {t(locale, 'تأكيد فوري بعد الدفع.', 'Instant confirmation after payment.')}
              </span>
            </div>
          </article>
          <article>
            <span className="trust-icon">↗</span>
            <div>
              <strong>{t(locale, 'شحن من الصانعة', 'Ships from maker')}</strong>
              <span>
                {t(locale, 'كل صانعة تجهّز شحنتها.', 'Each maker prepares their shipment.')}
              </span>
            </div>
          </article>
          <article>
            <span className="trust-icon">﷼</span>
            <div>
              <strong>{t(locale, 'سعر شامل الضريبة', 'VAT-inclusive price')}</strong>
              <span>
                {t(locale, 'ما تراه هو سعر القطعة.', 'The listed price is the piece price.')}
              </span>
            </div>
          </article>
          <article>
            <span className="trust-icon">▣</span>
            <div>
              <strong>{t(locale, 'سلة واحدة', 'One shared cart')}</strong>
              <span>{t(locale, 'اشترِ من أكثر من متجر.', 'Buy from more than one store.')}</span>
            </div>
          </article>
        </div>
      </section>

      {error ? (
        <div className="shell">
          <StatusMessage error={error} />
        </div>
      ) : null}

      <section className="shell section">
        <div className="section-head">
          <h2>{t(locale, 'تسوق حسب الحرفة', 'Shop by craft')}</h2>
          <Link href="/products">{t(locale, 'عرض الكل', 'See all')}</Link>
        </div>
        <div className="craft-circles">
          {categories.map((category, index) => (
            <Link
              key={category.id}
              href={`/products?category=${category.slug}`}
              className="craft-card"
              style={{ background: CATEGORY_TONES[index % CATEGORY_TONES.length] }}
            >
              <span>
                <img src={categoryImages[category.slug] || '/media/decor.jpg'} alt="" />
              </span>
              <strong>{t(locale, category.nameAr, category.nameEn)}</strong>
            </Link>
          ))}
        </div>
      </section>

      <section className="shell section">
        <div className="section-head">
          <h2>{t(locale, 'الأكثر مبيعاً', 'Best sellers')}</h2>
          <Link href="/products">{t(locale, 'المتجر', 'See all')}</Link>
        </div>
        {!error && products && products.length === 0 ? (
          <StatusMessage
            empty={t(locale, 'لا توجد منتجات معروضة حالياً.', 'No products are listed yet.')}
          />
        ) : (
          <div data-testid="home-products">
            <ProductMarquee products={products} />
          </div>
        )}
      </section>

      <section className="shell section">
        <div className="section-head">
          <h2>{t(locale, 'الصانعات', 'Makers')}</h2>
          <Link href="/storefronts">{t(locale, 'كل المتاجر', 'All stores')}</Link>
        </div>
        <div className="review-grid">
          {stores.map((store) => (
            <Link key={store.id} href={`/storefronts/${store.slug}`} className="review-card">
              <div className="review-head">
                <img src={storeImages[store.slug] || '/media/tray.jpg'} alt="" />
                <div>
                  <strong>{t(locale, store.nameAr, store.nameEn)}</strong>
                  <span>
                    {store.sellerType === 'NGO'
                      ? t(locale, 'جمعية موثّقة', 'Verified NGO')
                      : t(locale, 'أسرة منتجة', 'Productive family')}
                  </span>
                </div>
              </div>
              <p>{t(locale, store.storyAr, store.storyEn)}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="shell section">
        <div className="section-head">
          <h2>{t(locale, 'تسوق بالأثر', 'Shop by impact')}</h2>
          <Link href="/impact">{t(locale, 'القضايا', 'Causes')}</Link>
        </div>
        <div className="cause-cards">
          {causes.map((cause, index) => (
            <Link
              key={cause.id}
              href={`/products?cause=${cause.slug}`}
              className={index === 0 ? 'cause-tile cause-tile-lime' : 'cause-tile'}
            >
              <img src={causeImages[cause.slug] || '/media/tray.jpg'} alt="" />
              <div>
                <strong>{t(locale, cause.labelAr, cause.labelEn)}</strong>
                <p className="muted">
                  {cause.slug === 'support-widows'
                    ? t(
                        locale,
                        'عمل أسري يفتح باب الرزق للأرامل في الحي.',
                        'Family work that opens a livelihood for widows nearby.',
                      )
                    : cause.slug === 'support-disability'
                      ? t(
                          locale,
                          'ورش دامجة تصنع هدايا وقطعاً فنية.',
                          'Inclusive workshops making gifts and art pieces.',
                        )
                      : cause.slug === 'support-orphans'
                        ? t(
                            locale,
                            'مشتريات تعود إلى رعاية الأيتام وتعليمهم.',
                            'Purchases that return to the care and education of orphans.',
                          )
                        : t(
                            locale,
                            'حرفة بيتية تدعم حلقات تعليم الأطفال.',
                            'Home craft that supports children’s study circles.',
                          )}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="shell section">
        <div className="barakah">
          <img src="/media/dates.jpg" alt={t(locale, 'صندوق تمور', 'Date gift box')} />
          <div>
            <div className="kicker">{t(locale, 'قريباً', 'Coming next')}</div>
            <h3>{t(locale, 'صندوق بركة الشهري', 'The monthly Barakah Box')}</h3>
            <p className="lede">
              {t(
                locale,
                'تمور، وعود، وقطعة من حرفة أسرة منتجة. يُطلق بعد استقرار السوق.',
                'Dates, oud, and one piece from a productive family. It launches after the marketplace is stable.',
              )}
            </p>
            <Button href="/products" variant="secondary">
              {t(locale, 'استكشف القطع', 'Explore pieces')}
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
