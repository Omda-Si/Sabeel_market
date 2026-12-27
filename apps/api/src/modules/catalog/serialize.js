import { env } from '../../config/env.js';

export function imageUrl(storageKey) {
  if (!storageKey) return null;
  if (storageKey.startsWith('http') || storageKey.startsWith('/')) return storageKey;
  return `${env.storagePublicBaseUrl}/${storageKey}`;
}

export function serializeProduct(product, { includePrivate = false } = {}) {
  const variants = product.variants || [];
  const prices = variants.map((variant) => variant.priceHalalas);
  return {
    id: product.id,
    slug: product.slug,
    status: includePrivate ? product.status : undefined,
    titleAr: product.titleAr,
    titleEn: product.titleEn,
    descriptionAr: product.descriptionAr,
    descriptionEn: product.descriptionEn,
    storyAr: product.storyAr,
    storyEn: product.storyEn,
    halalReviewNote: includePrivate ? product.halalReviewNote : undefined,
    category: product.category
      ? {
          id: product.category.id,
          slug: product.category.slug,
          nameAr: product.category.nameAr,
          nameEn: product.category.nameEn,
        }
      : undefined,
    cause: product.cause
      ? {
          id: product.cause.id,
          slug: product.cause.slug,
          labelAr: product.cause.labelAr,
          labelEn: product.cause.labelEn,
        }
      : null,
    storefront: product.storefront
      ? {
          id: product.storefront.id,
          slug: product.storefront.slug,
          nameAr: product.storefront.nameAr,
          nameEn: product.storefront.nameEn,
          storyAr: product.storefront.storyAr,
          storyEn: product.storefront.storyEn,
          sellerType: product.storefront.seller?.type,
        }
      : undefined,
    images: (product.images || [])
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((image) => ({
        id: image.id,
        url: imageUrl(image.storageKey),
        altAr: image.altAr,
        altEn: image.altEn,
        sortOrder: image.sortOrder,
      })),
    variants: variants.map((variant) => ({
      id: variant.id,
      sku: variant.sku,
      options: variant.options,
      priceHalalas: variant.priceHalalas,
      stock: variant.stock,
      isDefault: variant.isDefault,
    })),
    minPriceHalalas: prices.length ? Math.min(...prices) : null,
    currency: 'SAR',
  };
}

export const productInclude = {
  category: true,
  cause: true,
  images: true,
  variants: true,
  storefront: { include: { seller: true } },
};
