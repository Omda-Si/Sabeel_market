import { chromium } from 'playwright';
import fs from 'node:fs';

const out = '/opt/cursor/artifacts';
fs.mkdirSync(out, { recursive: true });

const origin = process.env.SCREENSHOT_ORIGIN || 'http://localhost:3000';
const browser = await chromium.launch();
const page = await browser.newPage();

async function login(phone) {
  await page.goto(`${origin}/login`, { waitUntil: 'networkidle' });
  await page.locator('input').first().fill(phone);
  await page.getByRole('button', { name: /إرسال الرمز|Send code/ }).click();
  await page.locator('input').nth(1).fill('123456');
  await page.getByRole('button', { name: /تأكيد|Verify/ }).click();
  await page.waitForURL(`${origin}/`);
}

async function setLocale(locale) {
  await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
  const current = await page.locator('html').getAttribute('lang');
  if (current !== locale) {
    await page.getByRole('button', { name: locale === 'en' ? 'EN' : 'عربي' }).click();
    await page.waitForTimeout(300);
  }
}

async function shot(name, path, size) {
  await page.setViewportSize(size);
  await page.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(800);
  const body = await page.locator('body').innerText();
  if (body.includes('Request failed') || body.includes('Failed to fetch')) {
    throw new Error(`${name} still shows a raw request error`);
  }
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: true });
}

const desktop = { width: 1440, height: 900 };
const mobile = { width: 390, height: 844 };

async function capturePublic(locale) {
  await setLocale(locale);
  const suffix = locale;
  await shot(`home_desktop_${suffix}`, '/', desktop);
  await shot(`home_mobile_${suffix}`, '/', mobile);
  await shot(`products_desktop_${suffix}`, '/products', desktop);
  await shot(`products_mobile_${suffix}`, '/products', mobile);
  await shot(`product_desktop_${suffix}`, '/products/madinah-linen-abaya', desktop);
  await shot(`product_mobile_${suffix}`, '/products/madinah-linen-abaya', mobile);
  await shot(`storefront_desktop_${suffix}`, '/storefronts/umm-abdullah-atelier', desktop);
  await shot(`storefront_mobile_${suffix}`, '/storefronts/umm-abdullah-atelier', mobile);
  await shot(`login_desktop_${suffix}`, '/login', desktop);
  await shot(`login_mobile_${suffix}`, '/login', mobile);
}

await capturePublic('ar');
await capturePublic('en');

await setLocale('ar');
await login('+966500000002');
await page.goto(`${origin}/products/olive-wood-tray`, { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /أضف إلى السلة|Add to cart/ }).click();
await page.waitForURL(/cart/);
await shot('cart_desktop_ar', '/cart', desktop);
await shot('cart_mobile_ar', '/cart', mobile);
await shot('checkout_desktop_ar', '/checkout', desktop);
await shot('checkout_mobile_ar', '/checkout', mobile);
await page.getByRole('button', { name: /ادفع الآن|Pay now/ }).click();
await page.waitForURL(/orders\//);
const orderPath = new URL(page.url()).pathname;
await shot('order_desktop_ar', orderPath, desktop);
await shot('order_mobile_ar', orderPath, mobile);

await setLocale('en');
await shot('cart_desktop_en', '/cart', desktop);
await shot('checkout_desktop_en', '/checkout', desktop);
await shot('order_desktop_en', orderPath, desktop);

await login('+966500000003');
await setLocale('ar');
await shot('seller_desktop_ar', '/seller', desktop);
await shot('seller_mobile_ar', '/seller', mobile);
await shot('seller_products_desktop_ar', '/seller/products', desktop);
await shot('seller_new_desktop_ar', '/seller/products/new', desktop);
await setLocale('en');
await shot('seller_desktop_en', '/seller', desktop);
await shot('seller_products_desktop_en', '/seller/products', desktop);
await shot('seller_new_desktop_en', '/seller/products/new', desktop);

await login('+966500000001');
await setLocale('ar');
await shot('admin_sellers_desktop_ar', '/admin/sellers', desktop);
await shot('admin_products_desktop_ar', '/admin/products', desktop);
await shot('admin_orders_desktop_ar', '/admin/orders', desktop);
await shot('admin_payouts_desktop_ar', '/admin/payouts', desktop);
await shot('admin_sellers_mobile_ar', '/admin/sellers', mobile);
await setLocale('en');
await shot('admin_sellers_desktop_en', '/admin/sellers', desktop);
await shot('admin_products_desktop_en', '/admin/products', desktop);
await shot('admin_orders_desktop_en', '/admin/orders', desktop);
await shot('admin_payouts_desktop_en', '/admin/payouts', desktop);

await browser.close();
console.log('Screenshots saved to', out);
