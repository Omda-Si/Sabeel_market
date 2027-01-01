'use client';

import { useEffect, useState } from 'react';
import { api, t } from '@/lib/api';
import { labelStatus } from '@/lib/labels';
import { useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { DashNav } from '@/components/DashNav';
import { Button } from '@/components/ui/Button';

export default function AdminSellersPage() {
  const { locale } = useLocale();
  const [sellers, setSellers] = useState([]);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState(null);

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
    setConfirm(null);
    await load();
  }

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'الإدارة', 'Admin')}
        title={t(locale, 'توثيق البائعين', 'Seller verification')}
        lede={t(
          locale,
          'اعتمدي المتجر أو ارفضيه قبل أن يظهر للمشتري.',
          'Approve or reject a store before buyers can see it.',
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
        {sellers.length === 0 ? (
          <StatusMessage empty={t(locale, 'لا توجد طلبات بائعين.', 'No seller applications.')} />
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>{t(locale, 'المتجر', 'Store')}</th>
                  <th>{t(locale, 'النوع', 'Type')}</th>
                  <th>{t(locale, 'الحالة', 'Status')}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {sellers.map((seller) => (
                  <tr key={seller.id}>
                    <td>
                      <strong>{seller.storefront?.nameAr || seller.owner?.phone}</strong>
                      <div className="muted">{seller.storefront?.storyAr}</div>
                    </td>
                    <td>{labelStatus(locale, seller.type)}</td>
                    <td>{labelStatus(locale, seller.verificationStatus)}</td>
                    <td>
                      {seller.verificationStatus === 'PENDING' ? (
                        <div className="queue-actions">
                          <button
                            className="primary-btn"
                            type="button"
                            onClick={() => verify(seller.id, 'APPROVED')}
                          >
                            {t(locale, 'اعتماد', 'Approve')}
                          </button>
                          {confirm === seller.id ? (
                            <>
                              <Button
                                variant="danger"
                                onClick={() => verify(seller.id, 'REJECTED')}
                              >
                                {t(locale, 'تأكيد الرفض', 'Confirm reject')}
                              </Button>
                              <Button variant="text" onClick={() => setConfirm(null)}>
                                {t(locale, 'إلغاء', 'Cancel')}
                              </Button>
                            </>
                          ) : (
                            <Button variant="danger" onClick={() => setConfirm(seller.id)}>
                              {t(locale, 'رفض', 'Reject')}
                            </Button>
                          )}
                        </div>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
