import { prisma } from '../src/lib/db.js';
import { createApp } from '../src/app.js';

export const app = createApp();

export async function resetDb() {
  const tables = [
    'AuditLog',
    'Invoice',
    'Shipment',
    'LedgerEntry',
    'Payout',
    'PaymentWebhookEvent',
    'Payment',
    'OrderItem',
    'SellerOrder',
    'Order',
    'CartItem',
    'Cart',
    'ProductImage',
    'ProductVariant',
    'Product',
    'StorefrontCause',
    'NgoProfile',
    'SellerDocument',
    'Storefront',
    'Seller',
    'Address',
    'RefreshToken',
    'OtpChallenge',
    'UploadGrant',
    'ImpactCause',
    'Category',
    'User',
  ];
  await prisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${tables.map((table) => `"${table}"`).join(', ')} RESTART IDENTITY CASCADE`,
  );
}

export async function login(request, phone) {
  await request.post('/api/v1/auth/otp/request').send({ phone });
  const response = await request.post('/api/v1/auth/otp/verify').send({ phone, code: '123456' });
  return response.body;
}

export async function seedCatalog() {
  const category = await prisma.category.create({
    data: { slug: 'modest-clothing', nameAr: 'أزياء', nameEn: 'Clothing' },
  });
  const cause = await prisma.impactCause.create({
    data: { slug: 'support-widows', labelAr: 'ادعم الأرامل', labelEn: 'Support Widows' },
  });

  async function makeSeller({ phone, name, type, commissionBps, slug }) {
    const user = await prisma.user.create({
      data: {
        phone,
        name,
        roles: type === 'NGO' ? ['BUYER', 'NGO'] : ['BUYER', 'SELLER'],
      },
    });
    const seller = await prisma.seller.create({
      data: {
        ownerUserId: user.id,
        type,
        verificationStatus: 'APPROVED',
        commissionBps,
        storefront: {
          create: {
            slug,
            nameAr: name,
            nameEn: name,
            status: 'LIVE',
          },
        },
      },
      include: { storefront: true },
    });
    return { user, seller };
  }

  const family = await makeSeller({
    phone: '+966511111111',
    name: 'Family One',
    type: 'FAMILY',
    commissionBps: 0,
    slug: 'family-one',
  });
  const other = await makeSeller({
    phone: '+966522222222',
    name: 'Family Two',
    type: 'FAMILY',
    commissionBps: 1200,
    slug: 'family-two',
  });

  const productA = await prisma.product.create({
    data: {
      storefrontId: family.seller.storefront.id,
      categoryId: category.id,
      causeId: cause.id,
      slug: 'abaya-one',
      titleAr: 'عباءة',
      titleEn: 'Abaya',
      descriptionAr: 'وصف',
      descriptionEn: 'Desc',
      status: 'LIVE',
      variants: {
        create: { sku: 'A-1', priceHalalas: 10000, stock: 5, isDefault: true },
      },
    },
    include: { variants: true },
  });

  const productB = await prisma.product.create({
    data: {
      storefrontId: other.seller.storefront.id,
      categoryId: category.id,
      causeId: cause.id,
      slug: 'tray-one',
      titleAr: 'صينية',
      titleEn: 'Tray',
      descriptionAr: 'وصف',
      descriptionEn: 'Desc',
      status: 'LIVE',
      variants: {
        create: { sku: 'B-1', priceHalalas: 20000, stock: 5, isDefault: true },
      },
    },
    include: { variants: true },
  });

  const admin = await prisma.user.create({
    data: { phone: '+966533333333', name: 'Admin', roles: ['ADMIN', 'BUYER'] },
  });
  const buyer = await prisma.user.create({
    data: { phone: '+966544444444', name: 'Buyer', roles: ['BUYER'] },
  });
  const address = await prisma.address.create({
    data: {
      userId: buyer.id,
      recipientName: 'Buyer',
      phone: buyer.phone,
      city: 'Riyadh',
      street: 'King Fahd',
      isDefault: true,
    },
  });

  return { category, cause, family, other, productA, productB, admin, buyer, address };
}
