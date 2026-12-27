'use client';

import { useEffect, useState } from 'react';
import { api, t } from '@/lib/api';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';

export default function AdminSellersPage() {
  const { locale } = useLocale();
  const [sellers, setSellers] = useState([]);
  const [error, setError] = useState('');

  async function load() {
    const data = await api('/api/v1/admin/sellers');
    setSellers(data.data);
  }

  useEffect(() => {
    load().catch((err) => setError(err));
  }, []);

  async function verify(id, status) {
    await api(`/api/v1/admin/sellers/${id}/verify`, {
      method: 'POST',
      body: { status, commissionBps: status === 'APPROVED' ? 0 : undefined },
    });
    await load();
  }

  return (
    <div className="shell section">
      <h1 className="page-title">{t(locale, 'توثيق البائعين', 'Seller verification')}</h1>
      {error ? <StatusMessage error={error} /> : null}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>{t(locale, 'المتجر', 'Store')}</th>
              <th>{t(locale, 'الحالة', 'Status')}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {sellers.map((seller) => (
              <tr key={seller.id}>
                <td>{seller.storefront?.nameAr || seller.owner?.phone}</td>
                <td>{seller.verificationStatus}</td>
                <td>
                  {seller.verificationStatus === 'PENDING' ? (
                    <button
                      className="primary-btn"
                      type="button"
                      onClick={() => verify(seller.id, 'APPROVED')}
                    >
                      {t(locale, 'اعتماد', 'Approve')}
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
