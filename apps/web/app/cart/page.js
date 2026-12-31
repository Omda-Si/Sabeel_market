'use client';

import Link from 'next/link';
import { api, formatSar, t } from '@/lib/api';
import { useCart, useLocale } from '@/components/Providers';
import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';

function groupBySeller(items) {
  const groups = [];
  const index = new Map();
  for (const item of items) {
    const key = item.seller?.id || item.seller?.storefrontSlug;
    if (!index.has(key)) {
      const group = { seller: item.seller, items: [] };
      index.set(key, group);
      groups.push(group);
    }
    index.get(key).items.push(item);
  }
  return groups;
}

export default function CartPage() {
  const { locale } = useLocale();
  const { cart, refreshCart } = useCart();

  async function update(itemId, quantity) {
    await api(`/api/v1/cart/items/${itemId}`, { method: 'PATCH', body: { quantity } });
    await refreshCart();
  }

  if (!cart) return <div className="shell section skeleton" style={{ height: 240 }} />;

  const groups = groupBySeller(cart.items);

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'مشترياتك', 'Your bag')}
        title={t(locale, 'السلة', 'Cart')}
        lede={t(
          locale,
          'القطع مجمّعة حسب الصانعة، لأن كل متجر يجهّز شحنته.',
          'Pieces are grouped by maker, because each store prepares its own shipment.',
        )}
      />
      <div className="section" style={{ paddingTop: 0 }}>
        {cart.items.length === 0 ? (
          <div className="empty">
            <p>{t(locale, 'سلتك فارغة.', 'Your cart is empty.')}</p>
            <Button href="/products">{t(locale, 'ابدأ التسوق', 'Start shopping')}</Button>
          </div>
        ) : (
          <div className="cart-layout">
            <div>
              {groups.map((group) => (
                <section className="seller-group" key={group.seller?.id || group.seller?.nameAr}>
                  <h2>
                    <Link href={`/storefronts/${group.seller.storefrontSlug}`}>
                      {t(locale, group.seller.nameAr, group.seller.nameEn)}
                    </Link>
                  </h2>
                  {group.items.map((item) => (
                    <div className="cart-row" key={item.id}>
                      {item.product.imageUrl ? (
                        <img className="thumb" src={item.product.imageUrl} alt="" />
                      ) : (
                        <div className="thumb" />
                      )}
                      <div>
                        <Link href={`/products/${item.product.slug}`}>
                          <strong>{t(locale, item.product.titleAr, item.product.titleEn)}</strong>
                        </Link>
                        <div className="price">{formatSar(item.lineTotalHalalas, locale)}</div>
                      </div>
                      <div className="qty-stepper">
                        <button
                          type="button"
                          aria-label={t(locale, 'إنقاص الكمية', 'Decrease quantity')}
                          onClick={() => update(item.id, item.quantity - 1)}
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          type="button"
                          aria-label={t(locale, 'زيادة الكمية', 'Increase quantity')}
                          onClick={() => update(item.id, item.quantity + 1)}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </section>
              ))}
            </div>
            <aside className="summary-card">
              <div className="kicker">{t(locale, 'الملخص', 'Summary')}</div>
              <h2>{t(locale, 'إجمالي السلة', 'Cart total')}</h2>
              <p className="muted">
                {t(
                  locale,
                  'قد يصل الطلب على أكثر من شحنة إذا كانت القطع من بائعين مختلفين. رسوم الشحن تُحسب عند الدفع.',
                  'Your order may arrive in more than one shipment if items come from different sellers. Shipping is calculated at checkout.',
                )}
              </p>
              <div className="price" style={{ fontSize: '1.5rem', margin: '12px 0 18px' }}>
                {formatSar(cart.subtotalHalalas, locale)}
              </div>
              <Button href="/checkout">{t(locale, 'إتمام الشراء', 'Checkout')}</Button>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
