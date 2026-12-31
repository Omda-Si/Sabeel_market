import { env } from '../../config/env.js';
import { prisma } from '../../lib/db.js';
import { badRequest, notFound, paymentsUnavailable } from '../../lib/errors.js';
import { checkoutTotals, splitCartBySeller, vatFromInclusive } from '../../lib/money.js';
import { getPaymentProvider } from '../../providers/payments/index.js';
import { cartInclude } from '../cart/service.js';

export async function checkout({ user, addressId }) {
  if (!env.paymentProvider || (env.isProd && env.paymentProvider !== 'moyasar')) {
    throw paymentsUnavailable();
  }
  const address = await prisma.address.findFirst({
    where: { id: addressId, userId: user.id },
  });
  if (!address) throw notFound('Address not found');

  const cart = await prisma.cart.findFirst({
    where: { userId: user.id },
    include: cartInclude,
  });
  if (!cart || cart.items.length === 0) throw badRequest('Cart is empty');

  const lines = [];
  for (const item of cart.items) {
    const variant = item.variant;
    const product = variant.product;
    const seller = product.storefront.seller;
    if (product.status !== 'LIVE' || seller.verificationStatus !== 'APPROVED') {
      throw badRequest(`Product ${product.slug} is no longer available`);
    }
    if (item.quantity > variant.stock) {
      throw badRequest(`Not enough stock for ${variant.sku}`);
    }
    lines.push({
      sellerId: seller.id,
      commissionBps: seller.commissionBps,
      variantId: variant.id,
      quantity: item.quantity,
      unitPriceHalalas: variant.priceHalalas,
      sku: variant.sku,
      options: variant.options,
      productTitleAr: product.titleAr,
      productTitleEn: product.titleEn,
    });
  }

  const sellerSplits = splitCartBySeller(lines);
  const totals = checkoutTotals({
    sellerSplits,
    shippingPerSellerHalalas: env.defaultShippingHalalas,
    vatBps: env.vatBps,
  });

  const order = await prisma.$transaction(async (tx) => {
    for (const line of lines) {
      const updated = await tx.productVariant.updateMany({
        where: { id: line.variantId, stock: { gte: line.quantity } },
        data: { stock: { decrement: line.quantity } },
      });
      if (updated.count !== 1) throw badRequest(`Not enough stock for ${line.sku}`);
    }

    const created = await tx.order.create({
      data: {
        buyerId: user.id,
        addressId: address.id,
        addressSnapshot: address,
        status: 'PENDING_PAYMENT',
        itemsSubtotalHalalas: totals.itemsSubtotalHalalas,
        shippingHalalas: totals.shippingHalalas,
        vatHalalas: totals.vatHalalas,
        grandTotalHalalas: totals.grandTotalHalalas,
        sellerOrders: {
          create: sellerSplits.map((split) => ({
            sellerId: split.sellerId,
            subtotalHalalas: split.subtotalHalalas,
            commissionBps: split.commissionBps,
            commissionHalalas: split.commissionHalalas,
            sellerNetHalalas: split.sellerNetHalalas,
            shippingHalalas: env.defaultShippingHalalas,
            items: {
              create: split.items.map((item) => ({
                variantId: item.variantId,
                productTitleAr: item.productTitleAr,
                productTitleEn: item.productTitleEn,
                sku: item.sku,
                options: item.options || {},
                unitPriceHalalas: item.unitPriceHalalas,
                quantity: item.quantity,
              })),
            },
          })),
        },
        invoices: {
          create: {
            kind: 'BUYER_RECEIPT',
            status: 'DRAFT',
            payload: {
              vatHalalas: totals.vatHalalas,
              note: 'ZATCA submission is stubbed until a certified provider is configured',
            },
          },
        },
      },
      include: { sellerOrders: { include: { items: true, seller: true } } },
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return created;
  });

  const payment = await prisma.payment.create({
    data: {
      orderId: order.id,
      provider: env.paymentProvider,
      amountHalalas: order.grandTotalHalalas,
      status: 'PENDING',
    },
  });

  const provider = getPaymentProvider();
  const checkoutSession = await provider.createCheckout({
    paymentId: payment.id,
    amountHalalas: payment.amountHalalas,
    orderId: order.id,
    description: `Sabeel Market order ${order.id}`,
  });

  const updatedPayment = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      provider: checkoutSession.provider,
      providerRef: checkoutSession.providerRef,
      checkoutUrl: checkoutSession.checkoutUrl,
    },
  });

  return {
    order: serializeOrder(order),
    payment: {
      id: updatedPayment.id,
      provider: updatedPayment.provider,
      providerRef: updatedPayment.providerRef,
      status: updatedPayment.status,
      amountHalalas: updatedPayment.amountHalalas,
      checkoutUrl: updatedPayment.checkoutUrl,
      publishableKey: checkoutSession.publishableKey,
    },
  };
}

export function serializeOrder(order) {
  return {
    id: order.id,
    status: order.status,
    itemsSubtotalHalalas: order.itemsSubtotalHalalas,
    shippingHalalas: order.shippingHalalas,
    vatHalalas: order.vatHalalas,
    grandTotalHalalas: order.grandTotalHalalas,
    currency: order.currency || 'SAR',
    address: order.addressSnapshot,
    createdAt: order.createdAt,
    sellerOrders: (order.sellerOrders || []).map((sellerOrder) => ({
      id: sellerOrder.id,
      sellerId: sellerOrder.sellerId,
      status: sellerOrder.status,
      subtotalHalalas: sellerOrder.subtotalHalalas,
      commissionBps: sellerOrder.commissionBps,
      commissionHalalas: sellerOrder.commissionHalalas,
      sellerNetHalalas: sellerOrder.sellerNetHalalas,
      shippingHalalas: sellerOrder.shippingHalalas,
      vatHalalas: vatFromInclusive(sellerOrder.subtotalHalalas, env.vatBps),
      items: sellerOrder.items,
      shipment: sellerOrder.shipment || null,
    })),
  };
}
