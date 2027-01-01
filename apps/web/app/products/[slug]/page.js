'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { api, formatSar, t } from '@/lib/api';
import { useCart, useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { Button } from '@/components/ui/Button';

const OPTION_NAMES = {
  size: ['المقاس', 'Size'],
  color: ['اللون', 'Color'],
};

const OPTION_VALUES = {
  black: ['أسود', 'Black'],
  white: ['أبيض', 'White'],
  beige: ['بيج', 'Beige'],
  navy: ['كحلي', 'Navy'],
  olive: ['زيتي', 'Olive'],
};

function optionLabel(options, locale) {
  if (!options || typeof options !== 'object') return '';
  return Object.entries(options)
    .map(([key, value]) => {
      const names = OPTION_NAMES[key];
      const label = names ? (locale === 'en' ? names[1] : names[0]) : key;
      const mapped = OPTION_VALUES[String(value).toLowerCase()];
      const shown = mapped ? (locale === 'en' ? mapped[1] : mapped[0]) : value;
      return `${label}: ${shown}`;
    })
    .join(' · ');
}

export default function ProductDetailPage() {
  const { slug } = useParams();
  const { locale } = useLocale();
  const { refreshCart } = useCart();
  const router = useRouter();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [imageIndex, setImageIndex] = useState(0);
  const [variantId, setVariantId] = useState('');
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    api(`/api/v1/products/${slug}`)
      .then((data) => {
        setProduct(data.product);
        const first =
          data.product.variants?.find((variant) => variant.isDefault) || data.product.variants?.[0];
        setVariantId(first?.id || '');
      })
      .catch((err) => setError(err));
  }, [slug]);

  const variant = useMemo(
    () => product?.variants?.find((item) => item.id === variantId) || product?.variants?.[0],
    [product, variantId],
  );

  async function addToCart(nextPath) {
    if (!variant) return;
    setBusy(true);
    setError(null);
    try {
      await api('/api/v1/cart/items', {
        method: 'POST',
        body: { variantId: variant.id, quantity },
      });
      await refreshCart();
      setAdded(true);
      if (nextPath) router.push(nextPath);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  if (error && !product) {
    return (
      <div className="shell section">
        <StatusMessage error={error} />
      </div>
    );
  }
  if (!product) return <div className="shell section skeleton" style={{ height: 420 }} />;

  const images = product.images?.length ? product.images : [];
  const current = images[imageIndex] || images[0];
  const soldOut = !variant || variant.stock <= 0;

  return (
    <div className="shell detail">
      <div>
        <div className="detail-media gallery-main">
          {current?.url ? (
            <img
              src={current.url}
              alt={t(locale, current.altAr || product.titleAr, current.altEn || product.titleEn)}
            />
          ) : null}
        </div>
        {images.length > 1 ? (
          <div className="gallery-thumbs">
            {images.map((image, index) => (
              <button
                key={image.id || image.url}
                type="button"
                aria-current={index === imageIndex}
                onClick={() => setImageIndex(index)}
              >
                <img src={image.url} alt="" />
              </button>
            ))}
          </div>
        ) : null}
      </div>
      <div className="detail-copy">
        <Link href={`/storefronts/${product.storefront.slug}`} className="kicker">
          {t(locale, product.storefront.nameAr, product.storefront.nameEn)}
        </Link>
        <h1 className="page-title">{t(locale, product.titleAr, product.titleEn)}</h1>
        <div className="price-line">
          <div className="price">
            {formatSar(variant?.priceHalalas || product.minPriceHalalas, locale)}
          </div>
          <span className="lime-badge">{t(locale, 'شامل الضريبة', 'VAT included')}</span>
        </div>
        <p className="muted">
          {t(locale, 'السعر شامل ضريبة القيمة المضافة.', 'Price includes VAT.')}
        </p>
        <p>{t(locale, product.descriptionAr, product.descriptionEn)}</p>
        {product.variants?.length > 1 ? (
          <div className="option-row" role="group" aria-label={t(locale, 'الخيارات', 'Options')}>
            {product.variants.map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={item.id === variant?.id}
                onClick={() => setVariantId(item.id)}
              >
                {optionLabel(item.options, locale) || item.sku}
              </button>
            ))}
          </div>
        ) : product.variants?.[0]?.options && Object.keys(product.variants[0].options).length ? (
          <p className="caption">{optionLabel(product.variants[0].options, locale)}</p>
        ) : null}
        <div className="impact">
          <strong>
            {t(locale, 'القضية: ', 'Cause: ')}
            {product.cause ? t(locale, product.cause.labelAr, product.cause.labelEn) : ''}
          </strong>
          <p>{t(locale, product.storyAr, product.storyEn)}</p>
        </div>
        <div className="info-stack">
          <div className="info-row">
            <span>
              {soldOut ? t(locale, 'غير متوفر', 'Sold out') : t(locale, 'متوفر', 'In stock')}
            </span>
            <span className="muted">
              {t(locale, product.storefront.nameAr, product.storefront.nameEn)}
            </span>
          </div>
          <div className="info-row">
            <span>{t(locale, 'الأثر', 'Cause')}</span>
            <span className="muted">
              {product.cause
                ? t(locale, product.cause.labelAr, product.cause.labelEn)
                : t(locale, 'سوق سبيل', 'Sabeel Market')}
            </span>
          </div>
        </div>
        <div className="feature-row">
          <div>{t(locale, 'شحن من المتجر', 'Ships from maker')}</div>
          <div>{t(locale, 'سعر شامل', 'VAT included')}</div>
          <div>{t(locale, 'دفع آمن', 'Secure pay')}</div>
        </div>
        <div className="buy-box">
          <div className="qty-stepper">
            <button
              type="button"
              onClick={() => setQuantity((value) => Math.max(1, value - 1))}
              aria-label={t(locale, 'إنقاص الكمية', 'Decrease quantity')}
            >
              −
            </button>
            <span>{quantity}</span>
            <button
              type="button"
              onClick={() => setQuantity((value) => Math.min(variant?.stock || 1, value + 1))}
              aria-label={t(locale, 'زيادة الكمية', 'Increase quantity')}
            >
              +
            </button>
          </div>
          {error ? <StatusMessage error={error} /> : null}
          {added ? (
            <p className="notice">
              {t(locale, 'أُضيفت القطعة إلى السلة. ', 'The piece was added to your cart. ')}
              <Link href="/cart" className="text-link">
                {t(locale, 'عرض السلة', 'View cart')}
              </Link>
            </p>
          ) : null}
          <div className="buy-actions">
            <button
              className="btn btn-secondary"
              type="button"
              onClick={() => addToCart('/checkout')}
              disabled={busy || soldOut}
            >
              {soldOut ? t(locale, 'غير متوفر', 'Sold out') : t(locale, 'اشترِ الآن', 'Buy now')}
            </button>
            <button
              className="primary-btn"
              type="button"
              onClick={() => addToCart()}
              disabled={busy || soldOut}
            >
              {soldOut
                ? t(locale, 'غير متوفر', 'Sold out')
                : t(locale, 'أضف إلى السلة', 'Add to cart')}
            </button>
          </div>
        </div>
        <div className="sticky-buy">
          <button
            className="primary-btn"
            type="button"
            onClick={() => addToCart()}
            disabled={busy || soldOut}
            style={{ width: '100%' }}
          >
            {soldOut
              ? t(locale, 'غير متوفر', 'Sold out')
              : t(locale, 'أضف إلى السلة', 'Add to cart')}
          </button>
        </div>
        <p style={{ marginTop: 24 }}>
          <Button href={`/storefronts/${product.storefront.slug}`} variant="text">
            {t(locale, 'اقرأ قصة الصانعة', 'Read the maker’s story')}
          </Button>
        </p>
      </div>
    </div>
  );
}
