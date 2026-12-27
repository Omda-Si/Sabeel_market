import { prisma } from '../../lib/db.js';
import { badRequest, notFound } from '../../lib/errors.js';
import { getPaymentProvider } from '../../providers/payments/index.js';
import { getShippingProvider } from '../../providers/shipping/index.js';
import { enqueue } from '../../jobs/queue.js';
import { logger } from '../../lib/logger.js';

export async function markPaymentPaid({ payment, providerPayload }) {
  if (payment.status === 'PAID') {
    return prisma.order.findUnique({
      where: { id: payment.orderId },
      include: { sellerOrders: true },
    });
  }

  const order = await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: 'PAID', rawPayload: providerPayload || undefined },
    });

    const paidOrder = await tx.order.update({
      where: { id: payment.orderId },
      data: { status: 'PAID' },
      include: { sellerOrders: { include: { seller: true, items: true } } },
    });

    for (const sellerOrder of paidOrder.sellerOrders) {
      await tx.sellerOrder.update({
        where: { id: sellerOrder.id },
        data: { status: 'CONFIRMED' },
      });
      await tx.ledgerEntry.createMany({
        data: [
          {
            accountType: 'SELLER',
            sellerId: sellerOrder.sellerId,
            type: 'SALE',
            amountHalalas: sellerOrder.sellerNetHalalas,
            referenceType: 'seller_order',
            referenceId: sellerOrder.id,
          },
          {
            accountType: 'PLATFORM',
            sellerId: sellerOrder.sellerId,
            type: 'COMMISSION',
            amountHalalas: sellerOrder.commissionHalalas,
            referenceType: 'seller_order',
            referenceId: sellerOrder.id,
          },
          {
            accountType: 'SELLER',
            sellerId: sellerOrder.sellerId,
            type: 'SHIPPING',
            amountHalalas: sellerOrder.shippingHalalas,
            referenceType: 'seller_order',
            referenceId: sellerOrder.id,
          },
        ],
      });
    }

    await tx.invoice.updateMany({
      where: { orderId: paidOrder.id },
      data: { status: 'ISSUED' },
    });

    return paidOrder;
  });

  const shipping = getShippingProvider();
  for (const sellerOrder of order.sellerOrders) {
    const shipment = await shipping.createShipment({
      sellerOrderId: sellerOrder.id,
      city: order.addressSnapshot?.city,
    });
    await prisma.shipment.create({
      data: {
        sellerOrderId: sellerOrder.id,
        courier: shipment.courier,
        trackingNumber: shipment.trackingNumber,
        status: shipment.status,
        labelUrl: shipment.labelUrl,
        events: shipment.events,
      },
    });
    await prisma.sellerOrder.update({
      where: { id: sellerOrder.id },
      data: { status: 'SHIPPED' },
    });
  }

  await enqueue('notifications', 'order.paid', { orderId: order.id });
  logger.info({ orderId: order.id }, 'order marked paid');
  return order;
}

export async function handleProviderWebhook({ headers, body, rawBody }) {
  const provider = getPaymentProvider();
  const verified =
    provider.name === 'mock'
      ? headers['x-webhook-secret'] ===
          (process.env.MOYASAR_WEBHOOK_SECRET || 'dev-webhook-secret') ||
        body?.secret_token === (process.env.MOYASAR_WEBHOOK_SECRET || 'dev-webhook-secret')
      : provider.verifyWebhook({ body, headers, rawBody });

  if (!verified) throw badRequest('Invalid webhook signature');

  const parsed = provider.parseWebhook(body);
  if (!parsed.eventId) throw badRequest('Webhook event id missing');

  const existing = await prisma.paymentWebhookEvent.findUnique({
    where: {
      provider_eventId: {
        provider: provider.name,
        eventId: String(parsed.eventId),
      },
    },
  });
  if (existing) {
    return { ok: true, duplicate: true };
  }

  try {
    await prisma.paymentWebhookEvent.create({
      data: {
        provider: provider.name,
        eventId: String(parsed.eventId),
        payload: body,
      },
    });
  } catch (error) {
    if (error.code === 'P2002') {
      return { ok: true, duplicate: true };
    }
    throw error;
  }

  try {
    const payment = await prisma.payment.findFirst({
      where: {
        OR: [{ providerRef: parsed.paymentRef }, { id: body.paymentId }],
      },
    });
    if (!payment) throw notFound('Payment not found');

    if (parsed.amountHalalas && parsed.amountHalalas !== payment.amountHalalas) {
      throw badRequest('Webhook amount does not match payment');
    }

    if (parsed.status === 'PAID' || parsed.status === 'paid') {
      await markPaymentPaid({ payment, providerPayload: body });
    } else if (parsed.status === 'FAILED') {
      await markPaymentFailed({ payment, providerPayload: body });
    }
  } catch (error) {
    await prisma.paymentWebhookEvent.deleteMany({
      where: { provider: provider.name, eventId: String(parsed.eventId) },
    });
    throw error;
  }

  return { ok: true, duplicate: false };
}

export async function markPaymentFailed({ payment, providerPayload }) {
  if (payment.status === 'PAID' || payment.status === 'FAILED') {
    return payment;
  }

  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: 'FAILED', rawPayload: providerPayload || undefined },
    });
    const order = await tx.order.update({
      where: { id: payment.orderId },
      data: { status: 'CANCELLED' },
      include: { sellerOrders: { include: { items: true } } },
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
  });
}

export async function completeMockPayment(paymentId) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) throw notFound('Payment not found');
  if (payment.provider !== 'mock')
    throw badRequest('Mock completion is only for the mock provider');
  return markPaymentPaid({ payment, providerPayload: { source: 'mock-complete' } });
}
