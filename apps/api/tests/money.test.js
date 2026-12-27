import { describe, expect, it } from 'vitest';
import {
  checkoutTotals,
  commissionHalalas,
  sellerNetHalalas,
  splitCartBySeller,
  vatFromInclusive,
} from '../src/lib/money.js';

describe('money helpers', () => {
  it('computes VAT from inclusive totals', () => {
    expect(vatFromInclusive(11500, 1500)).toBe(1500);
  });

  it('computes commission and seller net', () => {
    expect(commissionHalalas(10000, 0)).toBe(0);
    expect(commissionHalalas(20000, 1200)).toBe(2400);
    expect(sellerNetHalalas(20000, 1200)).toBe(17600);
  });

  it('rounds commission to the nearest halala', () => {
    expect(commissionHalalas(3333, 1200)).toBe(400);
    expect(commissionHalalas(1, 1000)).toBe(0);
  });

  it('splits a multi-seller cart and totals checkout', () => {
    const splits = splitCartBySeller([
      { sellerId: 's1', commissionBps: 0, unitPriceHalalas: 10000, quantity: 1 },
      { sellerId: 's2', commissionBps: 1200, unitPriceHalalas: 20000, quantity: 1 },
    ]);
    expect(splits).toHaveLength(2);
    expect(splits.find((row) => row.sellerId === 's1').commissionHalalas).toBe(0);
    expect(splits.find((row) => row.sellerId === 's2').sellerNetHalalas).toBe(17600);

    const totals = checkoutTotals({
      sellerSplits: splits,
      shippingPerSellerHalalas: 1500,
      vatBps: 1500,
    });
    expect(totals.itemsSubtotalHalalas).toBe(30000);
    expect(totals.shippingHalalas).toBe(3000);
    expect(totals.grandTotalHalalas).toBe(33000);
  });
});
