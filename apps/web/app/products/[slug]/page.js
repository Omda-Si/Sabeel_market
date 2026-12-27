'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api, formatSar, t } from '@/lib/api';
import { useCart, useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';

export default function ProductDetailPage() {
  const { slug } = useParams();
  const router = useRouter();
  const { locale } = useLocale();
  const { refreshCart } = useCart();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api(`/api/v1/products/${slug}`)
      .then((data) => setProduct(data.product))
      .catch((err) => setError(err));
  }, [slug]);

  async function addToCart() {
    setBusy(true);
    try {
      await api('/api/v1/cart/items', {
        method: 'POST',
        body: { variantId: product.variants[0].id, quantity: 1 },
      });
      await refreshCart();
      router.push('/cart');
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  if (error) {
    return (
      <div className="shell section">
        <StatusMessage error={error} />
      </div>
    );
  }
  if (!product) return <div className="shell section skeleton" style={{ height: 420 }} />;

  return (
    <div className="shell detail">
      <div className="detail-media">
        {product.images?.[0]?.url ? (
          <img src={product.images[0].url} alt={t(locale, product.titleAr, product.titleEn)} />
        ) : null}
      </div>
      <div className="detail-copy">
        <Link href={`/storefronts/${product.storefront.slug}`} className="eyebrow">
          {t(locale, product.storefront.nameAr, product.storefront.nameEn)}
        </Link>
        <h1 className="page-title">{t(locale, product.titleAr, product.titleEn)}</h1>
        <div className="price">{formatSar(product.minPriceHalalas, locale)}</div>
        <p>{t(locale, product.descriptionAr, product.descriptionEn)}</p>
        <div className="impact">
          <strong>
            {t(locale, 'مشترياتك تدعم ', 'Your purchase supports ')}
            {product.cause ? t(locale, product.cause.labelAr, product.cause.labelEn) : ''}
          </strong>
          <p>{t(locale, product.storyAr, product.storyEn)}</p>
        </div>
        <button className="primary-btn" type="button" onClick={addToCart} disabled={busy}>
          {t(locale, 'أضف إلى السلة', 'Add to cart')}
        </button>
      </div>
    </div>
  );
}
