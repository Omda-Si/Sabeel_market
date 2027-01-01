const base = process.env.API_URL || 'http://127.0.0.1:4000';

async function req(path, { method = 'GET', token, guest, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (guest) headers['X-Guest-Token'] = guest;
  const response = await fetch(`${base}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`${method} ${path} -> ${response.status} ${JSON.stringify(data)}`);
  }
  return data;
}

async function login(phone) {
  await req('/api/v1/auth/otp/request', { method: 'POST', body: { phone } });
  return req('/api/v1/auth/otp/verify', { method: 'POST', body: { phone, code: '123456' } });
}

async function main() {
  const health = await req('/health');
  if (!health.ok) throw new Error('health failed');

  const products = await req('/api/v1/products?limit=10');
  if (!products.data.length) throw new Error('no products');
  const first = products.data[0];
  const detail = await req(`/api/v1/products/${first.slug}`);
  const variantId = detail.product.variants[0].id;

  const guestCart = await req('/api/v1/cart/items', {
    method: 'POST',
    body: { variantId, quantity: 1 },
  });
  const guestToken = guestCart.cart.guestToken;

  const buyer = await login('+966500000002');
  const merged = await req('/api/v1/cart', { token: buyer.accessToken, guest: guestToken });
  if (!merged.cart.items.length) throw new Error('guest cart did not merge');

  const addresses = await req('/api/v1/users/me/addresses', { token: buyer.accessToken });
  const addressId = addresses.data[0].id;
  const checkout = await req('/api/v1/checkout', {
    method: 'POST',
    token: buyer.accessToken,
    body: { addressId },
  });
  await req('/api/v1/payments/mock/complete', {
    method: 'POST',
    token: buyer.accessToken,
    body: { paymentId: checkout.payment.id },
  });
  const orders = await req('/api/v1/orders', { token: buyer.accessToken });
  if (!orders.data.length) throw new Error('no orders after checkout');

  const admin = await login('+966500000001');
  await req('/api/v1/admin/orders', { token: admin.accessToken });
  await req('/api/v1/storefronts');
  await req('/api/v1/causes');

  console.log('Smoke OK', {
    products: products.meta.total,
    orderId: checkout.order.id,
    grandTotalHalalas: checkout.order.grandTotalHalalas,
  });
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
