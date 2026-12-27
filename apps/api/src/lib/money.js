/**
 * Money is stored as integer halalas. 1 SAR = 100 halalas.
 * Catalog prices are VAT-inclusive, matching Saudi consumer display rules.
 */

export function assertHalalas(amount, label = 'amount') {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new Error(`${label} must be a non-negative integer (halalas)`);
  }
}

export function vatFromInclusive(totalHalalas, vatBps = 1500) {
  assertHalalas(totalHalalas, 'totalHalalas');
  return Math.round((totalHalalas * vatBps) / (10000 + vatBps));
}

export function commissionHalalas(subtotalHalalas, commissionBps) {
  assertHalalas(subtotalHalalas, 'subtotalHalalas');
  if (!Number.isInteger(commissionBps) || commissionBps < 0 || commissionBps > 10000) {
    throw new Error('commissionBps must be an integer between 0 and 10000');
  }
  return Math.round((subtotalHalalas * commissionBps) / 10000);
}

export function sellerNetHalalas(subtotalHalalas, commissionBps) {
  return subtotalHalalas - commissionHalalas(subtotalHalalas, commissionBps);
}

export function splitCartBySeller(lines) {
  const groups = new Map();
  for (const line of lines) {
    const key = line.sellerId;
    if (!groups.has(key)) {
      groups.set(key, {
        sellerId: line.sellerId,
        commissionBps: line.commissionBps,
        items: [],
        subtotalHalalas: 0,
      });
    }
    const group = groups.get(key);
    const lineTotal = line.unitPriceHalalas * line.quantity;
    group.items.push(line);
    group.subtotalHalalas += lineTotal;
  }

  return [...groups.values()].map((group) => {
    const commission = commissionHalalas(group.subtotalHalalas, group.commissionBps);
    return {
      ...group,
      commissionHalalas: commission,
      sellerNetHalalas: group.subtotalHalalas - commission,
    };
  });
}

export function checkoutTotals({ sellerSplits, shippingPerSellerHalalas, vatBps = 1500 }) {
  const itemsSubtotalHalalas = sellerSplits.reduce((sum, split) => sum + split.subtotalHalalas, 0);
  const shippingHalalas = sellerSplits.length * shippingPerSellerHalalas;
  const vatHalalas = vatFromInclusive(itemsSubtotalHalalas, vatBps);
  return {
    itemsSubtotalHalalas,
    shippingHalalas,
    vatHalalas,
    grandTotalHalalas: itemsSubtotalHalalas + shippingHalalas,
  };
}
