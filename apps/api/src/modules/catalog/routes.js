import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../lib/db.js';
import { asyncHandler } from '../../lib/asyncHandler.js';
import { badRequest, forbidden, notFound } from '../../lib/errors.js';
import { parsePagination, paginated } from '../../lib/pagination.js';
import { slugify } from '../../lib/slug.js';
import { optionalAuth, requireAuth, requireSellerRole } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import { getSearchProvider } from '../../providers/search/index.js';
import { productInclude, serializeProduct } from './serialize.js';
import { assertOwnedStorageKeys } from '../../lib/storageKeys.js';

export const catalogRouter = Router();

export const PRODUCT_SORT_WHITELIST = ['newest', 'price_asc', 'price_desc'];
export const PRODUCT_PAGE_MAX = 24;

const listQuerySchema = z.object({
  page: z.string().optional(),
  limit: z.string().optional(),
  q: z.string().optional(),
  category: z.string().optional(),
  cause: z.string().optional(),
  storefront: z.string().optional(),
  sellerType: z.enum(['FAMILY', 'NGO']).optional(),
  minPrice: z.string().optional(),
  maxPrice: z.string().optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc']).optional(),
});

const variantInput = z.object({
  sku: z.string().min(1).max(40),
  options: z.record(z.string()).optional(),
  priceHalalas: z.number().int().positive(),
  stock: z.number().int().nonnegative(),
  isDefault: z.boolean().optional(),
});

const productWriteSchema = z.object({
  categoryId: z.string(),
  causeId: z.string().nullable().optional(),
  titleAr: z.string().min(1).max(160),
  titleEn: z.string().min(1).max(160),
  descriptionAr: z.string().min(1),
  descriptionEn: z.string().min(1),
  storyAr: z.string().optional(),
  storyEn: z.string().optional(),
  variants: z.array(variantInput).min(1),
  images: z
    .array(
      z.object({
        storageKey: z.string(),
        altAr: z.string().optional(),
        altEn: z.string().optional(),
        sortOrder: z.number().int().optional(),
      }),
    )
    .optional(),
});

catalogRouter.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { children: { orderBy: { sortOrder: 'asc' } } },
    });
    res.json({
      data: categories
        .filter((category) => !category.parentId)
        .map((category) => ({
          id: category.id,
          slug: category.slug,
          nameAr: category.nameAr,
          nameEn: category.nameEn,
          children: category.children.map((child) => ({
            id: child.id,
            slug: child.slug,
            nameAr: child.nameAr,
            nameEn: child.nameEn,
          })),
        })),
    });
  }),
);

catalogRouter.get(
  '/causes',
  asyncHandler(async (_req, res) => {
    const causes = await prisma.impactCause.findMany({ orderBy: { slug: 'asc' } });
    res.json({ data: causes });
  }),
);

