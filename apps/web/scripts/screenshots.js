import { chromium } from 'playwright';
import fs from 'node:fs';

const out = '/opt/cursor/artifacts';
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage();

async function login(phone) {
  await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
  await page.locator('input').first().fill(phone);
  await page.getByRole('button', { name: /إرسال الرمز|Send code/ }).click();
  await page.locator('input').nth(1).fill('123456');
  await page.getByRole('button', { name: /تأكيد|Verify/ }).click();
  await page.waitForURL('http://localhost:3000/');
}

async function shot(name, path, size) {
  await page.setViewportSize(size);
  await page.goto(`http://localhost:3000${path}`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/${name}.png`, fullPage: size.width > 500 });
}

const desktop = { width: 1440, height: 900 };
const mobile = { width: 390, height: 844 };

await shot('home_desktop_ar', '/', desktop);
await shot('home_mobile_ar', '/', mobile);
await shot('products_desktop_ar', '/products', desktop);
await shot('products_mobile_ar', '/products', mobile);
await shot('product_desktop_ar', '/products/madinah-linen-abaya', desktop);
await shot('product_mobile_ar', '/products/madinah-linen-abaya', mobile);
await shot('storefront_desktop_ar', '/storefronts/umm-abdullah-atelier', desktop);
await shot('login_mobile_ar', '/login', mobile);

await login('+966500000002');
await page.goto('http://localhost:3000/products/olive-wood-tray', { waitUntil: 'networkidle' });
await page.getByRole('button', { name: /أضف إلى السلة|Add to cart/ }).click();
await shot('cart_desktop_ar', '/cart', desktop);

await login('+966500000003');
await shot('seller_desktop_ar', '/seller', desktop);

await login('+966500000001');
await shot('admin_desktop_ar', '/admin/sellers', desktop);

await browser.close();
console.log('Screenshots saved to', out);
