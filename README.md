# Sabeel Market

**Empowering Halal Commerce with Purpose**

تمكين التجارة الحلال بهدف

Sabeel Market is an Arabic-first, halal, social-impact marketplace for Saudi Arabia. Productive families and NGOs sell through their own storefronts. Buyers can shop by impact cause, read each seller’s story, and check out once even when a cart contains items from several sellers.

This repository contains a **plain JavaScript** backend in `apps/api` and an Arabic-first Next.js website in `apps/web`.

## Overview

### Problem

Productive families and NGOs often sell modest clothing, home décor, Islamic art, and wellness goods through Instagram and WhatsApp. Buyers who want to shop with purpose have no dedicated place to find those sellers, understand their stories, or see which causes a purchase supports.

### Solution

Each family and NGO gets a storefront. Buyers browse by impact, read the seller’s story, and pay in SAR. Checkout splits one cart into per-seller orders. The platform records commission, a money ledger, and payout records. Early-adopter sellers can be set to 0% commission.

The Year 1 pilot is planned for Medina, Makkah, and Riyadh.

## What is implemented

### Backend MVP

- Phone OTP login with JWT access + refresh tokens
- Roles: buyer, seller, NGO, admin
- Seller applications and admin verification
- Storefronts, bilingual products, variants, images, and impact causes
- Product listing with search, filters, and pagination (Postgres now; Meilisearch seam later)
- Cart for signed-in buyers and guest tokens
- Multi-seller checkout, order split, commission, VAT snapshot, and ledger entries
- Payment provider interface with a mock adapter and a Moyasar sandbox-ready adapter
- Signed/mock webhook handling with signature checks and idempotency
- Mock shipping labels per seller order
- Local signed-upload flow for product and document files
- Admin moderation, orders, payout runs, and audit log
- OpenAPI docs at `/docs`
- Seed data with bilingual catalog content and product photography

### Website MVP

- Arabic-first Next.js storefront with English/LTR toggle
- Home, catalog, product, storefront, cart, checkout, orders, and OTP login
- Seller apply flow, dashboard, and product create/edit with image upload
- Admin seller verification, product moderation, orders, and payouts

### Still stubbed or later

- Real SMS (Unifonic adapter is present; console provider is the default)
- Live Moyasar keys, sub-merchant KYC, and production webhooks
- Torod / OTO shipping APIs
- WhatsApp Business notifications
- ZATCA Phase 2 e-invoicing (invoice records are stored as drafts/issued locally)
- Barakah Box subscriptions and NGO SaaS billing
- Buyer website, seller dashboard, and admin UI

## Business model

| Source               | Detail                                                                                                                                       |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Commission           | Configurable per seller in basis points (1000 = 10%). Seed uses 0% for one early-adopter family, 10% for the NGO, and 12% for another family |
| Barakah Box          | Later                                                                                                                                        |
| NGO SaaS dashboard   | Later                                                                                                                                        |
| Sponsored placements | Later                                                                                                                                        |

Money is stored as integer **halalas** (1 SAR = 100 halalas). Catalog prices are VAT-inclusive. VAT is 15%.

## Tech stack

| Layer          | Choice                                                                                                     |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| Language       | Plain JavaScript (ES modules), no TypeScript                                                               |
| Runtime        | Node.js 20+                                                                                                |
| API            | Express REST                                                                                               |
| Database       | PostgreSQL + Prisma                                                                                        |
| Validation     | Zod                                                                                                        |
| Auth           | Phone OTP, JWT access tokens, hashed refresh tokens                                                        |
| Jobs           | BullMQ + Redis when `REDIS_URL` is set; otherwise jobs are skipped and request-path side effects still run |
| Docs           | OpenAPI + Swagger UI at `/docs`                                                                            |
| Local services | Docker Compose for Postgres and Redis                                                                      |
| Website        | Next.js App Router in JavaScript                                                                           |
| Tests          | Vitest + Supertest for the API, Playwright for key website flows                                           |

## Architecture

One API serves the buyer site, seller tools, and admin screens.

