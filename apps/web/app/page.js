'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, t } from '@/lib/api';
import { categoryImages, causeImages, storeImages } from '@/lib/media';
import { useLocale } from '@/components/Providers';
import { ProductCard, ProductSkeleton } from '@/components/ProductCard';
import { StatusMessage } from '@/components/StatusMessage';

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
      <section className="shell hero">
        <div>
          <div className="eyebrow">{t(locale, 'سوق الأثر', 'The impact marketplace')}</div>
          <h1>
            {t(
              locale,
              'حرفة الأسر المنتجة، في سوق يليق بها.',
              'The craft of productive families, in a market worthy of it.',
            )}
          </h1>
          <p className="lede">
            {t(
              locale,
              'عباءات محتشمة، وديكور بيت، وفن وخط، وعود. كل قطعة تحمل قصة صانعتها والقضية التي تدعمها.',
              'Modest abayas, home pieces, calligraphy, and oud. Every piece carries the maker’s story and the cause it supports.',
            )}
          </p>
          <div className="hero-actions">
            <Link className="primary-btn" href="/products">
              {t(locale, 'ابدأ التسوق', 'Start shopping')}
            </Link>
            <Link className="taupe-btn" href="/seller/apply">
              {t(locale, 'افتح متجرك', 'Open your store')}
            </Link>
          </div>
          <div className="hero-meta">
            <span>{t(locale, 'أسعار شاملة الضريبة', 'VAT included')}</span>
            <span>{t(locale, 'توصيل لكل بائع', 'Each seller ships separately')}</span>
            <span>{t(locale, 'المدينة · مكة · الرياض', 'Madinah · Makkah · Riyadh')}</span>
          </div>
        </div>
        <div className="hero-card">
          <img src="/media/hero.jpg" alt={t(locale, 'عباءة محتشمة', 'Modest abaya')} />
          <div className="hero-overlay">
            <strong>{t(locale, 'مشغل أم عبدالله', 'Umm Abdullah Atelier')}</strong>
            <div className="muted">
              {t(
                locale,
                'كل عباءة تدعم الأرامل في المدينة.',
                'Every abaya supports widows in Madinah.',
              )}
            </div>
          </div>
        </div>
      </section>

      {error ? (
        <div className="shell">
          <StatusMessage error={error} />
        </div>
      ) : null}

      <section className="shell section">
        <div className="section-head">
          <div>
            <div className="eyebrow">{t(locale, 'تسوق بالأثر', 'Shop by impact')}</div>
            <h2>
              {t(locale, 'اختر القضية التي تريد دعمها', 'Choose the cause you want to support')}
            </h2>
          </div>
        </div>
        <div className="grid-4">
          {causes.map((cause) => (
            <Link
              key={cause.id}
              href={`/products?cause=${cause.slug}`}
              className="cause-card media-tile"
            >
              <img src={causeImages[cause.slug] || '/media/hands.jpg'} alt="" />
              <div>
                <span className="eyebrow">{t(locale, 'قضية', 'Cause')}</span>
                <strong>{t(locale, cause.labelAr, cause.labelEn)}</strong>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="shell section">
        <div className="section-head">
          <h2>{t(locale, 'مختارات رائجة', 'Trending now')}</h2>
          <Link href="/products">{t(locale, 'عرض الكل', 'View all')}</Link>
        </div>
        {!error && products && products.length === 0 ? (
          <StatusMessage
            empty={t(locale, 'لا توجد منتجات معروضة حالياً.', 'No products are listed yet.')}
          />
        ) : (
          <div className="grid-4" data-testid="home-products">
            {(products || Array.from({ length: 4 })).map((product, index) =>
              product ? (
                <ProductCard key={product.id} product={product} />
              ) : (
                <ProductSkeleton key={index} />
              ),
            )}
          </div>
        )}
      </section>

      <section className="shell section">
        <div className="section-head">
          <h2>{t(locale, 'التصنيفات', 'Categories')}</h2>
        </div>
        <div className="grid-4">
          {categories.map((category) => (
            <Link
              key={category.id}
              href={`/products?category=${category.slug}`}
              className="category-card media-tile"
            >
              <img src={categoryImages[category.slug] || '/media/decor.jpg'} alt="" />
              <strong>{t(locale, category.nameAr, category.nameEn)}</strong>
            </Link>
          ))}
        </div>
      </section>

      <section className="shell section">
        <div className="section-head">
          <h2>{t(locale, 'أسر وجمعيات مختارة', 'Featured families and NGOs')}</h2>
        </div>
        <div className="grid-3">
          {stores.map((store) => (
            <Link
              key={store.id}
              href={`/storefronts/${store.slug}`}
              className="store-card media-tile"
            >
              <img src={storeImages[store.slug] || '/media/hands.jpg'} alt="" />
              <div className="eyebrow">
                {store.sellerType === 'NGO'
                  ? t(locale, 'جمعية', 'NGO')
                  : t(locale, 'أسرة منتجة', 'Family')}
              </div>
              <h3>{t(locale, store.nameAr, store.nameEn)}</h3>
              <p className="muted">{t(locale, store.storyAr, store.storyEn)}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="shell section">
        <div className="barakah">
          <img src="/media/dates.jpg" alt={t(locale, 'صندوق تمور', 'Date gift box')} />
          <div>
            <div className="eyebrow">{t(locale, 'قريباً', 'Coming later')}</div>
            <h2>{t(locale, 'صندوق بركة الشهري', 'The monthly Barakah Box')}</h2>
            <p className="lede">
              {t(
                locale,
                'صندوق يُختار بعناية كل شهر: تمور، وعود، وقطعة من حرفة أسرة منتجة. نطلقه بعد استقرار السوق.',
                'A monthly box chosen with care: dates, oud, and one piece from a productive family. It launches after the marketplace is stable.',
              )}
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