catalogRouter.get(
  '/storefronts',
  asyncHandler(async (req, res) => {
    const storefronts = await prisma.storefront.findMany({
      where: {
        status: 'LIVE',
        seller: {
          verificationStatus: 'APPROVED',
          ...(req.query.sellerType ? { type: req.query.sellerType } : {}),
        },
        products: { some: { status: 'LIVE' } },
      },
      include: {
        seller: true,
        causes: { include: { cause: true } },
        products: { where: { status: 'LIVE' }, take: 1, include: { images: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    res.json({
      data: storefronts.map((storefront) => ({
        id: storefront.id,
        slug: storefront.slug,
        nameAr: storefront.nameAr,
        nameEn: storefront.nameEn,
        storyAr: storefront.storyAr,
        storyEn: storefront.storyEn,
        sellerType: storefront.seller.type,
        causes: storefront.causes.map((row) => row.cause),
      })),
    });
  }),
);

catalogRouter.get(
  '/storefronts/:slug',
  asyncHandler(async (req, res) => {
    const storefront = await prisma.storefront.findUnique({
      where: { slug: req.params.slug },
      include: {
        seller: true,
        causes: { include: { cause: true } },
        products: {
          where: { status: 'LIVE' },
          include: productInclude,
          take: 24,
        },
      },
    });
    if (
      !storefront ||
      storefront.status !== 'LIVE' ||
      storefront.seller.verificationStatus !== 'APPROVED'
    ) {
      throw notFound('Storefront not found');
    }
    res.json({
      storefront: {
        id: storefront.id,
        slug: storefront.slug,
        nameAr: storefront.nameAr,
        nameEn: storefront.nameEn,
        storyAr: storefront.storyAr,
        storyEn: storefront.storyEn,
        sellerType: storefront.seller.type,
        causes: storefront.causes.map((row) => row.cause),
      },
      products: storefront.products.map((product) => serializeProduct(product)),
    });
  }),
);

catalogRouter.get(
  '/products',
  validate({ query: listQuerySchema }),
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query, {
      defaultLimit: 20,
      maxLimit: PRODUCT_PAGE_MAX,
    });
    const search = getSearchProvider();
    const where = {
      status: 'LIVE',
      storefront: {
        status: 'LIVE',
        seller: {
          verificationStatus: 'APPROVED',
          ...(req.query.sellerType ? { type: req.query.sellerType } : {}),
        },
        ...(req.query.storefront ? { slug: req.query.storefront } : {}),
      },
      ...(req.query.category ? { category: { slug: req.query.category } } : {}),
      ...(req.query.cause ? { cause: { slug: req.query.cause } } : {}),
      ...search.productSearchFilter(req.query.q),
    };

    if (req.query.minPrice || req.query.maxPrice) {
      where.variants = {
        some: {
          priceHalalas: {
            ...(req.query.minPrice ? { gte: Number(req.query.minPrice) } : {}),
            ...(req.query.maxPrice ? { lte: Number(req.query.maxPrice) } : {}),
          },
        },
      };
    }

    const sort = PRODUCT_SORT_WHITELIST.includes(req.query.sort) ? req.query.sort : 'newest';
    let products;
    let total;

    if (sort === 'price_asc' || sort === 'price_desc') {
      const direction = sort === 'price_asc' ? 'asc' : 'desc';
      const [matched, grouped] = await Promise.all([
        prisma.product.count({ where }),
        prisma.productVariant.groupBy({
          by: ['productId'],
          where: { product: where },
          _min: { priceHalalas: true },
          orderBy: { _min: { priceHalalas: direction } },
          skip,
          take: limit,
        }),
      ]);
      total = matched;
      const pageIds = grouped.map((row) => row.productId);
      const found = await prisma.product.findMany({
        where: { id: { in: pageIds } },
        include: productInclude,
      });
      const byId = new Map(found.map((product) => [product.id, product]));
      products = pageIds.map((id) => byId.get(id)).filter(Boolean);
      res.json(
        paginated(
          products.map((product) => serializeProduct(product)),
          { page, limit, total },
        ),
      );
      return;
    }

    [total, products] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: productInclude,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    res.json(
      paginated(
        products.map((product) => serializeProduct(product)),
        { page, limit, total },
      ),
    );
  }),
);

catalogRouter.get(
  '/products/:idOrSlug',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id: req.params.idOrSlug }, { slug: req.params.idOrSlug }],
      },
      include: productInclude,
    });
    if (!product) throw notFound('Product not found');

    const isOwner = req.user && product.storefront.seller.ownerUserId === req.user.id;
    const isAdmin = req.user?.roles.includes('ADMIN');
    const isPublic =
      product.status === 'LIVE' &&
      product.storefront.status === 'LIVE' &&
      product.storefront.seller.verificationStatus === 'APPROVED';

    if (!isPublic && !isOwner && !isAdmin) throw notFound('Product not found');
    res.json({
      product: serializeProduct(product, { includePrivate: Boolean(isOwner || isAdmin) }),
    });
  }),
);

async function requireApprovedSeller(userId) {
  const seller = await prisma.seller.findUnique({
    where: { ownerUserId: userId },
    include: { storefront: true },
  });
  if (!seller?.storefront) throw forbidden('Create a seller profile first');
  if (seller.verificationStatus !== 'APPROVED') {
    throw forbidden('Seller is not verified yet');
  }
  return seller;
}

catalogRouter.get(
  '/seller/products',
  requireAuth,
  requireSellerRole,
  asyncHandler(async (req, res) => {
    const seller = await prisma.seller.findUnique({
      where: { ownerUserId: req.user.id },
      include: { storefront: true },
    });
    if (!seller?.storefront) throw notFound('Storefront not found');
    const products = await prisma.product.findMany({
      where: { storefrontId: seller.storefront.id },
      include: productInclude,
      orderBy: { updatedAt: 'desc' },
    });
    res.json({
      data: products.map((product) => serializeProduct(product, { includePrivate: true })),
    });
  }),
);

catalogRouter.post(
  '/seller/products',
  requireAuth,
  requireSellerRole,
  validate({ body: productWriteSchema }),
  asyncHandler(async (req, res) => {
    const seller = await requireApprovedSeller(req.user.id);
    await assertOwnedStorageKeys(
      req.user.id,
      (req.body.images || []).map((image) => image.storageKey),
      { folders: ['products', 'storefronts', 'misc'] },
    );
    const slugBase = slugify(req.body.titleEn) || slugify(req.body.titleAr) || 'product';
    const slug = `${slugBase}-${Date.now().toString(36)}`;
    const product = await prisma.product.create({
      data: {
        storefrontId: seller.storefront.id,
        categoryId: req.body.categoryId,
        causeId: req.body.causeId || null,
        slug,
        titleAr: req.body.titleAr,
        titleEn: req.body.titleEn,
        descriptionAr: req.body.descriptionAr,
        descriptionEn: req.body.descriptionEn,
        storyAr: req.body.storyAr,
        storyEn: req.body.storyEn,
        status: 'DRAFT',
        variants: {
          create: req.body.variants.map((variant, index) => ({
            sku: variant.sku,
            options: variant.options || {},
            priceHalalas: variant.priceHalalas,
            stock: variant.stock,
            isDefault: variant.isDefault ?? index === 0,
          })),
        },
        images: req.body.images
          ? {
              create: req.body.images.map((image, index) => ({
                storageKey: image.storageKey,
                altAr: image.altAr,
                altEn: image.altEn,
                sortOrder: image.sortOrder ?? index,
              })),
            }
          : undefined,
      },
      include: productInclude,
    });
    res.status(201).json({ product: serializeProduct(product, { includePrivate: true }) });
  }),
);