```text
apps/
  api/          Express API, Prisma schema, seed, worker, tests
  web/          Next.js website: buyer, seller, and admin
packages/       Shared packages can be added later
```

```mermaid
flowchart TB
  web["Future web app"]
  api["Express API"]
  worker["BullMQ worker"]
  db[("PostgreSQL")]
  redis[("Redis")]
  pay["Moyasar or mock"]
  sms["SMS OTP"]
  files["Local or S3 uploads"]

  web --> api
  api --> db
  api --> redis
  api --> pay
  api --> sms
  api --> files
  redis --> worker
```

## Getting started

### 1. Install Node.js 20+ and start Postgres + Redis

```bash
git clone https://github.com/Omda-Si/Sabeel_market.git
cd Sabeel_market
docker compose up -d
```

If Docker is unavailable, run PostgreSQL and Redis locally and point `DATABASE_URL` / `REDIS_URL` at them.

### 2. Configure the API

```bash
cp .env.example apps/api/.env
```

Edit `apps/api/.env`. For local development you can use:

```bash
NODE_ENV=development
PORT=4000
CORS_ORIGIN=http://localhost:3000,http://127.0.0.1:3000
DATABASE_URL=postgresql://sabeel:sabeel@127.0.0.1:5432/sabeel
REDIS_URL=redis://127.0.0.1:6379
JWT_ACCESS_SECRET=dev-access-secret-change-me
JWT_REFRESH_SECRET=dev-refresh-secret-change-me
OTP_DEV_CODE=123456
SMS_PROVIDER=console
PAYMENT_PROVIDER=mock
SHIPPING_PROVIDER=mock
STORAGE_PROVIDER=local
MOYASAR_WEBHOOK_SECRET=dev-webhook-secret
```

`OTP_DEV_CODE` is for local use only. The console SMS provider also prints the OTP in API logs.

### 3. Install, migrate, seed, run

```bash
npm install
npm run db:generate
npm run db:migrate
npm run db:seed
cp apps/web/.env.example apps/web/.env.local
npm run dev
```

`npm run dev` starts the API and the website together.

