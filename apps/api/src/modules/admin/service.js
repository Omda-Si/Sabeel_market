import { prisma } from '../../lib/db.js';
import { badRequest, conflict, notFound } from '../../lib/errors.js';
import { slugify } from '../../lib/slug.js';
import { env } from '../../config/env.js';
import { productInclude, serializeProduct } from '../catalog/serialize.js';

const sellerInclude = { storefront: true, owner: true, ngoProfile: true, documents: true };

export async function audit(adminUserId, action, targetType, targetId, meta) {
  await prisma.auditLog.create({
    data: { adminUserId, action, targetType, targetId, meta },
  });
}

function clip(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function listingVisibility(status) {
  return status === 'LIVE' ? 'visible' : 'hidden';
}

function serializeListing(product) {
  return {
    product: {
      ...serializeProduct(product, { includePrivate: true }),
      listingStatus: listingVisibility(product.status),
      halalVerified: product.status === 'LIVE',
      sellerId: product.storefront?.seller?.id || product.storefront?.sellerId,
    },
    seller: product.storefront?.seller
      ? {
          id: product.storefront.seller.id,
          type: product.storefront.seller.type,
          verificationStatus: product.storefront.seller.verificationStatus,
          storeName: product.storefront.nameEn,
          storeNameAr: product.storefront.nameAr,
        }
      : null,
  };
}

export async function getAdminOverview() {
  const [
    pendingApplications,
    pendingSellers,
    activeProducts,
    hiddenProducts,
    pendingHalalClaims,
    totalOrders,
    paidOrders,
  ] = await Promise.all([
    prisma.seller.count({ where: { verificationStatus: 'PENDING' } }),
    prisma.seller.count({ where: { verificationStatus: 'PENDING' } }),
    prisma.product.count({
      where: { status: 'LIVE', storefront: { seller: { verificationStatus: 'APPROVED' } } },
    }),
    prisma.product.count({ where: { status: { not: 'LIVE' } } }),
    prisma.product.count({ where: { status: 'IN_REVIEW' } }),
    prisma.order.count(),
    prisma.order.findMany({
      where: { status: { not: 'CANCELLED' } },
      select: {
        itemsSubtotalHalalas: true,
        sellerOrders: { select: { commissionHalalas: true } },
      },
    }),
  ]);

  const grossSalesHalalas = paidOrders.reduce((sum, order) => sum + order.itemsSubtotalHalalas, 0);
  const platformCommissionHalalas = paidOrders.reduce(
    (sum, order) =>
      sum +
      order.sellerOrders.reduce((inner, sellerOrder) => inner + sellerOrder.commissionHalalas, 0),
    0,
  );

  return {
    pendingApplications,
    pendingSellers,
    activeProducts,
    hiddenProducts,
    pendingHalalClaims,
    activeSponsoredPlacements: 0,
    totalOrders,
    grossSalesHalalas,
    platformCommissionHalalas,
  };
}

export async function listAdminUsers() {
  const users = await prisma.user.findMany({
    include: { seller: { include: { storefront: true } } },
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  return users.map((user) => {
    const verification = user.seller?.verificationStatus || null;
    const accountStatus =
      verification === 'PENDING' ? 'pending' : verification === 'REJECTED' ? 'rejected' : 'active';
    return {
      id: user.id,
      phone: user.phone,
      name: user.name,
      roles: user.roles,
      locale: user.locale,
      storeId: user.seller?.id || null,
      storeName: user.seller?.storefront?.nameEn || null,
      storeNameAr: user.seller?.storefront?.nameAr || null,
      verification,
      accountStatus,
    };
  });
}

export async function listApplications(filters = {}) {
  const status = filters.status ? String(filters.status).toUpperCase() : '';
  if (status && !['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'].includes(status)) {
    throw badRequest('Choose pending, approved, rejected, or suspended.');
  }
  const needle = clip(filters.q, 80).toLowerCase();
  const sellers = await prisma.seller.findMany({
    where: status ? { verificationStatus: status } : undefined,
    include: sellerInclude,
    orderBy: { createdAt: 'desc' },
  });
  return sellers
    .map((seller) => ({
      id: seller.id,
      applicantName: seller.storefront?.nameEn || seller.owner?.name || seller.owner?.phone,
      applicantNameAr: seller.storefront?.nameAr || seller.owner?.name || seller.owner?.phone,
      phone: seller.owner?.phone || '',
      kind: seller.type,
      notes: seller.storefront?.storyEn || seller.storefront?.storyAr || '',
      notesAr: seller.storefront?.storyAr || '',
      reviewStatus: seller.verificationStatus,
      createdAt: seller.createdAt,
      seller,
    }))
    .filter((application) => {
      if (!needle) return true;
      return [
        application.applicantName,
        application.applicantNameAr,
        application.phone,
        application.notes,
        application.notesAr,
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
}

export async function updateAdminSeller(adminUserId, sellerId, input) {
  const seller = await prisma.seller.findUnique({
    where: { id: sellerId },
    include: { storefront: true, ngoProfile: true },
  });
  if (!seller) throw notFound('Seller not found');

  const before = {
    verificationStatus: seller.verificationStatus,
    commissionBps: seller.commissionBps,
    nameEn: seller.storefront?.nameEn,
    nameAr: seller.storefront?.nameAr,
  };

  const storefrontData = {};
  if (input.nameEn !== undefined) {
    const nameEn = clip(input.nameEn, 120);
    if (!nameEn) throw badRequest('English store name is required.');
    storefrontData.nameEn = nameEn;
  }
  if (input.nameAr !== undefined) {
    const nameAr = clip(input.nameAr, 120);
    if (!nameAr) throw badRequest('Arabic store name is required.');
    storefrontData.nameAr = nameAr;
  }
  if (input.storyEn !== undefined) storefrontData.storyEn = clip(input.storyEn, 2000);
  if (input.storyAr !== undefined) storefrontData.storyAr = clip(input.storyAr, 2000);

  const sellerData = {};
  if (input.commissionBps !== undefined) {
    const commissionBps = Number(input.commissionBps);
    if (!Number.isInteger(commissionBps) || commissionBps < 0 || commissionBps > 10000) {
      throw badRequest('Commission must be a whole number of basis points from 0 to 10000.');
    }
    sellerData.commissionBps = commissionBps;
  }
  if (input.verificationStatus !== undefined) {
    if (!['PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'].includes(input.verificationStatus)) {
      throw badRequest('Choose a valid verification status.');
    }
    sellerData.verificationStatus = input.verificationStatus;
    if (input.verificationNote !== undefined) {
      sellerData.verificationNote = clip(input.verificationNote, 240);
    }
    if (input.verificationStatus === 'APPROVED') storefrontData.status = 'LIVE';
    if (input.verificationStatus === 'SUSPENDED' || input.verificationStatus === 'REJECTED') {
      storefrontData.status = 'HIDDEN';
    }
  }

  const updated = await prisma.seller.update({
    where: { id: seller.id },
    data: {
      ...sellerData,
      storefront: Object.keys(storefrontData).length ? { update: storefrontData } : undefined,
    },
    include: sellerInclude,
  });

  if (
    sellerData.verificationStatus === 'REJECTED' ||
    sellerData.verificationStatus === 'SUSPENDED'
  ) {
    await prisma.product.updateMany({
      where: { storefrontId: seller.storefront?.id, status: 'LIVE' },
      data: { status: 'ARCHIVED' },
    });
  }

  await audit(adminUserId, 'seller.update', 'seller', seller.id, { before, after: input });
  return updated;
}

export async function listListings(filters = {}) {
  const where = {};
  if (filters.status) where.status = filters.status;
  if (filters.categoryId) where.categoryId = filters.categoryId;
  if (filters.sellerId) where.storefront = { sellerId: filters.sellerId };
  if (filters.visibility === 'visible') where.status = 'LIVE';
  if (filters.visibility === 'hidden') where.status = { not: 'LIVE' };
  if (filters.halal === 'verified') where.status = 'LIVE';
  if (filters.halal === 'pending') where.status = 'IN_REVIEW';

  const products = await prisma.product.findMany({
    where,
    include: productInclude,
    orderBy: { updatedAt: 'desc' },
    take: 200,
  });

  const needle = clip(filters.q, 80).toLowerCase();
  return products.map(serializeListing).filter((row) => {
    if (!needle) return true;
    return [
      row.product.titleEn,
      row.product.titleAr,
      row.product.descriptionEn,
      row.product.descriptionAr,
      row.seller?.storeName,
      row.seller?.storeNameAr,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(needle);
  });
}

function requirePriceHalalas(value) {
  const price = Number(value);
  if (!Number.isInteger(price) || price <= 0 || price > 10_000_000) {
    throw badRequest('Price must be a positive whole number of halalas.');
  }
  return price;
}

function requireStock(value) {
  const stock = Number(value);
  if (!Number.isInteger(stock) || stock < 0 || stock > 99_999) {
    throw badRequest('Stock must be a whole number of 0 or more.');
  }
  return stock;
}

export async function createAdminProduct(adminUserId, input) {
  const sellerId = clip(input.sellerId, 80);
  if (!sellerId) throw badRequest('Choose a store for this listing.');
  const seller = await prisma.seller.findUnique({
    where: { id: sellerId },
    include: { storefront: true },
  });
  if (!seller?.storefront) throw notFound('Seller not found');

  const titleEn = clip(input.titleEn, 160);
  const titleAr = clip(input.titleAr, 160);
  if (!titleEn || !titleAr) throw badRequest('English and Arabic titles are required.');
  const descriptionEn = clip(input.descriptionEn || input.storyEn || titleEn, 4000) || titleEn;
  const descriptionAr = clip(input.descriptionAr || input.storyAr || titleAr, 4000) || titleAr;
  if (!input.categoryId) throw badRequest('Choose a category.');
  const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
  if (!category) throw badRequest('Choose a valid category.');
  if (input.causeId) {
    const cause = await prisma.impactCause.findUnique({ where: { id: input.causeId } });
    if (!cause) throw badRequest('Choose a valid impact cause.');
  }

  const priceHalalas = requirePriceHalalas(input.priceHalalas);
  const stock = requireStock(input.stock ?? 0);
  const sku = clip(input.sku, 40) || `ADM-${Date.now().toString(36).toUpperCase()}`;
  const slugBase = slugify(titleEn) || slugify(titleAr) || 'product';
  const status = seller.verificationStatus === 'APPROVED' ? 'IN_REVIEW' : 'DRAFT';

  const product = await prisma.product.create({
    data: {
      storefrontId: seller.storefront.id,
      categoryId: category.id,
      causeId: input.causeId || null,
      slug: `${slugBase}-${Date.now().toString(36)}`,
      titleAr,
      titleEn,
      descriptionAr,
      descriptionEn,
      storyAr: clip(input.storyAr, 2000) || null,
      storyEn: clip(input.storyEn, 2000) || null,
      status,
      variants: {
        create: { sku, priceHalalas, stock, isDefault: true },
      },
    },
    include: productInclude,
  });
  await audit(adminUserId, 'listing.create', 'product', product.id, {
    titleEn,
    priceHalalas,
    stock,
  });
  return serializeListing(product);
}

export async function updateAdminProduct(adminUserId, productId, input) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: productInclude,
  });
  if (!product) throw notFound('Product not found');

  const before = {
    titleEn: product.titleEn,
    status: product.status,
    priceHalalas: product.variants.find((variant) => variant.isDefault)?.priceHalalas,
  };

  const data = {};
  let reviewChanged = false;
  if (input.titleEn !== undefined) {
    const titleEn = clip(input.titleEn, 160);
    if (!titleEn) throw badRequest('English title is required.');
    if (titleEn !== product.titleEn) reviewChanged = true;
    data.titleEn = titleEn;
  }
  if (input.titleAr !== undefined) {
    const titleAr = clip(input.titleAr, 160);
    if (!titleAr) throw badRequest('Arabic title is required.');
    if (titleAr !== product.titleAr) reviewChanged = true;
    data.titleAr = titleAr;
  }
  if (input.descriptionEn !== undefined) {
    data.descriptionEn = clip(input.descriptionEn, 4000) || product.descriptionEn;
    reviewChanged = true;
  }
  if (input.descriptionAr !== undefined) {
    data.descriptionAr = clip(input.descriptionAr, 4000) || product.descriptionAr;
    reviewChanged = true;
  }
  if (input.storyEn !== undefined) {
    data.storyEn = clip(input.storyEn, 2000);
    reviewChanged = true;
  }
  if (input.storyAr !== undefined) {
    data.storyAr = clip(input.storyAr, 2000);
    reviewChanged = true;
  }
  if (input.categoryId !== undefined) {
    const category = await prisma.category.findUnique({ where: { id: input.categoryId } });
    if (!category) throw badRequest('Choose a valid category.');
    if (category.id !== product.categoryId) reviewChanged = true;
    data.categoryId = category.id;
  }
  if (input.causeId !== undefined) {
    data.causeId = input.causeId || null;
    reviewChanged = true;
  }
  if (input.halalReviewNote !== undefined) data.halalReviewNote = clip(input.halalReviewNote, 400);

  if (input.listingStatus !== undefined) {
    if (!['visible', 'hidden'].includes(input.listingStatus)) {
      throw badRequest('Choose visible or hidden.');
    }
    if (input.listingStatus === 'hidden') data.status = 'ARCHIVED';
    else {
      const approved = product.storefront?.seller?.verificationStatus === 'APPROVED';
      data.status = approved ? 'LIVE' : 'IN_REVIEW';
    }
  } else if (typeof input.halalVerified === 'boolean') {
    data.status = input.halalVerified ? 'LIVE' : 'IN_REVIEW';
  } else if (input.status !== undefined) {
    if (!['DRAFT', 'IN_REVIEW', 'LIVE', 'REJECTED', 'ARCHIVED'].includes(input.status)) {
      throw badRequest('Choose a valid listing status.');
    }
    data.status = input.status;
  } else if (reviewChanged && product.status === 'LIVE') {
    data.status = 'IN_REVIEW';
  }

  const variantUpdate = {};
  if (input.priceHalalas !== undefined)
    variantUpdate.priceHalalas = requirePriceHalalas(input.priceHalalas);
  if (input.stock !== undefined) variantUpdate.stock = requireStock(input.stock);

  const updated = await prisma.$transaction(async (tx) => {
    if (Object.keys(variantUpdate).length) {
      const variant =
        product.variants.find((item) => item.isDefault) || product.variants[0] || null;
      if (!variant) throw badRequest('This listing has no variant to update.');
      await tx.productVariant.update({ where: { id: variant.id }, data: variantUpdate });
    }
    return tx.product.update({
      where: { id: product.id },
      data,
      include: productInclude,
    });
  });

  await audit(adminUserId, 'listing.update', 'product', product.id, {
    before,
    after: { status: updated.status, titleEn: updated.titleEn },
  });
  return serializeListing(updated);
}

export async function deleteAdminProduct(adminUserId, productId) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { variants: true },
  });
  if (!product) throw notFound('Product not found');
  const variantIds = product.variants.map((variant) => variant.id);
  const ordered = variantIds.length
    ? await prisma.orderItem.count({ where: { variantId: { in: variantIds } } })
    : 0;
  if (ordered) {
    throw conflict('This listing is on an order. Hide it instead of deleting.');
  }
  await prisma.$transaction(async (tx) => {
    await tx.cartItem.deleteMany({ where: { variantId: { in: variantIds } } });
    await tx.product.delete({ where: { id: product.id } });
  });
  await audit(adminUserId, 'listing.delete', 'product', product.id, { titleEn: product.titleEn });
  return { ok: true, id: product.id };
}

export async function updateAdminOrderStatus(adminUserId, orderId, status) {
  if (status !== 'CANCELLED') {
    throw badRequest('Admin order updates currently support cancellation of unpaid orders.');
  }
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { sellerOrders: { include: { items: true } }, payments: true },
  });
  if (!order) throw notFound('Order not found');
  if (order.status === 'CANCELLED') return order;
  if (order.status !== 'PENDING_PAYMENT') {
    throw badRequest('Only unpaid orders can be cancelled from the admin dashboard.');
  }

  const updated = await prisma.$transaction(async (tx) => {
    const next = await tx.order.update({
      where: { id: order.id },
      data: { status: 'CANCELLED' },
      include: { sellerOrders: { include: { items: true } }, payments: true, buyer: true },
    });
    for (const sellerOrder of order.sellerOrders) {
      await tx.sellerOrder.update({
        where: { id: sellerOrder.id },
        data: { status: 'CANCELLED' },
      });
      for (const item of sellerOrder.items) {
        if (!item.variantId) continue;
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }
    await tx.payment.updateMany({
      where: { orderId: order.id, status: 'PENDING' },
      data: { status: 'FAILED' },
    });
    return next;
  });

  await audit(adminUserId, 'order.cancel', 'order', order.id, {
    before: order.status,
    after: 'CANCELLED',
  });
  return updated;
}

export async function getAdminSystem() {
  return {
    defaultCommissionBps: env.defaultCommissionBps,
    vatBps: env.vatBps,
    jwtAccessTtl: env.jwtAccessTtl,
    paymentProvider: env.paymentProvider || 'unset',
    healthPath: '/api/v1/health',
    sponsoredSupported: false,
    seedResetSupported: false,
  };
}

export async function listAdminAudit() {
  return prisma.auditLog.findMany({
    orderBy: { createdAt: 'desc' },
    take: 80,
  });
}

export async function listCatalogMeta() {
  const [categories, causes] = await Promise.all([
    prisma.category.findMany({ orderBy: { sortOrder: 'asc' } }),
    prisma.impactCause.findMany({ orderBy: { slug: 'asc' } }),
  ]);
  return { categories, causes };
}
