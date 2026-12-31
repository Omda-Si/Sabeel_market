'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { api, getToken, t } from '@/lib/api';
import { halalasToRiyals, riyalsToHalalas } from '@/lib/labels';
import { useLocale } from './Providers';
import { StatusMessage } from './StatusMessage';
import { Field } from './ui/Field';

export function ProductForm({ product }) {
  const { locale } = useLocale();
  const router = useRouter();
  const [categories, setCategories] = useState([]);
  const [causes, setCauses] = useState([]);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    titleAr: product?.titleAr || '',
    titleEn: product?.titleEn || '',
    descriptionAr: product?.descriptionAr || '',
    descriptionEn: product?.descriptionEn || '',
    storyAr: product?.storyAr || '',
    storyEn: product?.storyEn || '',
    categoryId: product?.category?.id || '',
    causeId: product?.cause?.id || '',
    priceSar: product?.variants?.[0]?.priceHalalas
      ? halalasToRiyals(product.variants[0].priceHalalas)
      : '100.00',
    stock: product?.variants?.[0]?.stock || 5,
    sku: product?.variants?.[0]?.sku || `SKU-${Date.now()}`,
    storageKey: product?.images?.[0]?.url || '',
  });

  useEffect(() => {
    api('/api/v1/categories').then((data) => {
      setCategories(data.data);
      if (!form.categoryId && data.data[0]) {
        setForm((current) => ({ ...current, categoryId: data.data[0].id }));
      }
    });
    api('/api/v1/causes').then((data) => setCauses(data.data));
  }, []);

  async function upload(file) {
    const signed = await api('/api/v1/uploads/sign', {
      method: 'POST',
      body: { filename: file.name, contentType: file.type, folder: 'products' },
    });
    const token = getToken();
    await fetch(signed.uploadUrl, {
      method: 'PUT',
      headers: {
        'Content-Type': file.type,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: file,
    });
    setForm((current) => ({ ...current, storageKey: signed.key }));
  }

  async function submit(event) {
    event.preventDefault();
    const payload = {
      categoryId: form.categoryId,
      causeId: form.causeId || null,
      titleAr: form.titleAr,
      titleEn: form.titleEn,
      descriptionAr: form.descriptionAr,
      descriptionEn: form.descriptionEn,
      storyAr: form.storyAr,
      storyEn: form.storyEn,
      variants: [
        {
          sku: form.sku,
          priceHalalas: riyalsToHalalas(form.priceSar),
          stock: Number(form.stock),
        },
      ],
      images: form.storageKey ? [{ storageKey: form.storageKey }] : [],
    };
    try {
      const saved = product
        ? await api(`/api/v1/seller/products/${product.id}`, { method: 'PATCH', body: payload })
        : await api('/api/v1/seller/products', { method: 'POST', body: payload });
      await api(`/api/v1/seller/products/${saved.product.id}/submit`, { method: 'POST' });
      router.push('/seller/products');
    } catch (err) {
      setError(err);
    }
  }

  return (
    <form className="form" onSubmit={submit}>
      <Field label={t(locale, 'العنوان بالعربية', 'Arabic title')}>
        <input
          value={form.titleAr}
          onChange={(event) => setForm({ ...form, titleAr: event.target.value })}
          required
        />
      </Field>
      <Field label={t(locale, 'العنوان بالإنجليزية', 'English title')}>
        <input
          value={form.titleEn}
          onChange={(event) => setForm({ ...form, titleEn: event.target.value })}
          required
        />
      </Field>
      <Field label={t(locale, 'الوصف بالعربية', 'Arabic description')}>
        <textarea
          value={form.descriptionAr}
          onChange={(event) => setForm({ ...form, descriptionAr: event.target.value })}
          required
        />
      </Field>
      <Field label={t(locale, 'الوصف بالإنجليزية', 'English description')}>
        <textarea
          value={form.descriptionEn}
          onChange={(event) => setForm({ ...form, descriptionEn: event.target.value })}
          required
        />
      </Field>
      <Field label={t(locale, 'قصة القطعة بالعربية', 'Piece story in Arabic')}>
        <textarea
          value={form.storyAr}
          onChange={(event) => setForm({ ...form, storyAr: event.target.value })}
        />
      </Field>
      <Field label={t(locale, 'قصة القطعة بالإنجليزية', 'Piece story in English')}>
        <textarea
          value={form.storyEn}
          onChange={(event) => setForm({ ...form, storyEn: event.target.value })}
        />
      </Field>
      <Field label={t(locale, 'التصنيف', 'Category')}>
        <select
          value={form.categoryId}
          onChange={(event) => setForm({ ...form, categoryId: event.target.value })}
        >
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {t(locale, category.nameAr, category.nameEn)}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t(locale, 'الأثر', 'Cause')}>
        <select
          value={form.causeId}
          onChange={(event) => setForm({ ...form, causeId: event.target.value })}
        >
          <option value="">{t(locale, 'بدون', 'None')}</option>
          {causes.map((cause) => (
            <option key={cause.id} value={cause.id}>
              {t(locale, cause.labelAr, cause.labelEn)}
            </option>
          ))}
        </select>
      </Field>
      <Field
        label={t(locale, 'السعر بالريال', 'Price in SAR')}
        hint={t(locale, 'أدخل السعر شاملاً الضريبة.', 'Enter the VAT-inclusive price.')}
      >
        <input
          type="number"
          min="1"
          step="0.01"
          value={form.priceSar}
          onChange={(event) => setForm({ ...form, priceSar: event.target.value })}
        />
      </Field>
      <Field label={t(locale, 'المخزون', 'Stock')}>
        <input
          type="number"
          min="0"
          value={form.stock}
          onChange={(event) => setForm({ ...form, stock: event.target.value })}
        />
      </Field>
      <Field label={t(locale, 'صورة المنتج', 'Product image')}>
        <input
          type="file"
          accept="image/*"
          onChange={(event) => event.target.files[0] && upload(event.target.files[0])}
        />
      </Field>
      {error ? <StatusMessage error={error} /> : null}
      <button className="primary-btn" type="submit">
        {t(locale, 'حفظ وإرسال للمراجعة', 'Save and submit for review')}
      </button>
    </form>
  );
}
