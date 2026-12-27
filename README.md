# Sabeel Market

**Empowering Halal Commerce with Purpose**

تمكين التجارة الحلال بهدف

Sabeel Market is a planned halal, social-impact e-commerce marketplace for Saudi Arabia. This repository is the home for the platform. Application code has not been added yet; the stack, architecture, and roadmap below describe the intended build.

## Overview

### Problem

Productive families and NGOs in Saudi Arabia often sell modest clothing, home décor, Islamic art, and wellness goods through informal channels such as Instagram and WhatsApp. Buyers who want to shop with purpose have no dedicated place to find those sellers, understand their stories, or see which causes a purchase supports.

### Solution

Sabeel Market will give each family and NGO its own storefront on an Arabic-first marketplace. Buyers will browse by impact, read the seller’s story on the product page, and check out in one cart even when items come from several sellers. Sellers will onboard by phone or WhatsApp, list products from a phone, and manage orders and earnings from a simple dashboard.

The Year 1 pilot is planned for Medina, Makkah, and Riyadh.

## Key features

These features are **planned**. None are implemented in this repository yet.

### Buyers

- Arabic-first browsing with right-to-left layout, and English as a second language
- Category browsing for modest clothing, home décor, Islamic art, and wellness
- **Shop by Impact** filters, such as “Shop to Support Widows”
- Story-based product pages that introduce the seller
- Phone OTP login, cart, multi-seller checkout, and order tracking
- Payment with mada, Apple Pay, and cards

### Sellers

- Dedicated storefronts for productive families and NGOs
- Onboarding by phone or WhatsApp
- Product listing from a phone, including variants, images, and a seller story
- Seller dashboard for orders and earnings

### NGOs and admin

- NGO storefronts with cause tags and impact reporting
- Admin tools for seller verification, product moderation, orders, payouts, and disputes

### Later product lines

- **Barakah Box**, a monthly subscription box
- NGO SaaS dashboard
- Sponsored placements and paid seller upgrades

## Business model

Planned revenue sources:

| Source | Detail |
| --- | --- |
| Commission | 10–12% on marketplace sales |
| Barakah Box | Monthly subscription |
| NGO SaaS dashboard | SAR 150–300 per month |
| Sponsored placements | Paid visibility for products or storefronts |
| Seller upgrades | Paid tools and placement for sellers |

Early adopters in the pilot are planned to start at 0% commission.

## Tech stack

The recommended stack below is **planned**. This repository does not yet contain application code, package manifests, or local services.

| Layer | Planned choice |
| --- | --- |
| Monorepo | pnpm workspaces with Turborepo |
| Buyer web, seller web, and admin | Next.js (App Router), Arabic default with RTL |
| Seller experience | Mobile-first Next.js web app (installable PWA), plus WhatsApp |
| Backend | NestJS with REST and OpenAPI docs |
| Database | PostgreSQL with Prisma |
| Cache and jobs | Redis with BullMQ |
| Search | Meilisearch, with Arabic text handling |
| Files | S3-compatible object storage and a CDN |
| Auth | Phone OTP, short-lived JWT plus refresh tokens, roles for buyer, seller, NGO, and admin |
| Mobile apps | Expo (React Native), after the pilot |
| Hosting | Containers in a Saudi cloud region |

## Architecture

One API is intended to serve every client. Slow or retry-prone work — invoice submission, payouts, WhatsApp and SMS messages, and search indexing — belongs in background jobs so checkout stays fast.

```mermaid
flowchart TB
  buyer["Buyer web · Next.js, RTL"]
  seller["Seller web / PWA"]
  admin["Admin panel"]
  wa["WhatsApp Business"]
  api["NestJS API"]
  jobs["Worker · BullMQ"]
  db[("PostgreSQL")]
  redis[("Redis")]
  search["Meilisearch"]
  files["Object storage + CDN"]
  pay["Moyasar"]
  ship["Shipping aggregator"]
  zatca["ZATCA Fatoora"]
  sms["SMS OTP"]

  buyer --> api
  seller --> api
  admin --> api
  wa -->|webhooks| api
  api --> db
  api --> redis
  api --> search
  api --> files
  api --> pay
  api --> sms
  redis --> jobs
  jobs --> ship
  jobs --> zatca
  jobs -->|notifications| wa
```

### Core data model

Planned entities include users, addresses, sellers, storefronts, NGOs, impact causes, categories, products and variants, carts, orders split per seller, payments, payouts, a money ledger, shipments, Barakah Box subscriptions, reviews, invoices, and an admin audit log.

Design notes for the planned model:

- Store money as integers in halalas (1 SAR = 100 halalas).
- Split every checkout into one seller order per seller, because each seller ships and is paid separately.
- Keep a ledger so each amount can be traced from payment to payout.

### Planned integrations

| Area | Planned integration |
| --- | --- |
| Payments | Moyasar for mada, Apple Pay, cards, and marketplace splits |
| Shipping | One aggregator (Torod or OTO) covering couriers such as SMSA, Aramex, SPL, and J&T |
| Addresses | SPL National Address lookup |
| Messaging | WhatsApp Business for seller onboarding and order updates; SMS OTP for login |
| Compliance | ZATCA e-invoicing and PDPL privacy work on the roadmap |

