'use client';

import Link from 'next/link';
import { api, formatSar, t } from '@/lib/api';
import { useCart, useLocale } from '@/components/Providers';

export default function CartPage() {
  const { locale } = useLocale();
  const { cart, refreshCart } = useCart();

  async function update(itemId, quantity) {
    await api(`/api/v1/cart/items/${itemId}`, { method: 'PATCH', body: { quantity } });
    await refreshCart();
  }

  if (!cart) return <div className="shell section skeleton" style={{ height: 240 }} />;

  return (
    <div className="shell section">
      <h1 className="page-title">{t(locale, 'السلة', 'Cart')}</h1>
      {cart.items.length === 0 ? (
        <div className="empty">
          {t(locale, 'سلتك فارغة.', 'Your cart is empty.')}{' '}
          <Link href="/products">{t(locale, 'تسوق الآن', 'Shop now')}</Link>
        </div>
      ) : (
        <div className="panel">
          {cart.items.map((item) => (
            <div className="cart-row" key={item.id}>
              {item.product.imageUrl ? (
                <img className="thumb" src={item.product.imageUrl} alt="" />
              ) : (
                <div className="thumb" />
              )}
              <div>
                <strong>{t(locale, item.product.titleAr, item.product.titleEn)}</strong>
                <div className="muted">{t(locale, item.seller.nameAr, item.seller.nameEn)}</div>
                <div className="price">{formatSar(item.lineTotalHalalas, locale)}</div>
              </div>
              <div>
                <input
                  type="number"
                  min="0"
                  value={item.quantity}
                  onChange={(event) => update(item.id, Number(event.target.value))}
                  style={{ width: 72 }}
                />
              </div>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 18 }}>
            <strong>{formatSar(cart.subtotalHalalas, locale)}</strong>
            <Link className="primary-btn" href="/checkout">
              {t(locale, 'إتمام الشراء', 'Checkout')}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
