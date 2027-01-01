'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { api, formatSar, t } from '@/lib/api';
import { labelStatus } from '@/lib/labels';
import { useAuth, useCart, useLocale } from '@/components/Providers';
import { StatusMessage } from '@/components/StatusMessage';
import { PageHeader } from '@/components/ui/PageHeader';
import { Field } from '@/components/ui/Field';
import { Button } from '@/components/ui/Button';

const emptyAddress = {
  label: '',
  recipientName: '',
  phone: '',
  city: '',
  district: '',
  street: '',
  building: '',
  postalCode: '',
  nationalAddress: '',
};

export default function AccountPage() {
  const { locale, setLocale } = useLocale();
  const { user, ready, updateUser, logout } = useAuth();
  const { cart } = useCart();
  const [name, setName] = useState('');
  const [addresses, setAddresses] = useState([]);
  const [orders, setOrders] = useState([]);
  const [form, setForm] = useState(emptyAddress);
  const [editingId, setEditingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  async function loadAddresses() {
    const addressData = await api('/api/v1/users/me/addresses');
    setAddresses(addressData.data);
    return addressData.data;
  }

  useEffect(() => {
    if (!user) return;
    setLoaded(false);
    setName(user.name || '');
    setForm((current) => ({ ...current, phone: current.phone || user.phone || '' }));
    Promise.all([api('/api/v1/auth/me'), api('/api/v1/users/me/addresses'), api('/api/v1/orders')])
      .then(([me, addressData, orderData]) => {
        updateUser(me.user);
        setName(me.user.name || '');
        setAddresses(addressData.data);
        setOrders(orderData.data);
        setLoaded(true);
      })
      .catch((err) => {
        setError(err);
        if (err?.status === 401) logout();
      });
  }, [user?.id]);

  const defaultAddress = useMemo(
    () => addresses.find((address) => address.isDefault) || addresses[0],
    [addresses],
  );

  async function saveProfile(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const data = await api('/api/v1/users/me', {
        method: 'PATCH',
        body: { name: name.trim(), locale },
      });
      updateUser(data.user);
      setNotice(t(locale, 'تم حفظ بيانات الحساب.', 'Account details saved.'));
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function changeLanguage(nextLocale) {
    setLocale(nextLocale);
    if (!user) return;
    try {
      const data = await api('/api/v1/users/me', {
        method: 'PATCH',
        body: { locale: nextLocale },
      });
      updateUser(data.user);
    } catch (err) {
      setError(err);
    }
  }

  function startEdit(address) {
    setEditingId(address.id);
    setForm({
      label: address.label || '',
      recipientName: address.recipientName || '',
      phone: address.phone || '',
      city: address.city || '',
      district: address.district || '',
      street: address.street || '',
      building: address.building || '',
      postalCode: address.postalCode || '',
      nationalAddress: address.nationalAddress || '',
    });
  }

  function resetForm() {
    setEditingId('');
    setForm({ ...emptyAddress, phone: user?.phone || '' });
  }

  async function saveAddress(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    const body = {
      ...form,
      label: form.label || undefined,
      district: form.district || undefined,
      building: form.building || undefined,
      postalCode: form.postalCode || undefined,
      nationalAddress: form.nationalAddress || undefined,
      isDefault: addresses.length === 0 || undefined,
    };
    try {
      if (editingId) {
        await api(`/api/v1/users/me/addresses/${editingId}`, {
          method: 'PATCH',
          body,
        });
        setNotice(t(locale, 'تم تحديث العنوان.', 'Address updated.'));
      } else {
        await api('/api/v1/users/me/addresses', {
          method: 'POST',
          body: { ...body, isDefault: addresses.length === 0 },
        });
        setNotice(t(locale, 'تم حفظ العنوان.', 'Address saved.'));
      }
      await loadAddresses();
      resetForm();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function makeDefault(id) {
    setBusy(true);
    setError('');
    try {
      await api(`/api/v1/users/me/addresses/${id}`, {
        method: 'PATCH',
        body: { isDefault: true },
      });
      await loadAddresses();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  async function removeAddress(id) {
    if (!window.confirm(t(locale, 'حذف هذا العنوان؟', 'Delete this address?'))) return;
    setBusy(true);
    setError('');
    try {
      const wasDefault = addresses.find((item) => item.id === id)?.isDefault;
      await api(`/api/v1/users/me/addresses/${id}`, { method: 'DELETE' });
      const remaining = await loadAddresses();
      if (wasDefault && remaining[0]) {
        await api(`/api/v1/users/me/addresses/${remaining[0].id}`, {
          method: 'PATCH',
          body: { isDefault: true },
        });
        await loadAddresses();
      }
      if (editingId === id) resetForm();
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <div className="shell section skeleton" style={{ height: 220 }} />;

  if (!user) {
    return (
      <div className="shell">
        <PageHeader
          kicker={t(locale, 'حسابك', 'Your account')}
          title={t(locale, 'حسابي', 'My account')}
          lede={t(
            locale,
            'سجّل الدخول لعرض الحساب والإعدادات والعناوين.',
            'Sign in to view your account, settings, and addresses.',
          )}
        />
        <div className="section" style={{ paddingTop: 0 }}>
          <Button href="/login?next=/account">{t(locale, 'دخول', 'Sign in')}</Button>
        </div>
      </div>
    );
  }

  const sellerLink =
    user.roles?.includes('SELLER') || user.roles?.includes('NGO') ? '/seller' : '/seller/apply';

  return (
    <div className="shell">
      <PageHeader
        kicker={t(locale, 'حسابك', 'Your account')}
        title={t(locale, 'حسابي', 'My account')}
        lede={t(
          locale,
          'حدّث بياناتك، وأدر عناوين التوصيل، وتابع طلباتك من مكان واحد.',
          'Update your details, manage delivery addresses, and follow orders in one place.',
        )}
      />

      <div className="account-stats">
        <article>
          <span>{t(locale, 'الطلبات', 'Orders')}</span>
          <strong>{loaded ? orders.length : '—'}</strong>
        </article>
        <article>
          <span>{t(locale, 'العناوين', 'Addresses')}</span>
          <strong>{loaded ? addresses.length : '—'}</strong>
        </article>
        <article>
          <span>{t(locale, 'السلة', 'Cart')}</span>
          <strong>{cart?.itemCount || 0}</strong>
        </article>
      </div>

      {error ? <StatusMessage error={error} /> : null}
      {notice ? <p className="notice">{notice}</p> : null}

      <div className="account-layout">
        <aside className="account-nav">
          <a href="#profile">{t(locale, 'الملف والإعدادات', 'Profile and settings')}</a>
          <a href="#addresses">{t(locale, 'العناوين', 'Addresses')}</a>
          <a href="#orders">{t(locale, 'الطلبات', 'Orders')}</a>
          <a href="#more">{t(locale, 'روابط مفيدة', 'Helpful links')}</a>
        </aside>

        <div className="account-main">
          <section className="form" id="profile">
            <h2>{t(locale, 'الملف والإعدادات', 'Profile and settings')}</h2>
            <form onSubmit={saveProfile}>
              <Field label={t(locale, 'الاسم', 'Name')}>
                <input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={80}
                />
              </Field>
              <Field
                label={t(locale, 'رقم الجوال', 'Phone')}
                hint={t(
                  locale,
                  'رقم الدخول لا يمكن تغييره من هنا.',
                  'The sign-in number cannot be changed here.',
                )}
              >
                <input value={user.phone} readOnly />
              </Field>
              <div className="account-lang">
                <span>{t(locale, 'اللغة', 'Language')}</span>
                <div>
                  <button
                    className={locale === 'ar' ? 'chip is-active' : 'chip'}
                    type="button"
                    onClick={() => changeLanguage('ar')}
                  >
                    العربية
                  </button>
                  <button
                    className={locale === 'en' ? 'chip is-active' : 'chip'}
                    type="button"
                    onClick={() => changeLanguage('en')}
                  >
                    English
                  </button>
                </div>
              </div>
              <p className="muted">
                {t(locale, 'الأدوار: ', 'Roles: ')}
                {(user.roles || []).join(', ')}
              </p>
              <button className="primary-btn" disabled={busy || !name.trim()} type="submit">
                {t(locale, 'حفظ الإعدادات', 'Save settings')}
              </button>
            </form>
          </section>

          <section className="form" id="addresses">
            <h2>{t(locale, 'عناوين التوصيل', 'Delivery addresses')}</h2>
            {!loaded ? <div className="skeleton" style={{ height: 80 }} /> : null}
            {loaded && defaultAddress ? (
              <p className="muted">
                {t(locale, 'العنوان الافتراضي: ', 'Default address: ')}
                {defaultAddress.recipientName} · {defaultAddress.city} · {defaultAddress.street}
              </p>
            ) : null}
            {loaded && !defaultAddress ? (
              <p className="muted">
                {t(locale, 'لا يوجد عنوان محفوظ بعد.', 'No saved address yet.')}
              </p>
            ) : null}
            <div className="address-list">
              {addresses.map((address) => (
                <article key={address.id} className="address-card">
                  <div>
                    <strong>
                      {address.label || address.recipientName}
                      {address.isDefault ? (
                        <span className="lime-badge">{t(locale, 'افتراضي', 'Default')}</span>
                      ) : null}
                    </strong>
                    <p className="muted">
                      {address.recipientName} · {address.phone}
                    </p>
                    <p>
                      {[address.street, address.district, address.city, address.nationalAddress]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <div className="address-actions">
                    {!address.isDefault ? (
                      <button
                        className="btn btn-secondary"
                        type="button"
                        disabled={busy}
                        onClick={() => makeDefault(address.id)}
                      >
                        {t(locale, 'اجعله افتراضياً', 'Make default')}
                      </button>
                    ) : null}
                    <button
                      className="btn btn-secondary"
                      type="button"
                      onClick={() => startEdit(address)}
                    >
                      {t(locale, 'تعديل', 'Edit')}
                    </button>
                    <button
                      className="btn btn-danger"
                      type="button"
                      disabled={busy}
                      onClick={() => removeAddress(address.id)}
                    >
                      {t(locale, 'حذف', 'Delete')}
                    </button>
                  </div>
                </article>
              ))}
            </div>

            <form onSubmit={saveAddress}>
              <h3>
                {editingId
                  ? t(locale, 'تعديل العنوان', 'Edit address')
                  : t(locale, 'إضافة عنوان', 'Add address')}
              </h3>
              <div className="account-fields">
                <Field label={t(locale, 'اسم العنوان', 'Address label')}>
                  <input
                    value={form.label}
                    onChange={(event) => setForm({ ...form, label: event.target.value })}
                  />
                </Field>
                <Field label={t(locale, 'اسم المستلم', 'Recipient name')}>
                  <input
                    value={form.recipientName}
                    onChange={(event) => setForm({ ...form, recipientName: event.target.value })}
                    required
                  />
                </Field>
                <Field label={t(locale, 'الجوال', 'Phone')}>
                  <input
                    value={form.phone}
                    onChange={(event) => setForm({ ...form, phone: event.target.value })}
                    required
                  />
                </Field>
                <Field label={t(locale, 'المدينة', 'City')}>
                  <input
                    value={form.city}
                    onChange={(event) => setForm({ ...form, city: event.target.value })}
                    required
                  />
                </Field>
                <Field label={t(locale, 'الحي', 'District')}>
                  <input
                    value={form.district}
                    onChange={(event) => setForm({ ...form, district: event.target.value })}
                  />
                </Field>
                <Field label={t(locale, 'الشارع', 'Street')}>
                  <input
                    value={form.street}
                    onChange={(event) => setForm({ ...form, street: event.target.value })}
                    required
                  />
                </Field>
                <Field label={t(locale, 'المبنى', 'Building')}>
                  <input
                    value={form.building}
                    onChange={(event) => setForm({ ...form, building: event.target.value })}
                  />
                </Field>
                <Field label={t(locale, 'الرمز البريدي', 'Postal code')}>
                  <input
                    value={form.postalCode}
                    onChange={(event) => setForm({ ...form, postalCode: event.target.value })}
                  />
                </Field>
                <Field label={t(locale, 'العنوان الوطني', 'National address')}>
                  <input
                    value={form.nationalAddress}
                    onChange={(event) => setForm({ ...form, nationalAddress: event.target.value })}
                    maxLength={20}
                  />
                </Field>
              </div>
              <div className="address-actions">
                <button className="primary-btn" disabled={busy} type="submit">
                  {editingId
                    ? t(locale, 'حفظ التعديل', 'Save changes')
                    : t(locale, 'حفظ العنوان', 'Save address')}
                </button>
                {editingId ? (
                  <button className="btn btn-secondary" type="button" onClick={resetForm}>
                    {t(locale, 'إلغاء', 'Cancel')}
                  </button>
                ) : null}
              </div>
            </form>
          </section>

          <section className="form" id="orders">
            <div className="section-head">
              <h2>{t(locale, 'آخر الطلبات', 'Recent orders')}</h2>
              <Link href="/orders">{t(locale, 'كل الطلبات', 'All orders')}</Link>
            </div>
            {!loaded ? <div className="skeleton" style={{ height: 120 }} /> : null}
            {loaded && orders.length === 0 ? (
              <StatusMessage empty={t(locale, 'لا توجد طلبات بعد.', 'No orders yet.')}>
                <Button href="/products">{t(locale, 'ابدأ التسوق', 'Start shopping')}</Button>
              </StatusMessage>
            ) : (
              orders.slice(0, 4).map((order) => (
                <Link key={order.id} href={`/orders/${order.id}`} className="order-card">
                  <strong>{labelStatus(locale, order.status)}</strong>
                  <div className="muted">
                    {new Date(order.createdAt).toLocaleString(locale === 'ar' ? 'ar-SA' : 'en-SA')}
                  </div>
                  <div className="price">{formatSar(order.grandTotalHalalas, locale)}</div>
                </Link>
              ))
            )}
          </section>

          <section className="form" id="more">
            <h2>{t(locale, 'روابط مفيدة', 'Helpful links')}</h2>
            <div className="account-links">
              <Link href="/cart">{t(locale, 'السلة', 'Cart')}</Link>
              <Link href="/checkout">{t(locale, 'إتمام الشراء', 'Checkout')}</Link>
              <Link href="/orders">{t(locale, 'طلباتي', 'My orders')}</Link>
              <Link href="/products">{t(locale, 'المتجر', 'Shop')}</Link>
              <Link href={sellerLink}>
                {user.roles?.includes('SELLER') || user.roles?.includes('NGO')
                  ? t(locale, 'لوحة البائع', 'Seller dashboard')
                  : t(locale, 'افتح متجرك', 'Open a store')}
              </Link>
              {user.roles?.includes('ADMIN') ? (
                <Link href="/admin">{t(locale, 'الإدارة', 'Admin')}</Link>
              ) : null}
              <Link href="/about">{t(locale, 'كيف يعمل سبيل', 'How Sabeel works')}</Link>
              <Link href="/impact">{t(locale, 'الأثر', 'Impact')}</Link>
            </div>
            <button className="btn btn-secondary" type="button" onClick={logout}>
              {t(locale, 'تسجيل الخروج', 'Log out')}
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
