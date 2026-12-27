'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/api';
import { ProductForm } from '@/components/ProductForm';
import { StatusMessage } from '@/components/StatusMessage';

export default function EditProductPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/v1/products/${id}`)
      .then((data) => setProduct(data.product))
      .catch((err) => setError(err));
  }, [id]);

  if (error) {
    return (
      <div className="shell section">
        <StatusMessage error={error} />
      </div>
    );
  }
  if (!product) return <div className="shell section skeleton" style={{ height: 240 }} />;
  return (
    <div className="shell section" style={{ maxWidth: 720 }}>
      <ProductForm product={product} />
    </div>
  );
}
