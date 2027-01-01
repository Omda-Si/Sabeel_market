import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function upsertUser({ phone, name, roles }) {
  return prisma.user.upsert({
    where: { phone },
    update: { name, roles },
    create: { phone, name, locale: 'ar', roles },
  });
}

async function main() {
  const causes = [
    { slug: 'support-widows', labelAr: 'ادعم الأرامل', labelEn: 'Support Widows' },
    {
      slug: 'support-disability',
      labelAr: 'ادعم برامج الإعاقة',
      labelEn: 'Support Disability Programs',
    },
    { slug: 'support-orphans', labelAr: 'ادعم الأيتام', labelEn: 'Support Orphans' },
    { slug: 'support-education', labelAr: 'ادعم التعليم', labelEn: 'Support Education' },
  ];
  for (const cause of causes) {
    await prisma.impactCause.upsert({
      where: { slug: cause.slug },
      update: cause,
      create: cause,
    });
  }

  const categories = [
    { slug: 'modest-clothing', nameAr: 'أزياء محتشمة', nameEn: 'Modest clothing', sortOrder: 1 },
    { slug: 'home-decor', nameAr: 'ديكور المنزل', nameEn: 'Home décor', sortOrder: 2 },
    { slug: 'islamic-art', nameAr: 'فن إسلامي', nameEn: 'Islamic art', sortOrder: 3 },
    { slug: 'wellness', nameAr: 'عناية وعافية', nameEn: 'Wellness', sortOrder: 4 },
  ];
  for (const category of categories) {
    await prisma.category.upsert({
      where: { slug: category.slug },
      update: category,
      create: category,
    });
  }

  const causeBySlug = Object.fromEntries(
    (await prisma.impactCause.findMany()).map((cause) => [cause.slug, cause]),
  );
  const categoryBySlug = Object.fromEntries(
    (await prisma.category.findMany()).map((category) => [category.slug, category]),
  );

  const hosted = Boolean(process.env.CURSOR_APP_ID);
  await upsertUser({
    phone: '+966500000001',
    name: 'مشرف سبيل',
    roles: hosted ? ['BUYER'] : ['ADMIN', 'BUYER'],
  });
  const buyer = await upsertUser({
    phone: '+966500000002',
    name: hosted ? 'Shared demo buyer' : 'نورة المشتري',
    roles: ['BUYER'],
  });
  const familyUser = await upsertUser({
    phone: '+966500000003',
    name: 'أم عبدالله',
    roles: ['BUYER', 'SELLER'],
  });
  const ngoUser = await upsertUser({
    phone: '+966500000004',
    name: 'جمعية سند',
    roles: ['BUYER', 'NGO'],
  });
  const familyUser2 = await upsertUser({
    phone: '+966500000005',
    name: 'أسرة الهدى',
    roles: ['BUYER', 'SELLER'],
  });

  await prisma.address.upsert({
    where: { id: 'seed-buyer-address' },
    update: {},
    create: {
      id: 'seed-buyer-address',
      userId: buyer.id,
      recipientName: 'نورة المشتري',
      phone: buyer.phone,
      nationalAddress: 'RRRD2929',
      city: 'الرياض',
      district: 'العليا',
      street: 'طريق الملك فهد',
      building: '12',
      isDefault: true,
    },
  });

  async function ensureSeller({ user, type, commissionBps, store, ngo, causeSlugs, products }) {
    const seller = await prisma.seller.upsert({
      where: { ownerUserId: user.id },
      update: {
        verificationStatus: 'APPROVED',
        commissionBps,
        type,
      },
      create: {
        ownerUserId: user.id,
        type,
        verificationStatus: 'APPROVED',
        commissionBps,
        payoutIban: 'SA0380000000608010167519',
        vatStatus: 'UNREGISTERED',
        storefront: {
          create: {
            slug: store.slug,
            nameAr: store.nameAr,
            nameEn: store.nameEn,
            storyAr: store.storyAr,
            storyEn: store.storyEn,
            status: 'LIVE',
          },
        },
        ngoProfile: ngo ? { create: { registrationNumber: ngo } } : undefined,
      },
      include: { storefront: true },
    });

    const storefront =
      seller.storefront ||
      (await prisma.storefront.upsert({
        where: { sellerId: seller.id },
        update: { status: 'LIVE', ...store },
        create: { sellerId: seller.id, status: 'LIVE', ...store },
      }));

    for (const slug of causeSlugs) {
      await prisma.storefrontCause.upsert({
        where: {
          storefrontId_causeId: { storefrontId: storefront.id, causeId: causeBySlug[slug].id },
        },
        update: {},
        create: { storefrontId: storefront.id, causeId: causeBySlug[slug].id },
      });
    }

    for (const product of products) {
      const saved = await prisma.product.upsert({
        where: { slug: product.slug },
        update: {
          status: 'LIVE',
          titleAr: product.titleAr,
          titleEn: product.titleEn,
        },
        create: {
          storefrontId: storefront.id,
          categoryId: categoryBySlug[product.category].id,
          causeId: causeBySlug[product.cause].id,
          slug: product.slug,
          titleAr: product.titleAr,
          titleEn: product.titleEn,
          descriptionAr: product.descriptionAr,
          descriptionEn: product.descriptionEn,
          storyAr: product.storyAr,
          storyEn: product.storyEn,
          status: 'LIVE',
        },
      });

      const existingVariant = await prisma.productVariant.findUnique({
        where: { sku: product.sku },
      });
      if (!existingVariant) {
        await prisma.productVariant.create({
          data: {
            productId: saved.id,
            sku: product.sku,
            options: product.options || {},
            priceHalalas: product.priceHalalas,
            stock: product.stock,
            isDefault: true,
          },
        });
      } else {
        await prisma.productVariant.update({
          where: { sku: product.sku },
          data: { stock: product.stock, priceHalalas: product.priceHalalas },
        });
      }

      if (product.image) {
        const existingImage = await prisma.productImage.findFirst({
          where: { productId: saved.id },
        });
        if (!existingImage) {
          await prisma.productImage.create({
            data: {
              productId: saved.id,
              storageKey: product.image,
              altAr: product.titleAr,
              altEn: product.titleEn,
              sortOrder: 0,
            },
          });
        } else {
          await prisma.productImage.update({
            where: { id: existingImage.id },
            data: { storageKey: product.image },
          });
        }
      }
    }
  }

  await ensureSeller({
    user: familyUser,
    type: 'FAMILY',
    commissionBps: 0,
    causeSlugs: ['support-widows'],
    store: {
      slug: 'umm-abdullah-atelier',
      nameAr: 'مشغل أم عبدالله',
      nameEn: 'Umm Abdullah Atelier',
      storyAr: 'أسرة منتجة من المدينة تصمم عباءات محتشمة وتدعم الأرامل في الحي.',
      storyEn: 'A Madinah productive family sewing modest abayas and supporting widows nearby.',
    },
    products: [
      {
        slug: 'madinah-linen-abaya',
        category: 'modest-clothing',
        cause: 'support-widows',
        sku: 'FAM-ABAYA-001',
        titleAr: 'عباءة كتان مدينية',
        titleEn: 'Madinah linen abaya',
        descriptionAr: 'عباءة يومية خفيفة بقصة واسعة وأكمام مريحة.',
        descriptionEn: 'A light everyday abaya with a wide cut and comfortable sleeves.',
        storyAr: 'كل قطعة تُخاط في المنزل بعد صلاة العصر.',
        storyEn: 'Each piece is sewn at home after Asr prayer.',
        priceHalalas: 28900,
        stock: 12,
        options: { color: 'black', size: 'M' },
        image: '/media/abaya.jpg',
      },
      {
        slug: 'embroidered-prayer-set',
        category: 'modest-clothing',
        cause: 'support-widows',
        sku: 'FAM-PRAY-001',
        titleAr: 'طقم صلاة مطرز',
        titleEn: 'Embroidered prayer set',
        descriptionAr: 'طقم صلاة قطني مطرز يدوياً.',
        descriptionEn: 'A cotton prayer set with hand embroidery.',
        storyAr: 'التطريز تعلمته أم عبدالله من والدتها.',
        storyEn: 'Umm Abdullah learned the embroidery from her mother.',
        priceHalalas: 15900,
        stock: 20,
        image: '/media/prayer.jpg',
      },
      {
        slug: 'madinah-embroidered-abaya',
        category: 'modest-clothing',
        cause: 'support-widows',
        sku: 'FAM-ABAYA-002',
        titleAr: 'عباءة مطرزة بأكمام واسعة',
        titleEn: 'Wide-sleeve embroidered abaya',
        descriptionAr: 'عباءة سوداء بتطريز هادئ على الأكمام، مناسبة للزيارات.',
        descriptionEn: 'A black abaya with quiet sleeve embroidery, made for visits.',
        storyAr: 'كل تطريزة تُنجز على مهل بعد انتهاء أعمال البيت.',
        storyEn: 'Each embroidered line is finished slowly after the day’s housework.',
        priceHalalas: 34900,
        stock: 9,
        options: { color: 'black', size: 'L' },
        image: '/media/abaya.jpg',
      },
    ],
  });

  await ensureSeller({
    user: familyUser2,
    type: 'FAMILY',
    commissionBps: 1200,
    causeSlugs: ['support-education'],
    store: {
      slug: 'al-huda-home',
      nameAr: 'بيت الهدى',
      nameEn: 'Al Huda Home',
      storyAr: 'أسرة في مكة تصنع قطعاً خشبية للبيت وتدعم حلقات تعليم الأطفال.',
      storyEn: 'A Makkah family making wooden home pieces and supporting children’s study circles.',
    },
    products: [
      {
        slug: 'olive-wood-tray',
        category: 'home-decor',
        cause: 'support-education',
        sku: 'FAM-TRAY-001',
        titleAr: 'صينية خشب الزيتون',
        titleEn: 'Olive wood serving tray',
        descriptionAr: 'صينية مصقولة يدوياً لتقديم القهوة والتمر.',
        descriptionEn: 'A hand-polished tray for serving coffee and dates.',
        storyAr: 'الخشب يُشترى من ورش محلية صغيرة.',
        storyEn: 'The wood is sourced from small local workshops.',
        priceHalalas: 17500,
        stock: 8,
        image: '/media/tray.jpg',
      },
      {
        slug: 'makkah-date-gift-box',
        category: 'home-decor',
        cause: 'support-education',
        sku: 'FAM-DATE-001',
        titleAr: 'صندوق تمر هدية',
        titleEn: 'Date gift box',
        descriptionAr: 'صندوق تمور فاخر بتغليف دافئ للضيافة والهدايا.',
        descriptionEn: 'A gift box of dates in warm wrapping for hospitality and giving.',
        storyAr: 'التعبئة تتم يدوياً في بيت الأسرة قبل كل موسم.',
        storyEn: 'The family packs each box by hand before every season.',
        priceHalalas: 8900,
        stock: 40,
        image: '/media/dates.jpg',
      },
      {
        slug: 'najdi-home-majlis-set',
        category: 'home-decor',
        cause: 'support-education',
        sku: 'FAM-HOME-001',
        titleAr: 'ركن مجلس بيتي',
        titleEn: 'Home majlis corner set',
        descriptionAr: 'قطع ديكور دافئة للمجلس: فانوس، وفخار، ومنسوجات.',
        descriptionEn: 'Warm majlis pieces: a lantern, pottery, and woven textiles.',
        storyAr: 'الألوان مستوحاة من بيوت نجد القديمة.',
        storyEn: 'The palette is drawn from older Najdi homes.',
        priceHalalas: 21900,
        stock: 7,
        image: '/media/decor.jpg',
      },
    ],
  });

  await ensureSeller({
    user: ngoUser,
    type: 'NGO',
    commissionBps: 1000,
    ngo: 'NGO-SA-1044',
    causeSlugs: ['support-disability'],
    store: {
      slug: 'sanad-collective',
      nameAr: 'سند للعمل الخيري',
      nameEn: 'Sanad Collective',
      storyAr: 'جمعية تشرك مستفيدين من برامج الإعاقة في إنتاج هدايا فنية.',
      storyEn: 'An NGO that involves disability-program participants in making art gifts.',
    },
    products: [
      {
        slug: 'sanad-calligraphy-print',
        category: 'islamic-art',
        cause: 'support-disability',
        sku: 'NGO-ART-001',
        titleAr: 'طباعة خط البسملة',
        titleEn: 'Basmala calligraphy print',
        descriptionAr: 'طباعة فنية محدودة بإطار بسيط، من إنتاج ورشة الجمعية.',
        descriptionEn: 'A limited art print of the Basmala, produced in the NGO workshop.',
        storyAr: 'ريع المبيعات يدعم جلسات التأهيل والفن للمستفيدين.',
        storyEn: 'Sales support rehabilitation and art sessions for participants.',
        priceHalalas: 9900,
        stock: 30,
        image: '/media/calligraphy.jpg',
      },
      {
        slug: 'sanad-scented-oil',
        category: 'wellness',
        cause: 'support-disability',
        sku: 'NGO-WELL-001',
        titleAr: 'زيت عطري بالورد',
        titleEn: 'Rose wellness oil',
        descriptionAr: 'زيت عطري خفيف برائحة الورد للاستخدام المنزلي.',
        descriptionEn: 'A light rose-scented oil for home use.',
        storyAr: 'التعبئة تتم في بيئة عمل دامجة.',
        storyEn: 'Bottling happens in an inclusive workshop.',
        priceHalalas: 6500,
        stock: 25,
        image: '/media/wellness.jpg',
      },
      {
        slug: 'sanad-oud-incense',
        category: 'wellness',
        cause: 'support-disability',
        sku: 'NGO-OUD-001',
        titleAr: 'عود وبخور منزلي',
        titleEn: 'Home oud and incense',
        descriptionAr: 'خلطة عود هادئة مع مبخرة صغيرة للاستخدام اليومي.',
        descriptionEn: 'A quiet oud blend with a small burner for daily use.',
        storyAr: 'التعبئة والتغليف يتمّان في ورشة دامجة.',
        storyEn: 'Filling and packing happen in an inclusive workshop.',
        priceHalalas: 12900,
        stock: 18,
        image: '/media/oud.jpg',
      },
    ],
  });

  console.log('Seed complete.');
  if (hosted) {
    console.log('Hosted demo buyer only: +966500000002 (OTP_DEV_CODE when DEMO_ACCOUNTS_ENABLED)');
  } else {
    console.log('Dev login phones (OTP 123456 when OTP_DEV_CODE is set):');
    console.log('  admin  +966500000001');
    console.log('  buyer  +966500000002');
    console.log('  family +966500000003');
    console.log('  ngo    +966500000004');
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
