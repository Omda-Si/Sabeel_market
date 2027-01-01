import { expect, test } from '@playwright/test';

async function login(page, phone) {
  await page.goto('/login');
  await page.getByLabel(/رقم الجوال|Phone/).fill(phone);
  await page.getByRole('button', { name: /إرسال الرمز|Send code/ }).click();
  await page.getByLabel(/رمز التحقق|OTP/).fill('123456');
  await page.getByRole('button', { name: /تأكيد|Verify/ }).click();
  await expect(page).toHaveURL('/');
}

async function expectCatalogLoaded(page) {
  await expect(page.getByText('Request failed')).toHaveCount(0);
  await expect(page.getByText('Failed to fetch')).toHaveCount(0);
  await expect(page.getByTestId('product-card').first()).toBeVisible();
  expect(await page.getByTestId('product-card').count()).toBeGreaterThan(0);
}

test('home, products, and product detail load real catalog data', async ({ page }) => {
  await page.goto('/');
  await expectCatalogLoaded(page);
  await page.goto('/products');
  await expectCatalogLoaded(page);
  await page.goto('/products/madinah-linen-abaya');
  await expect(page.getByText('Request failed')).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: /عباءة كتان مدينية|Madinah linen abaya/ }),
  ).toBeVisible();
});

test('catalog still loads when the site is opened on 127.0.0.1', async ({ page }) => {
  await page.goto('http://127.0.0.1:3000/');
  await expectCatalogLoaded(page);
});

test('buyer can browse, add to cart, and checkout in Arabic RTL', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'عربي' }).click();
  await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
  await page.getByRole('link', { name: /ابدأ التسوق|Start shopping/ }).click();
  await page.getByTestId('product-card').first().click();
  await page.getByRole('button', { name: /أضف إلى السلة|Add to cart/ }).click();
  await page
    .getByRole('link', { name: /عرض السلة|View cart|السلة|Cart/ })
    .first()
    .click();
  await expect(page).toHaveURL(/cart/);
  await login(page, '+966500000002');
  await page.goto('/checkout');
  await page.getByRole('button', { name: /ادفع الآن|Pay now/ }).click();
  await expect(page.getByText(/تأكيد الطلب|Order confirmation/)).toBeVisible();
});

test('seller can add a product for review', async ({ page }) => {
  await login(page, '+966500000003');
  await page.goto('/seller/products/new');
  await expect(page.getByText(/منتج جديد|New product/)).toBeVisible();
  const stamp = Date.now();
  await page.getByLabel(/العنوان بالعربية|Arabic title/).fill(`منتج ${stamp}`);
  await page.getByLabel(/العنوان بالإنجليزية|English title/).fill(`Playwright ${stamp}`);
  await page.getByLabel(/الوصف بالعربية|Arabic description/).fill('وصف تجريبي');
  await page.getByLabel(/الوصف بالإنجليزية|English description/).fill('Test description');
  await page.getByRole('button', { name: /حفظ وإرسال للمراجعة|Save and submit/ }).click();
  await expect(page).toHaveURL(/seller\/products/);
});

test('admin can approve a pending seller', async ({ page, request }) => {
  const phone = `+9665${String(Date.now()).slice(-8)}`;
  await request.post('http://localhost:4000/api/v1/auth/otp/request', { data: { phone } });
  const session = await request.post('http://localhost:4000/api/v1/auth/otp/verify', {
    data: { phone, code: '123456' },
  });
  const body = await session.json();
  await request.post('http://localhost:4000/api/v1/sellers/apply', {
    headers: { Authorization: `Bearer ${body.accessToken}` },
    data: { type: 'FAMILY', nameAr: 'أسرة التحقق', nameEn: `Verify ${Date.now()}` },
  });

  await login(page, '+966500000001');
  await page.goto('/admin/sellers');
  await expect(page.getByText(/توثيق البائعين|Seller verification/)).toBeVisible();
  await page
    .getByRole('button', { name: /اعتماد|Approve/ })
    .first()
    .click();
  await expect(page.getByText(/معتمد|Approved/).first()).toBeVisible();
});
