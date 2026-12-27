'use client';

import { useEffect, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';

export default function AdminPayoutsPage() {
  const { locale } = useLocale();
  const [payouts, setPayouts] = useState([]);
  const [error, setError] = useState(null);

  async function load() {
    const data = await api('/api/v1/admin/payouts');
    setPayouts(data.data);
  }

  useEffect(() => {
    load().catch((err) => setError(err));
  }, []);

  async function run() {
    await api('/api/v1/admin/payouts/run', { method: 'POST' });
    await load();
  }

  return (
    <div className="shell section">
      <h1 className="page-title">{t(locale, 'المدفوعات', 'Payouts')}</h1>
      {error ? <StatusMessage error={error} /> : null}
      <button className="primary-btn" type="button" onClick={run}>
        {t(locale, 'تشغيل دورة الدفع', 'Run payout cycle')}
      </button>
      <div className="table-wrap" style={{ marginTop: 16 }}>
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
                <td>{payout.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