- Website: [http://localhost:3000](http://localhost:3000)
- API: [http://localhost:4000](http://localhost:4000)
- Docs: [http://localhost:4000/docs](http://localhost:4000/docs)

Optional worker:

```bash
npm run worker
```

### Seed accounts

Use OTP `123456` when `OTP_DEV_CODE=123456`.

| Role                           | Phone           |
| ------------------------------ | --------------- |
| Admin                          | `+966500000001` |
| Buyer                          | `+966500000002` |
| Family seller (0% commission)  | `+966500000003` |
| NGO seller                     | `+966500000004` |
| Family seller (12% commission) | `+966500000005` |

## Main endpoints

Base path: `/api/v1`

| Method                | Path                           | Auth                               | Purpose                           |
| --------------------- | ------------------------------ | ---------------------------------- | --------------------------------- |
| POST                  | `/auth/otp/request`            | Public                             | Send login OTP                    |
| POST                  | `/auth/otp/verify`             | Public                             | Verify OTP, return tokens         |
| POST                  | `/auth/refresh`                | Public                             | Rotate refresh token              |
| GET                   | `/auth/me`                     | Bearer                             | Current user                      |
| GET                   | `/categories`                  | Public                             | Category tree                     |
| GET                   | `/causes`                      | Public                             | Impact causes                     |
| GET                   | `/products`                    | Public                             | Search/filter live products       |
| GET                   | `/products/:idOrSlug`          | Public                             | Product detail                    |
| GET                   | `/storefronts/:slug`           | Public                             | Storefront + live products        |
| GET/POST/PATCH/DELETE | `/cart`                        | Optional bearer or `X-Guest-Token` | Cart                              |
| POST                  | `/checkout`                    | Buyer                              | Split order + payment session     |
| GET                   | `/orders`                      | Buyer                              | Buyer orders                      |
| POST                  | `/sellers/apply`               | Buyer                              | Apply as family or NGO            |
| GET                   | `/sellers/me`                  | Seller                             | Seller profile                    |
| GET                   | `/sellers/me/orders`           | Seller                             | Seller orders                     |
| GET                   | `/sellers/me/earnings`         | Seller                             | Ledger and payouts                |
| GET/POST              | `/seller/products`             | Seller                             | List/create products              |
| PATCH                 | `/seller/products/:id`         | Seller                             | Update own product                |
| POST                  | `/seller/products/:id/submit`  | Seller                             | Submit for moderation             |
| POST                  | `/uploads/sign`                | Bearer                             | Signed upload target              |
| POST                  | `/payments/webhooks/moyasar`   | Provider                           | Payment webhook                   |
| POST                  | `/payments/mock/complete`      | Dev                                | Mark a mock payment paid          |
| GET                   | `/admin/sellers`               | Admin                              | Verification queue                |
| POST                  | `/admin/sellers/:id/verify`    | Admin                              | Approve/reject/suspend            |
| POST                  | `/admin/products/:id/moderate` | Admin                              | Approve/reject product            |
| POST                  | `/admin/payouts/run`           | Admin                              | Create payout records from ledger |

Example login:

```bash
curl -X POST http://localhost:4000/api/v1/auth/otp/request \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+966500000002"}'

curl -X POST http://localhost:4000/api/v1/auth/otp/verify \
  -H 'Content-Type: application/json' \
  -d '{"phone":"+966500000002","code":"123456"}'
```

## Tests and lint

Create a test database, then:

```bash
# example
createdb sabeel_test
DATABASE_URL=postgresql://sabeel:sabeel@127.0.0.1:5432/sabeel_test npm run db:migrate:deploy
DATABASE_URL=postgresql://sabeel:sabeel@127.0.0.1:5432/sabeel_test npm test
npm run smoke
npm run lint
npx playwright install chromium
npm run test:e2e
```

CI runs lint, API tests, and Playwright flows against a Postgres service.

## Environment variables

Copy `.env.example`. Names only are committed. Use separate secrets for local, staging, and production.

| Name                      | Purpose                              |
| ------------------------- | ------------------------------------ |
| `DATABASE_URL`            | PostgreSQL connection                |
| `REDIS_URL`               | Redis for BullMQ                     |
| `JWT_ACCESS_SECRET`       | Access-token signing                 |
| `JWT_REFRESH_SECRET`      | Refresh-token signing                |
| `OTP_DEV_CODE`            | Optional fixed OTP in non-production |
| `SMS_PROVIDER`            | `console` or `unifonic`              |
| `SMS_API_KEY`             | SMS provider credential              |
| `PAYMENT_PROVIDER`        | `mock` or `moyasar`                  |
| `MOYASAR_SECRET_KEY`      | Moyasar secret                       |
| `MOYASAR_PUBLISHABLE_KEY` | Moyasar publishable key              |
| `MOYASAR_WEBHOOK_SECRET`  | Webhook verification secret          |
| `SHIPPING_PROVIDER`       | `mock` until Torod/OTO is configured |
| `STORAGE_PROVIDER`        | `local` in development               |
| `DEFAULT_COMMISSION_BPS`  | Default seller commission            |
| `VAT_BPS`                 | VAT in basis points (`1500` = 15%)   |

## Roadmap

### Phase 0 · Foundations

- [ ] Seller and NGO discovery before the full build
- [ ] Manual pilot to test demand
- [x] Monorepo-friendly layout, CI, and local services
- [ ] Payment gateway and shipping aggregator sandboxes with real credentials

### MVP

- [x] Arabic-first buyer web with RTL and categories
- [x] Phone OTP login
- [x] Seller onboarding and admin verification
- [x] Storefronts for families and NGOs
- [x] Products, variants, images, and seller stories
- [x] Shop by Impact filters
- [x] Cart, multi-seller checkout, and order split
- [x] Payment checkout records (mock + Moyasar adapter)
- [x] Shipping labels through a mock aggregator
- [x] Seller orders and earnings API
- [x] Admin tools for moderation, orders, and payouts
- [x] Postgres search, with a seam for Meilisearch

### Next

Connect live Moyasar, shipping, SMS, and WhatsApp credentials, then continue the pilot.

## License

TBD. This repository does not include a `LICENSE` file yet.
