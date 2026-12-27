'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, t } from '@/lib/api';
import { useLocale } from '@/components/Providers';
import { ProductCard, ProductSkeleton } from '@/components/ProductCard';

export default function HomePage() {
  const { locale } = useLocale();
  const [products, setProducts] = useState(null);
  const [causes, setCauses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [stores, setStores] = useState([]);
  const [error, setError] = useState('');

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
      .catch((err) => setError(err.message));
  }, []);

  return (
    <>
      <section className="shell hero">
        <div>
          <div className="eyebrow">{t(locale, 'سوق الأثر', 'The impact marketplace')}</div>
          <h1>
            {t(
              locale,
              'تسوق بحرفة الأسر المنتجة، وادعم قضية تؤمن بها.',
              'Shop the craft of productive families, and support a cause you believe in.',
            )}
          </h1>
          <p className="lede">
            {t(
              locale,
              'سبيل ماركت يجمع الأزياء المحتشمة والديكور والفن والعافية في واجهات موثوقة للأسر والجمعيات.',
              'Sabeel Market brings modest fashion, décor, art, and wellness into trusted storefronts for families and NGOs.',
            )}
          </p>
          <div style={{ display: 'flex', gap: 12, marginTop: 24, flexWrap: 'wrap' }}>
            <Link className="primary-btn" href="/products">
              {t(locale, 'ابدأ التسوق', 'Start shopping')}
            </Link>
            <Link className="taupe-btn" href="/seller/apply">
              {t(locale, 'افتح متجرك', 'Open your store')}
            </Link>
          </div>
        </div>
        <div className="hero-card">
          <img
            src="https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=1400&q=80"
            alt=""
          />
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

      <section className="shell section">
        <div className="section-head">
          <h2>{t(locale, 'تسوق حسب الأثر', 'Shop by impact')}</h2>
        </div>
        <div className="grid-4">
          {causes.map((cause) => (
            <Link key={cause.id} href={`/products?cause=${cause.slug}`} className="cause-card">
              <span className="eyebrow">{t(locale, 'قضية', 'Cause')}</span>
              <strong>{t(locale, cause.labelAr, cause.labelEn)}</strong>
            </Link>
          ))}
        </div>
      </section>

      <section className="shell section">
        <div className="section-head">
          <h2>{t(locale, 'مختارات رائجة', 'Trending now')}</h2>
          <Link href="/products">{t(locale, 'عرض الكل', 'View all')}</Link>
        </div>
        {error ? <div className="error">{error}</div> : null}
        <div className="grid-4">
          {(products || Array.from({ length: 4 })).map((product, index) =>
            product ? (
              <ProductCard key={product.id} product={product} />
            ) : (
              <ProductSkeleton key={index} />
            ),
          )}
        </div>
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
              className="category-card"
            >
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
            <Link key={store.id} href={`/storefronts/${store.slug}`} className="store-card">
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
        <div className="panel" style={{ position: 'relative', overflow: 'hidden' }}>
          <div className="motif" />
          <div className="eyebrow">{t(locale, 'قريباً', 'Coming later')}</div>
          <h2>{t(locale, 'صندوق بركة الشهري', 'The monthly Barakah Box')}</h2>
          <p className="lede">
            {t(
              locale,
              'اشتراك يختار منتجات خيرية بعناية كل شهر. نبنيه بعد أن يستقر السوق.',
              'A monthly subscription of carefully chosen charity-supporting goods. We will launch it after the marketplace is stable.',
            )}
          </p>
        </div>
      </section>
    </>
  );
}
