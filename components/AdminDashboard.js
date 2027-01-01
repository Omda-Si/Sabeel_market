'use client';

import { useEffect, useMemo, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { labelStatus } from '@/lib/labels';
import { StatusMessage } from '@/components/StatusMessage';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';

const TABS = [
  ['overview', 'نظرة عامة', 'Overview'],
  ['applications', 'الطلبات', 'Applications'],
  ['stores', 'المتاجر', 'Stores'],
  ['catalog', 'الكتالوج', 'Catalog'],
  ['orders', 'الطلبات والحسابات', 'Orders and users'],
  ['payouts', 'المدفوعات', 'Payouts'],
  ['system', 'النظام', 'System'],
];

function PillRow({ label, value, onChange, items }) {
  return (
    <div className="admin-pills" role="tablist" aria-label={label}>
      {items.map((item) => (
        <button
          key={item.id}
          type="button"
          role="tab"
          aria-selected={value === item.id}
          className={value === item.id ? 'admin-pill is-active' : 'admin-pill'}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

export function AdminDashboard({ locale }) {
  const [tab, setTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState('');

  const [overview, setOverview] = useState(null);
  const [applications, setApplications] = useState([]);
  const [stores, setStores] = useState([]);
  const [listings, setListings] = useState([]);
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [payouts, setPayouts] = useState([]);
  const [system, setSystem] = useState(null);
  const [health, setHealth] = useState(null);
  const [audit, setAudit] = useState([]);
  const [categories, setCategories] = useState([]);
  const [causes, setCauses] = useState([]);

  const [appQuery, setAppQuery] = useState('');
  const [appStatus, setAppStatus] = useState('all');
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const [editingStore, setEditingStore] = useState(null);
  const [storeNameEn, setStoreNameEn] = useState('');
  const [storeNameAr, setStoreNameAr] = useState('');
  const [storyEn, setStoryEn] = useState('');
  const [storyAr, setStoryAr] = useState('');
  const [commissionBps, setCommissionBps] = useState('1000');

  const [catalogQuery, setCatalogQuery] = useState('');
  const [catalogStore, setCatalogStore] = useState('');
  const [catalogVisibility, setCatalogVisibility] = useState('all');
  const [catalogHalal, setCatalogHalal] = useState('all');
  const [editingProduct, setEditingProduct] = useState(null);
  const [creatingProduct, setCreatingProduct] = useState(false);
  const [titleEn, setTitleEn] = useState('');
  const [titleAr, setTitleAr] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [priceHalalas, setPriceHalalas] = useState('10000');
  const [stock, setStock] = useState('1');
  const [categoryId, setCategoryId] = useState('');
  const [causeId, setCauseId] = useState('');
  const [productSellerId, setProductSellerId] = useState('');
  const [hideTarget, setHideTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [orderStatus, setOrderStatus] = useState('all');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [payoutConfirm, setPayoutConfirm] = useState(false);

  async function load() {
    const [
      overviewData,
      applicationData,
      storeData,
      listingData,
      orderData,
      userData,
      payoutData,
      systemData,
      healthData,
      auditData,
      meta,
    ] = await Promise.all([
      api('/api/v1/admin/overview'),
      api('/api/v1/admin/applications'),
      api('/api/v1/admin/sellers'),
      api('/api/v1/admin/listings'),
      api('/api/v1/admin/orders'),
      api('/api/v1/admin/users'),
      api('/api/v1/admin/payouts'),
      api('/api/v1/admin/system'),
      api('/api/v1/health'),
      api('/api/v1/admin/audit'),
      api('/api/v1/admin/catalog-meta'),
    ]);
    setOverview(overviewData);
    setApplications(applicationData.data || []);
    setStores(storeData.data || []);
    setListings(listingData.data || []);
    setOrders(orderData.data || []);
    setUsers(userData.data || []);
    setPayouts(payoutData.data || []);
    setSystem(systemData);
    setHealth(healthData);
    setAudit(auditData.data || []);
    setCategories(meta.categories || []);
    setCauses(meta.causes || []);
    if (!productSellerId && storeData.data?.[0]) setProductSellerId(storeData.data[0].id);
    if (!categoryId && meta.categories?.[0]) setCategoryId(meta.categories[0].id);
    setError(null);
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err))
      .finally(() => setLoading(false));
  }, []);

  async function run(action, success) {
    try {
      await action();
      setNotice(success);
      await load();
      return true;
    } catch (err) {
      setError(err);
      return false;
    }
  }

  const filteredApplications = useMemo(() => {
    const needle = appQuery.trim().toLowerCase();
    return applications.filter((application) => {
      if (appStatus !== 'all' && application.reviewStatus !== appStatus) return false;
      if (!needle) return true;
      return [
        application.applicantName,
        application.applicantNameAr,
        application.phone,
        application.notes,
      ]
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [applications, appQuery, appStatus]);

  const filteredListings = useMemo(() => {
    const needle = catalogQuery.trim().toLowerCase();
    return listings.filter((row) => {
      if (catalogStore && row.product.sellerId !== catalogStore) return false;
      if (catalogVisibility !== 'all' && row.product.listingStatus !== catalogVisibility)
        return false;
      if (catalogHalal === 'verified' && !row.product.halalVerified) return false;
      if (catalogHalal === 'pending' && row.product.halalVerified) return false;
      if (!needle) return true;
      return [
        row.product.titleEn,
        row.product.titleAr,
        row.seller?.storeName,
        row.seller?.storeNameAr,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(needle);
    });
  }, [listings, catalogQuery, catalogStore, catalogVisibility, catalogHalal]);

  const filteredOrders = useMemo(() => {
    return orders.filter((order) => (orderStatus === 'all' ? true : order.status === orderStatus));
  }, [orders, orderStatus]);

  function openStore(store) {
    setEditingStore(store);
    setStoreNameEn(store.storefront?.nameEn || '');
    setStoreNameAr(store.storefront?.nameAr || '');
    setStoryEn(store.storefront?.storyEn || '');
    setStoryAr(store.storefront?.storyAr || '');
    setCommissionBps(String(store.commissionBps ?? 1000));
  }

  function openProduct(row) {
    const product = row?.product;
    setCreatingProduct(!product);
    setEditingProduct(product || null);
    setTitleEn(product?.titleEn || '');
    setTitleAr(product?.titleAr || '');
    setDescriptionEn(product?.descriptionEn || '');
    setDescriptionAr(product?.descriptionAr || '');
    const variant = product?.variants?.find((item) => item.isDefault) || product?.variants?.[0];
    setPriceHalalas(String(variant?.priceHalalas || 10000));
    setStock(String(variant?.stock ?? 1));
    setCategoryId(product?.category?.id || categories[0]?.id || '');
    setCauseId(product?.cause?.id || '');
    setProductSellerId(product?.sellerId || stores[0]?.id || '');
  }

  if (loading) {
    return (
      <div className="admin-dashboard">
        <div className="skeleton" style={{ height: 48, marginBottom: 16 }} />
        <div className="admin-kpis">
          <div className="skeleton" style={{ height: 96 }} />
          <div className="skeleton" style={{ height: 96 }} />
          <div className="skeleton" style={{ height: 96 }} />
          <div className="skeleton" style={{ height: 96 }} />
        </div>
      </div>
    );
  }

  if (error && !overview) {
    return <StatusMessage error={error} />;
  }

  return (
    <div className="admin-dashboard">
      {error ? <StatusMessage error={error} /> : null}
      {notice ? <p className="notice">{notice}</p> : null}
      <PillRow
        label={t(locale, 'لوحة الإدارة', 'Admin')}
        value={tab}
        onChange={setTab}
        items={TABS.map(([id, ar, en]) => ({ id, label: t(locale, ar, en) }))}
      />

      {tab === 'overview' && overview ? (
        <div className="admin-kpis">
          {[
            [t(locale, 'طلبات معلّقة', 'Pending applications'), overview.pendingApplications],
            [t(locale, 'منتجات معروضة', 'Active products'), overview.activeProducts],
            [t(locale, 'منتجات مخفية', 'Hidden products'), overview.hiddenProducts],
            [
              t(locale, 'بانتظار مراجعة الحلال', 'Pending halal review'),
              overview.pendingHalalClaims,
            ],
            [t(locale, 'الطلبات', 'Orders'), overview.totalOrders],
          ].map(([label, value]) => (
            <article className="admin-kpi" key={label}>
              <p className="muted">{label}</p>
              <strong>{value}</strong>
            </article>
          ))}
          <article className="admin-kpi">
            <p className="muted">{t(locale, 'المبيعات', 'Gross sales')}</p>
            <strong>{formatSar(overview.grossSalesHalalas, locale)}</strong>
          </article>
          <article className="admin-kpi">
            <p className="muted">{t(locale, 'عمولة المنصة', 'Platform commission')}</p>
            <strong>{formatSar(overview.platformCommissionHalalas, locale)}</strong>
          </article>
        </div>
      ) : null}

      {tab === 'applications' ? (
        <div className="admin-stack">
          <Field label={t(locale, 'بحث', 'Search')}>
            <input value={appQuery} onChange={(event) => setAppQuery(event.target.value)} />
          </Field>
          <PillRow
            label={t(locale, 'الحالة', 'Status')}
            value={appStatus}
            onChange={setAppStatus}
            items={[
              { id: 'all', label: t(locale, 'الكل', 'All') },
              { id: 'PENDING', label: labelStatus(locale, 'PENDING') },
              { id: 'APPROVED', label: labelStatus(locale, 'APPROVED') },
              { id: 'REJECTED', label: labelStatus(locale, 'REJECTED') },
            ]}
          />
          {filteredApplications.length === 0 ? (
            <StatusMessage empty={t(locale, 'لا توجد طلبات.', 'No applications.')} />
          ) : null}
          {filteredApplications.map((application) => (
            <article className="queue-item" key={application.id}>
              <strong>{t(locale, application.applicantNameAr, application.applicantName)}</strong>
              <p className="muted">
                {labelStatus(locale, application.kind)} · {application.phone}
              </p>
              <p>{t(locale, application.notesAr, application.notes)}</p>
              <p className="muted">{labelStatus(locale, application.reviewStatus)}</p>
              {application.reviewStatus === 'PENDING' ? (
                <div className="queue-actions">
                  <Button
                    onClick={() =>
                      run(
                        () =>
                          api(`/api/v1/admin/applications/${application.id}/approve`, {
                            method: 'POST',
                          }),
                        t(locale, 'تم اعتماد الطلب.', 'Application approved.'),
                      )
                    }
                  >
                    {t(locale, 'اعتماد', 'Approve')}
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => setRejectTarget({ kind: 'application', id: application.id })}
                  >
                    {t(locale, 'رفض', 'Reject')}
                  </Button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}

      {tab === 'stores' ? (
        <div className="admin-stack">
          {stores.map((store) => (
            <article className="queue-item" key={store.id}>
              <strong>{t(locale, store.storefront?.nameAr, store.storefront?.nameEn)}</strong>
              <p className="muted">
                {labelStatus(locale, store.type)} · {labelStatus(locale, store.verificationStatus)}{' '}
                · {t(locale, 'العمولة', 'Commission')} {(store.commissionBps || 0) / 100}%
              </p>
              <p>{t(locale, store.storefront?.storyAr, store.storefront?.storyEn)}</p>
              <div className="queue-actions">
                <Button variant="secondary" onClick={() => openStore(store)}>
                  {t(locale, 'تعديل', 'Edit')}
                </Button>
                {store.verificationStatus !== 'APPROVED' ? (
                  <Button
                    onClick={() =>
                      run(
                        () =>
                          api(`/api/v1/admin/sellers/${store.id}/verify`, {
                            method: 'POST',
                            body: { status: 'APPROVED' },
                          }),
                        t(locale, 'تم الاعتماد.', 'Approved.'),
                      )
                    }
                  >
                    {t(locale, 'اعتماد', 'Approve')}
                  </Button>
                ) : null}
                {store.verificationStatus !== 'REJECTED' ? (
                  <Button
                    variant="danger"
                    onClick={() => setRejectTarget({ kind: 'store', id: store.id })}
                  >
                    {t(locale, 'رفض', 'Reject')}
                  </Button>
                ) : null}
              </div>
            </article>
          ))}
          {editingStore ? (
            <article className="queue-item">
              <strong>{t(locale, 'حفظ المتجر', 'Save store')}</strong>
              <div className="admin-form-grid">
                <Field label={t(locale, 'الاسم بالإنجليزية', 'English name')}>
                  <input
                    value={storeNameEn}
                    onChange={(event) => setStoreNameEn(event.target.value)}
                  />
                </Field>
                <Field label={t(locale, 'الاسم بالعربية', 'Arabic name')}>
                  <input
                    value={storeNameAr}
                    onChange={(event) => setStoreNameAr(event.target.value)}
                  />
                </Field>
                <Field label={t(locale, 'القصة بالإنجليزية', 'English story')}>
                  <textarea value={storyEn} onChange={(event) => setStoryEn(event.target.value)} />
                </Field>
                <Field label={t(locale, 'القصة بالعربية', 'Arabic story')}>
                  <textarea value={storyAr} onChange={(event) => setStoryAr(event.target.value)} />
                </Field>
                <Field label={t(locale, 'العمولة بنقاط الأساس', 'Commission (bps)')}>
                  <input
                    value={commissionBps}
                    onChange={(event) => setCommissionBps(event.target.value)}
                  />
                </Field>
              </div>
              <div className="queue-actions">
                <Button
                  onClick={() =>
                    run(
                      () =>
                        api(`/api/v1/admin/sellers/${editingStore.id}`, {
                          method: 'PATCH',
                          body: {
                            nameEn: storeNameEn,
                            nameAr: storeNameAr,
                            storyEn,
                            storyAr,
                            commissionBps: Number(commissionBps),
                          },
                        }),
                      t(locale, 'تم حفظ المتجر.', 'Store saved.'),
                    ).then((ok) => {
                      if (ok) setEditingStore(null);
                    })
                  }
                >
                  {t(locale, 'حفظ', 'Save')}
                </Button>
                <Button variant="text" onClick={() => setEditingStore(null)}>
                  {t(locale, 'إلغاء', 'Cancel')}
                </Button>
              </div>
            </article>
          ) : null}
        </div>
      ) : null}

      {tab === 'catalog' ? (
        <div className="admin-stack">
          <div className="admin-form-grid">
            <Field label={t(locale, 'بحث', 'Search')}>
              <input
                value={catalogQuery}
                onChange={(event) => setCatalogQuery(event.target.value)}
              />
            </Field>
            <Field label={t(locale, 'المتجر', 'Store')}>
              <select
                value={catalogStore}
                onChange={(event) => setCatalogStore(event.target.value)}
              >
                <option value="">{t(locale, 'كل المتاجر', 'All stores')}</option>
                {stores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {t(locale, store.storefront?.nameAr, store.storefront?.nameEn)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <PillRow
            label={t(locale, 'الظهور', 'Visibility')}
            value={catalogVisibility}
            onChange={setCatalogVisibility}
            items={[
              { id: 'all', label: t(locale, 'الكل', 'All') },
              { id: 'visible', label: t(locale, 'معروض', 'Visible') },
              { id: 'hidden', label: t(locale, 'مخفي', 'Hidden') },
            ]}
          />
          <PillRow
            label={t(locale, 'الحلال', 'Halal')}
            value={catalogHalal}
            onChange={setCatalogHalal}
            items={[
              { id: 'all', label: t(locale, 'الكل', 'All') },
              { id: 'verified', label: t(locale, 'معتمد', 'Verified') },
              { id: 'pending', label: t(locale, 'بانتظار المراجعة', 'Pending') },
            ]}
          />
          <Button onClick={() => openProduct(null)}>
            {t(locale, 'إضافة قطعة', 'Add listing')}
          </Button>
          {filteredListings.map((row) => (
            <article className="queue-item" key={row.product.id}>
              <strong>{t(locale, row.product.titleAr, row.product.titleEn)}</strong>
              <p className="muted">
                {row.seller
                  ? t(locale, row.seller.storeNameAr, row.seller.storeName)
                  : row.product.sellerId}{' '}
                · {labelStatus(locale, row.product.status)}
              </p>
              <p className="price">{formatSar(row.product.minPriceHalalas, locale)}</p>
              <div className="queue-actions">
                <Button variant="secondary" onClick={() => openProduct(row)}>
                  {t(locale, 'تعديل', 'Edit')}
                </Button>
                {row.product.listingStatus === 'visible' ? (
                  <Button variant="secondary" onClick={() => setHideTarget(row.product)}>
                    {t(locale, 'إخفاء', 'Hide')}
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    onClick={() =>
                      run(
                        () =>
                          api(`/api/v1/admin/listings/${row.product.id}`, {
                            method: 'PATCH',
                            body: { listingStatus: 'visible' },
                          }),
                        t(locale, 'أصبحت القطعة معروضة.', 'Listing is visible.'),
                      )
                    }
                  >
                    {t(locale, 'إظهار', 'Show')}
                  </Button>
                )}
                <Button
                  onClick={() =>
                    run(
                      () =>
                        api(`/api/v1/admin/listings/${row.product.id}`, {
                          method: 'PATCH',
                          body: { halalVerified: !row.product.halalVerified },
                        }),
                      t(locale, 'تم تحديث القطعة.', 'Listing saved.'),
                    )
                  }
                >
                  {row.product.halalVerified
                    ? t(locale, 'إعادة للمراجعة', 'Mark pending')
                    : t(locale, 'اعتماد الحلال', 'Verify halal')}
                </Button>
                <Button variant="danger" onClick={() => setDeleteTarget(row.product)}>
                  {t(locale, 'حذف', 'Delete')}
                </Button>
              </div>
            </article>
          ))}
          {creatingProduct || editingProduct ? (
            <article className="queue-item">
              <strong>
                {creatingProduct
                  ? t(locale, 'إضافة قطعة', 'Add listing')
                  : t(locale, 'تعديل القطعة', 'Edit listing')}
              </strong>
              <div className="admin-form-grid">
                {creatingProduct ? (
                  <Field label={t(locale, 'المتجر', 'Store')}>
                    <select
                      value={productSellerId}
                      onChange={(event) => setProductSellerId(event.target.value)}
                    >
                      {stores.map((store) => (
                        <option key={store.id} value={store.id}>
                          {t(locale, store.storefront?.nameAr, store.storefront?.nameEn)}
                        </option>
                      ))}
                    </select>
                  </Field>
                ) : null}
                <Field label={t(locale, 'العنوان بالإنجليزية', 'English title')}>
                  <input value={titleEn} onChange={(event) => setTitleEn(event.target.value)} />
                </Field>
                <Field label={t(locale, 'العنوان بالعربية', 'Arabic title')}>
                  <input value={titleAr} onChange={(event) => setTitleAr(event.target.value)} />
                </Field>
                <Field label={t(locale, 'الوصف بالإنجليزية', 'English description')}>
                  <textarea
                    value={descriptionEn}
                    onChange={(event) => setDescriptionEn(event.target.value)}
                  />
                </Field>
                <Field label={t(locale, 'الوصف بالعربية', 'Arabic description')}>
                  <textarea
                    value={descriptionAr}
                    onChange={(event) => setDescriptionAr(event.target.value)}
                  />
                </Field>
                <Field label={t(locale, 'التصنيف', 'Category')}>
                  <select
                    value={categoryId}
                    onChange={(event) => setCategoryId(event.target.value)}
                  >
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {t(locale, category.nameAr, category.nameEn)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t(locale, 'الأثر', 'Impact')}>
                  <select value={causeId} onChange={(event) => setCauseId(event.target.value)}>
                    <option value="">{t(locale, 'بدون', 'None')}</option>
                    {causes.map((cause) => (
                      <option key={cause.id} value={cause.id}>
                        {t(locale, cause.labelAr, cause.labelEn)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t(locale, 'السعر بالهللات', 'Price (halalas)')}>
                  <input
                    value={priceHalalas}
                    onChange={(event) => setPriceHalalas(event.target.value)}
                  />
                </Field>
                <Field label={t(locale, 'المخزون', 'Stock')}>
                  <input value={stock} onChange={(event) => setStock(event.target.value)} />
                </Field>
              </div>
              <div className="queue-actions">
                <Button
                  onClick={() =>
                    run(
                      async () => {
                        const body = {
                          sellerId: productSellerId,
                          categoryId,
                          causeId: causeId || null,
                          titleEn,
                          titleAr,
                          descriptionEn,
                          descriptionAr,
                          priceHalalas: Number(priceHalalas),
                          stock: Number(stock),
                        };
                        if (creatingProduct) {
                          await api('/api/v1/admin/listings', { method: 'POST', body });
                        } else if (editingProduct) {
                          await api(`/api/v1/admin/listings/${editingProduct.id}`, {
                            method: 'PATCH',
                            body,
                          });
                        }
                        setCreatingProduct(false);
                        setEditingProduct(null);
                      },
                      t(locale, 'تم حفظ القطعة.', 'Listing saved.'),
                    )
                  }
                >
                  {t(locale, 'حفظ', 'Save')}
                </Button>
                <Button
                  variant="text"
                  onClick={() => {
                    setCreatingProduct(false);
                    setEditingProduct(null);
                  }}
                >
                  {t(locale, 'إلغاء', 'Cancel')}
                </Button>
              </div>
            </article>
          ) : null}
        </div>
      ) : null}

      {tab === 'orders' ? (
        <div className="admin-stack">
          <PillRow
            label={t(locale, 'حالة الطلب', 'Order status')}
            value={orderStatus}
            onChange={setOrderStatus}
            items={[
              { id: 'all', label: t(locale, 'الكل', 'All') },
              { id: 'PENDING_PAYMENT', label: labelStatus(locale, 'PENDING_PAYMENT') },
              { id: 'PAID', label: labelStatus(locale, 'PAID') },
              { id: 'CANCELLED', label: labelStatus(locale, 'CANCELLED') },
              { id: 'COMPLETED', label: labelStatus(locale, 'COMPLETED') },
            ]}
          />
          {filteredOrders.length === 0 ? (
            <StatusMessage empty={t(locale, 'لا توجد طلبات.', 'No orders.')} />
          ) : null}
          {filteredOrders.map((order) => (
            <article className="queue-item" key={order.id}>
              <strong>{order.id.slice(-8)}</strong>
              <p className="muted">
                {order.buyer?.name || order.buyer?.phone} · {labelStatus(locale, order.status)} ·{' '}
                {formatSar(order.grandTotalHalalas, locale)}
              </p>
              {order.status === 'PENDING_PAYMENT' ? (
                <div className="queue-actions">
                  <Button variant="danger" onClick={() => setCancelTarget(order)}>
                    {t(locale, 'إلغاء الطلب', 'Cancel order')}
                  </Button>
                </div>
              ) : null}
            </article>
          ))}
          <h2>{t(locale, 'الحسابات', 'Users')}</h2>
          {users.map((account) => (
            <article className="queue-item" key={account.id}>
              <strong>{account.name || account.phone}</strong>
              <p className="muted">
                {account.phone} · {account.roles.join(', ')} · {account.accountStatus}
              </p>
              <p>
                {t(locale, 'المتجر', 'Store')}:{' '}
                {account.storeId ? t(locale, account.storeNameAr, account.storeName) : '—'}
              </p>
            </article>
          ))}
        </div>
      ) : null}

      {tab === 'payouts' ? (
        <div className="admin-stack">
          {payoutConfirm ? (
            <div className="queue-actions">
              <p>{t(locale, 'تأكيد تشغيل دورة الدفع الآن؟', 'Run the payout cycle now?')}</p>
              <Button
                onClick={() =>
                  run(
                    () => api('/api/v1/admin/payouts/run', { method: 'POST' }),
                    t(locale, 'تم تشغيل دورة الدفع.', 'Payout cycle ran.'),
                  ).then((ok) => {
                    if (ok) setPayoutConfirm(false);
                  })
                }
              >
                {t(locale, 'تأكيد التشغيل', 'Confirm run')}
              </Button>
              <Button variant="text" onClick={() => setPayoutConfirm(false)}>
                {t(locale, 'إلغاء', 'Cancel')}
              </Button>
            </div>
          ) : (
            <Button onClick={() => setPayoutConfirm(true)}>
              {t(locale, 'تشغيل دورة الدفع', 'Run payout cycle')}
            </Button>
          )}
          {payouts.length === 0 ? (
            <StatusMessage empty={t(locale, 'لا توجد مدفوعات بعد.', 'No payouts yet.')} />
          ) : (
            payouts.map((payout) => (
              <article className="queue-item" key={payout.id}>
                <strong>{payout.seller?.storefront?.nameAr || payout.sellerId}</strong>
                <p>
                  {formatSar(payout.amountHalalas, locale)} · {labelStatus(locale, payout.status)}
                </p>
              </article>
            ))
          )}
        </div>
      ) : null}

      {tab === 'system' ? (
        <div className="admin-stack">
          <div className="admin-kpis">
            <article className="admin-kpi">
              <p className="muted">{t(locale, 'العمولة الافتراضية', 'Default commission')}</p>
              <strong>{system ? `${system.defaultCommissionBps / 100}%` : '—'}</strong>
            </article>
            <article className="admin-kpi">
              <p className="muted">{t(locale, 'ضريبة القيمة المضافة', 'VAT')}</p>
              <strong>{system ? `${system.vatBps / 100}%` : '—'}</strong>
            </article>
            <article className="admin-kpi">
              <p className="muted">{t(locale, 'مدة رمز الدخول', 'Access token TTL')}</p>
              <strong>{system?.jwtAccessTtl || '—'}</strong>
            </article>
            <article className="admin-kpi">
              <p className="muted">{t(locale, 'فحص الصحة', 'Health check')}</p>
              <strong>{health?.ok ? health.service : system?.healthPath}</strong>
            </article>
          </div>
          <p className="muted">
            {t(
              locale,
              'إعادة بيانات التجربة والمواضع المموّلة غير متاحة في هذا المستودع.',
              'Demo reset and sponsored placements are not available in this repository.',
            )}
          </p>
          <h2>{t(locale, 'سجل الإدارة', 'Recent admin actions')}</h2>
          {audit.length === 0 ? (
            <StatusMessage
              empty={t(locale, 'لا توجد إجراءات بعد.', 'No admin actions recorded yet.')}
            />
          ) : (
            audit.map((entry) => (
              <article className="queue-item" key={entry.id}>
                <p>
                  {entry.action} · {entry.targetType} · {entry.targetId}
                </p>
                <p className="muted">
                  {new Date(entry.createdAt).toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-GB')}
                </p>
              </article>
            ))
          )}
        </div>
      ) : null}

      {rejectTarget ? (
        <article className="queue-item">
          <strong>{t(locale, 'تأكيد الرفض', 'Confirm reject')}</strong>
          <Field label={t(locale, 'سبب الرفض', 'Reject reason')}>
            <input value={rejectReason} onChange={(event) => setRejectReason(event.target.value)} />
          </Field>
          <div className="queue-actions">
            <Button
              variant="danger"
              onClick={() =>
                run(
                  () =>
                    rejectTarget.kind === 'application'
                      ? api(`/api/v1/admin/applications/${rejectTarget.id}/reject`, {
                          method: 'POST',
                          body: { reason: rejectReason },
                        })
                      : api(`/api/v1/admin/sellers/${rejectTarget.id}/verify`, {
                          method: 'POST',
                          body: { status: 'REJECTED', note: rejectReason },
                        }),
                  t(locale, 'تم الرفض.', 'Rejected.'),
                ).then((ok) => {
                  if (!ok) return;
                  setRejectTarget(null);
                  setRejectReason('');
                })
              }
            >
              {t(locale, 'تأكيد الرفض', 'Confirm reject')}
            </Button>
            <Button variant="text" onClick={() => setRejectTarget(null)}>
              {t(locale, 'إلغاء', 'Cancel')}
            </Button>
          </div>
        </article>
      ) : null}

      {hideTarget ? (
        <article className="queue-item">
          <strong>{t(locale, 'إخفاء القطعة؟', 'Hide this listing?')}</strong>
          <div className="queue-actions">
            <Button
              variant="danger"
              onClick={() =>
                run(
                  () =>
                    api(`/api/v1/admin/listings/${hideTarget.id}`, {
                      method: 'PATCH',
                      body: { listingStatus: 'hidden' },
                    }),
                  t(locale, 'تم إخفاء القطعة.', 'Listing hidden.'),
                ).then((ok) => {
                  if (ok) setHideTarget(null);
                })
              }
            >
              {t(locale, 'إخفاء', 'Hide')}
            </Button>
            <Button variant="text" onClick={() => setHideTarget(null)}>
              {t(locale, 'إلغاء', 'Cancel')}
            </Button>
          </div>
        </article>
      ) : null}

      {deleteTarget ? (
        <article className="queue-item">
          <strong>{t(locale, 'حذف القطعة؟', 'Delete this listing?')}</strong>
          <div className="queue-actions">
            <Button
              variant="danger"
              onClick={() =>
                run(
                  () => api(`/api/v1/admin/listings/${deleteTarget.id}`, { method: 'DELETE' }),
                  t(locale, 'تم حذف القطعة.', 'Listing deleted.'),
                ).then((ok) => {
                  if (ok) setDeleteTarget(null);
                })
              }
            >
              {t(locale, 'حذف', 'Delete')}
            </Button>
            <Button variant="text" onClick={() => setDeleteTarget(null)}>
              {t(locale, 'إلغاء', 'Cancel')}
            </Button>
          </div>
        </article>
      ) : null}

      {cancelTarget ? (
        <article className="queue-item">
          <strong>{t(locale, 'إلغاء الطلب غير المدفوع؟', 'Cancel this unpaid order?')}</strong>
          <div className="queue-actions">
            <Button
              variant="danger"
              onClick={() =>
                run(
                  () =>
                    api(`/api/v1/admin/orders/${cancelTarget.id}/status`, {
                      method: 'PATCH',
                      body: { status: 'CANCELLED' },
                    }),
                  t(locale, 'تم إلغاء الطلب.', 'Order cancelled.'),
                ).then((ok) => {
                  if (ok) setCancelTarget(null);
                })
              }
            >
              {t(locale, 'تأكيد الإلغاء', 'Confirm cancel')}
            </Button>
            <Button variant="text" onClick={() => setCancelTarget(null)}>
              {t(locale, 'الإبقاء على الطلب', 'Keep order')}
            </Button>
          </div>
        </article>
      ) : null}
    </div>
  );
}
