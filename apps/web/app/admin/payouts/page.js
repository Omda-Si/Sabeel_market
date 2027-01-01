'use client';

import { useEffect, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { labelStatus } from '@/lib/labels';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { DashNav } from '@/components/DashNav';
import { Button } from '@/components/ui/Button';

export default function AdminPayoutsPage() {
  const { locale } = useLocale();
  const [payouts, setPayouts] = useState([]);
  const [error, setError] = useState(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  async function load() {
    const data = await api('/api/v1/admin/payouts');
    setPayouts(data.data);
  }

  useEffect(() => {
    load().catch((err) => setError(err));
  }, []);

  async function run() {
    setBusy(true);
    try {
      await api('/api/v1/admin/payouts/run', { method: 'POST' });
      setConfirm(false);
      await load();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'الإدارة', 'Admin')}
        title={t(locale, 'المدفوعات', 'Payouts')}
        lede={t(
          locale,
          'تشغيل دورة الدفع ينشئ سجلات للمستحقات المتاحة.',
          'Running a payout cycle creates records for available balances.',
        )}
      />
      <div className="section" style={{ paddingTop: 0 }}>
        <DashNav
          links={[
            { href: '/admin', label: t(locale, 'نظرة عامة', 'Overview') },
            { href: '/admin/sellers', label: t(locale, 'توثيق البائعين', 'Seller verification') },
            { href: '/admin/products', label: t(locale, 'مراجعة المنتجات', 'Product moderation') },
            { href: '/admin/orders', label: t(locale, 'الطلبات', 'Orders') },
            { href: '/admin/payouts', label: t(locale, 'المدفوعات', 'Payouts') },
          ]}
        />
        {error ? <StatusMessage error={error} /> : null}
        {confirm ? (
          <div className="queue-actions">
            <p>{t(locale, 'تأكيد تشغيل دورة الدفع الآن؟', 'Run the payout cycle now?')}</p>
            <button className="primary-btn" type="button" onClick={run} disabled={busy}>
              {t(locale, 'تأكيد التشغيل', 'Confirm run')}
            </button>
            <Button variant="text" onClick={() => setConfirm(false)}>
              {t(locale, 'إلغاء', 'Cancel')}
            </Button>
          </div>
        ) : (
          <button className="primary-btn" type="button" onClick={() => setConfirm(true)}>
            {t(locale, 'تشغيل دورة الدفع', 'Run payout cycle')}
          </button>
        )}
        <div className="table-wrap" style={{ marginTop: 24 }}>
          {payouts.length === 0 ? (
            <StatusMessage empty={t(locale, 'لا توجد مدفوعات بعد.', 'No payouts yet.')} />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>{t(locale, 'البائع', 'Seller')}</th>
                  <th>{t(locale, 'المبلغ', 'Amount')}</th>
                  <th>{t(locale, 'الحالة', 'Status')}</th>
                </tr>
              </thead>
              <tbody>
                {payouts.map((payout) => (
                  <tr key={payout.id}>
                    <td>{payout.seller?.storefront?.nameAr || payout.sellerId}</td>
                    <td>{formatSar(payout.amountHalalas, locale)}</td>
                    <td>{labelStatus(locale, payout.status)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
