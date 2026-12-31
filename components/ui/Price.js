'use client';

import { formatSar } from '@/lib/api';
import { useLocale } from '@/components/Providers';

export function Price({ halalas, className = 'price' }) {
  const { locale } = useLocale();
  return <span className={className}>{formatSar(halalas, locale)}</span>;
}
