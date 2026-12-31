'use client';

import { friendlyError } from '@/lib/api';
import { useLocale } from './Providers';

export function StatusMessage({ error, empty, children }) {
  const { locale } = useLocale();
  if (error) {
    const normalized = typeof error === 'string' ? { message: error } : error;
    return (
      <div className="status-card" role="alert">
        <strong>{locale === 'en' ? 'This page could not load' : 'تعذر عرض هذه الصفحة'}</strong>
        <p>{friendlyError(normalized, locale)}</p>
        {children}
      </div>
    );
  }
  if (empty) {
    return (
      <div className="status-card">
        <p>{empty}</p>
        {children}
      </div>
    );
  }
  return null;
}