catalogRouter.patch(
  '/seller/products/:id',
  requireAuth,
  requireSellerRole,
  validate({
    params: z.object({ id: z.string() }),
    body: productWriteSchema.partial().extend({
      variants: z.array(variantInput).min(1).optional(),
    }),
  }),
  asyncHandler(async (req, res) => {
    const seller = await requireApprovedSeller(req.user.id);
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, storefrontId: seller.storefront.id },
    });
    if (!product) throw notFound('Product not found');
    if (product.status === 'ARCHIVED') throw badRequest('Archived products cannot be edited');
    if (req.body.images) {
      const existingImages = await prisma.productImage.findMany({
        where: { productId: product.id },
        select: { storageKey: true },
      });
      const existingKeys = new Set(existingImages.map((image) => image.storageKey));
      await assertOwnedStorageKeys(
        req.user.id,
        req.body.images.map((image) => image.storageKey).filter((key) => !existingKeys.has(key)),
        { folders: ['products', 'storefronts', 'misc'] },
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (req.body.variants) {
        const existing = await tx.productVariant.findMany({ where: { productId: product.id } });
        const incomingSkus = new Set(req.body.variants.map((variant) => variant.sku));
        for (const variant of existing) {
          if (!incomingSkus.has(variant.sku)) {
            const [cartCount, orderCount] = await Promise.all([
              tx.cartItem.count({ where: { variantId: variant.id } }),
              tx.orderItem.count({ where: { variantId: variant.id } }),
            ]);
            if (cartCount || orderCount) {
              throw badRequest(`Variant ${variant.sku} is in use and cannot be removed`);
            }
            await tx.productVariant.delete({ where: { id: variant.id } });
          }
        }
        for (const [index, variant] of req.body.variants.entries()) {
          const current = existing.find((row) => row.sku === variant.sku);
          const data = {
            options: variant.options || {},
            priceHalalas: variant.priceHalalas,
            stock: variant.stock,
            isDefault: variant.isDefault ?? index === 0,
          };
          if (current) {
            await tx.productVariant.update({ where: { id: current.id }, data });
          } else {
            await tx.productVariant.create({
              data: { productId: product.id, sku: variant.sku, ...data },
            });
          }
        }
      }
      if (req.body.images) {
        await tx.productImage.deleteMany({ where: { productId: product.id } });
        await tx.productImage.createMany({
          data: req.body.images.map((image, index) => ({
            productId: product.id,
            storageKey: image.storageKey,
            altAr: image.altAr,
            altEn: image.altEn,
            sortOrder: image.sortOrder ?? index,
          })),
        });
      }
      return tx.product.update({
        where: { id: product.id },
        data: {
          categoryId: req.body.categoryId,
          causeId: req.body.causeId,
          titleAr: req.body.titleAr,
          titleEn: req.body.titleEn,
          descriptionAr: req.body.descriptionAr,
          descriptionEn: req.body.descriptionEn,
          storyAr: req.body.storyAr,
          storyEn: req.body.storyEn,
          status: product.status === 'LIVE' ? 'IN_REVIEW' : product.status,
        },
        include: productInclude,
      });
    });

    res.json({ product: serializeProduct(updated, { includePrivate: true }) });
  }),
);

catalogRouter.post(
  '/seller/products/:id/submit',
  requireAuth,
  requireSellerRole,
  asyncHandler(async (req, res) => {
    const seller = await requireApprovedSeller(req.user.id);
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, storefrontId: seller.storefront.id },
    });
    if (!product) throw notFound('Product not found');
    const updated = await prisma.product.update({
      where: { id: product.id },
      data: { status: 'IN_REVIEW' },
      include: productInclude,
    });
    res.json({ product: serializeProduct(updated, { includePrivate: true }) });
  }),
);

catalogRouter.delete(
  '/seller/products/:id',
  requireAuth,
  requireSellerRole,
  asyncHandler(async (req, res) => {
    const seller = await requireApprovedSeller(req.user.id);
    const product = await prisma.product.findFirst({
      where: { id: req.params.id, storefrontId: seller.storefront.id },
    });
    if (!product) throw notFound('Product not found');
    await prisma.product.update({
      where: { id: product.id },
      data: { status: 'ARCHIVED' },
    });
    res.json({ ok: true });
  }),
);