Buy-now-pay-later options such as Tabby and Tamara, STC Pay, native apps, and the NGO SaaS dashboard are planned for after the pilot.

## Monorepo structure

**Planned.** These directories do not exist in the repository yet.

```text
sabeel/
  apps/
    web/        Next.js: buyer site, seller dashboard, admin
    mobile/     Expo app (later)
    api/        NestJS API
    worker/     BullMQ jobs: invoices, payouts, messages
  packages/
    db/         Prisma schema, migrations, seed
    ui/         Shared components, RTL styles, brand tokens
    contracts/  Zod schemas and API types shared by all apps
    config/     ESLint, TypeScript, Tailwind config
  turbo.json
  pnpm-workspace.yaml
```

## Getting started

This repository currently contains only this README. There is no installable application, lockfile, or local development stack yet.

When the monorepo is scaffolded, local development is expected to use:

1. Node.js and pnpm
2. Docker for PostgreSQL, Redis, and Meilisearch
3. Workspace scripts for the web app, API, and worker

Until that code lands, clone the repository and follow this README for product and architecture context:

```bash
git clone https://github.com/Omda-Si/Sabeel_market.git
cd Sabeel_market
```

## Environment variables

No environment files or secrets are used yet. When services are added, configuration is expected to use names such as the following. Store values outside git, and use a separate set of secrets for local, staging, and production.

| Name | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection |
| `REDIS_URL` | Redis connection for cache and BullMQ |
| `MEILI_HOST` | Meilisearch URL |
| `MEILI_MASTER_KEY` | Meilisearch master key |
| `JWT_ACCESS_SECRET` | Access-token signing |
| `JWT_REFRESH_SECRET` | Refresh-token signing |
| `S3_ENDPOINT` | Object storage endpoint |
| `S3_BUCKET` | Object storage bucket |
| `S3_ACCESS_KEY_ID` | Object storage access key |
| `S3_SECRET_ACCESS_KEY` | Object storage secret |
| `MOYASAR_SECRET_KEY` | Payment gateway secret |
| `MOYASAR_PUBLISHABLE_KEY` | Payment gateway publishable key |
| `MOYASAR_WEBHOOK_SECRET` | Payment webhook verification |
| `SHIPPING_API_KEY` | Shipping aggregator credential |
| `WHATSAPP_TOKEN` | WhatsApp Business API token |
| `WHATSAPP_PHONE_NUMBER_ID` | WhatsApp sender number id |
| `SMS_API_KEY` | SMS OTP provider credential |
| `ZATCA_API_KEY` | E-invoicing provider credential |

## Roadmap

Checkboxes stay open until the corresponding work lands in this repository.

### Phase 0 · Foundations

- [ ] Seller and NGO discovery before the full build
- [ ] Manual pilot to test demand
- [ ] Monorepo, CI, and local Docker services
- [ ] Payment gateway and shipping aggregator sandboxes

### MVP

- [ ] Arabic-first buyer web with RTL and categories
- [ ] Phone OTP login
- [ ] Seller onboarding and admin verification
- [ ] Storefronts for families and NGOs
- [ ] Products, variants, images, and seller stories
- [ ] Shop by Impact filters
- [ ] Cart, multi-seller checkout, and order split
- [ ] Moyasar checkout and split records
- [ ] Shipping labels through an aggregator
- [ ] Seller dashboard for orders and earnings
- [ ] Admin tools for moderation, orders, and payouts
- [ ] Arabic search

### Pilot · Medina, Makkah, Riyadh

- [ ] WhatsApp seller onboarding and alerts
- [ ] Reviews
- [ ] Wishlist and gift packaging
- [ ] ZATCA e-invoicing integration when required
- [ ] PDPL privacy practices: Arabic privacy notice, consent records, and data requests

### After the pilot

- [ ] Barakah Box subscriptions
- [ ] STC Pay, Tabby, and Tamara
- [ ] Native Expo apps
- [ ] Seller training content

### Year 2 and later

- [ ] NGO SaaS dashboard and billing
- [ ] Sponsored placements and seller upgrades
- [ ] B2B gifting portal, NGO API, and GCC readiness

## Engineering practices

Planned practices for the build:

- GitHub Actions for lint, type-check, tests, and build on every pull request
- Unit tests for money, commission, and order-split logic
- Integration tests for checkout, payment webhooks, and refunds
- End-to-end tests in Arabic RTL
- Verified, idempotent payment webhooks; amounts are never trusted from the client
- Rate-limited OTP requests, role checks on every endpoint, and encrypted seller documents
- Error monitoring, backups, and alerts on failed jobs and payouts

## Contributing

The project is at the documentation and planning stage. Contributions that match the planned architecture are welcome once application scaffolding begins.

1. Open an issue describing the change.
2. Create a branch from `main`.
3. Keep planned work clearly labeled until the related code exists.
4. Open a pull request with a short summary of the change.

Please do not commit secrets, credentials, or personal data.

## License

TBD. This repository does not include a `LICENSE` file yet.
