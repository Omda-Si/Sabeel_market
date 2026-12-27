import { prisma } from '../../lib/db.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { randomToken } from '../../lib/crypto.js';
import { imageUrl } from '../catalog/serialize.js';

export async function resolveCart({ user, guestToken }) {
  if (user) {
    let cart = await prisma.cart.findFirst({
      where: { userId: user.id },
      include: cartInclude,
    });
    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId: user.id },
        include: cartInclude,
      });
    }
    if (guestToken) {
      await mergeGuestCart(cart.id, guestToken);
      cart = await prisma.cart.findUnique({ where: { id: cart.id }, include: cartInclude });
    }
    return cart;
  }

  const token = guestToken || randomToken(16);
  let cart = await prisma.cart.findUnique({
    where: { guestToken: token },
    include: cartInclude,
  });
  if (!cart) {
    cart = await prisma.cart.create({
      data: { guestToken: token },
      include: cartInclude,
    });
  }
  return cart;
}

const cartInclude = {
  items: {
    include: {
      variant: {
        include: {
          product: {
            include: {
              images: true,
              storefront: { include: { seller: true } },
            },
          },
        },
      },
    },
  },
};

async function mergeGuestCart(userCartId, guestToken) {
  const guestCart = await prisma.cart.findUnique({
    where: { guestToken },
    include: { items: true },
  });
  if (!guestCart) return;
  const userCart = await prisma.cart.findUnique({
    where: { id: userCartId },
    include: { items: true },
  });
  for (const item of guestCart.items) {
    const variant = await prisma.productVariant.findUnique({ where: { id: item.variantId } });
    if (!variant) continue;
    const existing = userCart.items.find((row) => row.variantId === item.variantId);
    const nextQuantity = Math.min(variant.stock, (existing?.quantity || 0) + item.quantity);
    if (nextQuantity <= 0) continue;
    await prisma.cartItem.upsert({
      where: { cartId_variantId: { cartId: userCartId, variantId: item.variantId } },
      update: { quantity: nextQuantity },
      create: { cartId: userCartId, variantId: item.variantId, quantity: nextQuantity },
    });
  }
  await prisma.cart.delete({ where: { id: guestCart.id } });
}

export function serializeCart(cart) {
  const items = cart.items.map((item) => {
    const product = item.variant.product;
    return {
      id: item.id,
      quantity: item.quantity,
      variant: {
        id: item.variant.id,
        sku: item.variant.sku,
        options: item.variant.options,
        priceHalalas: item.variant.priceHalalas,
        stock: item.variant.stock,
      },
      product: {
        id: product.id,
        slug: product.slug,
        titleAr: product.titleAr,
        titleEn: product.titleEn,
        imageUrl: imageUrl(product.images[0]?.storageKey),
      },
      seller: {
        id: product.storefront.seller.id,
        storefrontSlug: product.storefront.slug,
        nameAr: product.storefront.nameAr,
        nameEn: product.storefront.nameEn,
      },
      lineTotalHalalas: item.variant.priceHalalas * item.quantity,
    };
  });
  return {
    id: cart.id,
    guestToken: cart.guestToken,
    items,
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    subtotalHalalas: items.reduce((sum, item) => sum + item.lineTotalHalalas, 0),
    currency: 'SAR',
  };
}

export async function addCartItem(cart, { variantId, quantity }) {
  const variant = await prisma.productVariant.findUnique({
    where: { id: variantId },
    include: { product: { include: { storefront: { include: { seller: true } } } } },
  });
  if (!variant || variant.product.status !== 'LIVE') throw notFound('Product variant not found');
  if (variant.product.storefront.seller.verificationStatus !== 'APPROVED') {
    throw badRequest('Seller is not available');
  }
  const existing = cart.items.find((item) => item.variantId === variantId);
  const nextQuantity = (existing?.quantity || 0) + quantity;
  if (nextQuantity > variant.stock) throw badRequest('Not enough stock');

  await prisma.cartItem.upsert({
    where: { cartId_variantId: { cartId: cart.id, variantId } },
    update: { quantity: nextQuantity },
    create: { cartId: cart.id, variantId, quantity },
  });

  return prisma.cart.findUnique({ where: { id: cart.id }, include: cartInclude });
}

export async function updateCartItem(cart, itemId, quantity) {
  const item = cart.items.find((row) => row.id === itemId);
  if (!item) throw notFound('Cart item not found');
  if (quantity <= 0) {
    await prisma.cartItem.delete({ where: { id: itemId } });
  } else {
    if (quantity > item.variant.stock) throw badRequest('Not enough stock');
    await prisma.cartItem.update({ where: { id: itemId }, data: { quantity } });
  }
  return prisma.cart.findUnique({ where: { id: cart.id }, include: cartInclude });
}

export { cartInclude };
