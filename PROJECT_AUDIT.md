# Shopify Lander — Repository Audit & Phase 1 Implementation

**Source reviewed:** `shopify-lander-main` ZIP supplied on December 5, 2026  
**Implementation status:** Phase 0 audit completed; a first security/data-integrity slice of Phase 1 implemented. This is not yet the complete Shopify visual-builder SaaS described in the product brief.

## 1. Executive assessment

The repository is an early single-store headless landing-page builder. It has a working architectural starting point (Next.js App Router, React, Puck, PostgreSQL/Drizzle and Shopify Storefront API), plus initial page composition, page persistence, Brand Kit and reusable-section functionality.

It is not yet a complete Elementor-style theme builder or a multi-tenant Shopify SaaS. The largest foundational gaps are real merchant authentication, Shopify app installation/OAuth, tenant-owned store credentials, enforceable organization/store permissions, reliable database migrations, and a complete component/template architecture.

## 2. Verified baseline

### Existing technology

- Next.js 16.5.0 and React 19.3.1
- TypeScript and Tailwind CSS 4
- Puck `@measured/puck` 0.20.x
- PostgreSQL, `pg` and Drizzle ORM
- Shopify Storefront GraphQL API

### Existing functionality found in source

- Puck editor route and published-page renderer
- Page creation using four starter template definitions
- Draft/published page data and database revision records
- Global Brand Kit persistence
- Reusable section persistence
- Product list query and product/variant selection in the Buy Box
- Cart creation and Shopify checkout URL redirect
- Basic SEO metadata, Open Graph values, GA4 and Meta Pixel hooks
- Initial desktop/mobile visibility controls and a limited set of style fields

### Important implementation gaps found

- `src/puck/config.tsx` registers only five Puck component types: `SectionBlock`, `ColumnBlock`, `HeroBlock`, `TextBlock` and `ButtonBlock`.
- Several existing block components/widgets are not registered in that configuration.
- The provided starter templates contain component names such as `CountdownBanner`, `Hero`, `Section`, `BuyBox`, `Testimonials`, `FAQ`, `IconBox` and `ColumnBox`. Those names do not match the five types registered in `puckConfig`, so the template/component integration needs reconciliation before relying on those templates in production.
- Style controls are limited to visibility, color, padding, margins, border radius, max width and custom class/ID. Full typography, border, shadow, positioning, animation and per-breakpoint value controls are not implemented.
- The current component layout is not yet a general-purpose nested section/container/column builder.
- There is no complete theme builder or template assignment/condition engine for headers, footers, products, collections, blogs, cart, search and other storefront contexts.
- Shopify configuration is read from one set of environment variables. There is no Shopify app installation/OAuth flow or per-merchant encrypted credential store.
- `storeDomain` columns exist in some tables, but they are keyed from one environment variable. This is not complete tenant isolation.
- Product retrieval is limited to the requested first page (currently called with 20 products) and requests only the first 10 variants per product. Cursor pagination and full variant browsing are not implemented.
- Dynamic bindings for metafields, metaobjects, collections, article data and broader Shopify resources are not implemented as a general system.
- Cart creation and hosted checkout redirect exist, but the full cart lifecycle/customer account experience is incomplete.
- No merchant account/organization/team/role model, subscription billing, custom-domain workflow, deployment system, AI generation, marketplace or developer extension SDK exists.
- There is no checked-in Drizzle migration directory in the supplied project. The schema is present, but production-safe schema rollout/backfill still needs a migration plan.

## 3. Critical findings addressed in this pass

### Editor access and content APIs

Before this pass, dashboard/editor pages and page, Brand Kit and reusable-section write APIs did not have an editor authentication check. The public page route also exposed an edit toolbar and allowed a `?preview=1` draft preview without verifying an editor session.

Implemented:

- Added a temporary, signed, HTTP-only editor session based on `EDITOR_ACCESS_PASSWORD` and `EDITOR_SESSION_SECRET`.
- Added login/logout endpoints and a login page.
- Protected the dashboard and editor routes.
- Protected page management, Brand Kit and reusable-section APIs.
- Added same-origin checks on state-changing editor endpoints.
- Public preview now requires a valid editor session.
- Public visitors no longer receive the editor toolbar.
- The public page-data API now returns only the published snapshot; draft data and revision history are not exposed through that endpoint.
- Page save requests must explicitly state `mode: "draft"` or `mode: "publish"`.
- Added structural validation and payload limits for page data, and positive integer validation for revision IDs.

**Important limitation:** this is a temporary single-workspace password gate, not real user accounts, organizations, roles, OAuth or multi-tenant SaaS authentication. Add shared/distributed rate limiting before exposing the login endpoint publicly.

### Storage consistency and local fallback isolation

Before this pass, several database errors could fall through to local JSON fallback storage. This could create separate/stale reads or writes while appearing successful. Local page fallback files also used slug-only paths rather than store-specific paths.

Implemented:

- Configured PostgreSQL errors now surface instead of silently switching to local fallback storage.
- Local page fallback files and in-memory keys are namespaced by the configured store domain.
- When the explicitly configured legacy store reads an old unscoped file, that record is copied into its store-scoped location; deleting that page also removes its legacy file.
- Legacy unscoped JSON files are only visible when `LEGACY_FALLBACK_STORE_DOMAIN` exactly matches the store being migrated.
- Brand Kit and reusable-section database errors no longer silently fall back to separate local data.
- Reusable-section deletion now scopes the database delete by both record ID and store domain.

**Important limitation:** local filesystem fallback is for local development only; it is not a production storage strategy for serverless or multi-instance deployments. Local revision history still depends on PostgreSQL.

### Shopify Storefront API correctness

Implemented:

- Updated the default Storefront API version from `2026-01` to `2026-10`.
- Validated the configured `*.myshopify.com` domain and private Storefront token.
- Added bounds for product query size, cart quantity and Shopify ProductVariant GID format.
- Added buyer-IP forwarding for buyer-originated Storefront API calls through `SHOPIFY_BUYER_IP_HEADER`.

Production must set `SHOPIFY_BUYER_IP_HEADER` to a header that its trusted hosting proxy overwrites (for example, `x-forwarded-for` on Vercel or `cf-connecting-ip` on Cloudflare). Do not trust a client-controlled forwarding header. Production Storefront product/cart requests fail closed if this header is not configured or does not contain a valid IP.

## 4. Files added or materially updated

### Added

- `src/lib/editor-auth.ts`
- `src/lib/buyer-ip.ts`
- `src/app/api/auth/login/route.ts`
- `src/app/api/auth/logout/route.ts`
- `src/app/login/page.tsx`
- `src/app/login/LoginClient.tsx`
- `.env.example`
- `PROJECT_AUDIT.md`

### Updated

- `src/app/page.tsx`
- `src/app/editor/[slug]/page.tsx`
- `src/app/p/[slug]/page.tsx`
- `src/app/api/pages/[slug]/route.ts`
- `src/app/api/brand-kit/route.ts`
- `src/app/api/reusable-sections/route.ts`
- `src/app/api/shopify/products/route.ts`
- `src/app/api/shopify/cart/route.ts`
- `src/lib/storage.ts`
- `src/lib/brand-kit.ts`
- `src/lib/reusable-sections.ts`
- `src/lib/shopify.ts`
- `src/components/PagesHubClient.tsx`
- `README.md`
- `.gitignore`

## 5. Validation performed

- Parsed all 37 TypeScript/TSX source files with the globally available TypeScript transpiler: **0 syntax diagnostics**.
- Manually checked the protected page routes and write APIs, published-only public page-data response, explicit draft/publish request modes, store-scoped local fallback paths and Shopify request-header flow.
- Confirmed that no `.env.local`, `.env` secret file, `node_modules`, `.next` build output or `.data` user data is included in the deliverable ZIP.

### Validation not completed

`npm ci` did not finish in the execution environment, and `node_modules` is absent. Consequently:

- `npm run lint` was not run successfully.
- A dependency-aware TypeScript type-check was not possible.
- `next build` was not run successfully.
- No live Shopify connection or database integration test was possible because no credentials/database service were supplied to this execution environment.

Do not treat the syntax parse as a successful production build. Run the installation and full project checks in the development environment before deployment.

## 6. Recommended next implementation order

### Phase 1 — Finish the secure SaaS foundation

1. Replace the temporary shared password gate with merchant authentication and secure sessions.
2. Add organization, membership, store installation and role/permission tables.
3. Implement Shopify OAuth/installation for the intended app distribution model.
4. Encrypt and store per-store credentials; resolve the active store from verified membership, never an untrusted request parameter.
5. Add webhook signature verification and idempotent event processing.
6. Add Drizzle migrations and a verified migration/backfill path for existing page, revision, Brand Kit and reusable-section data.
7. Add shared rate limiting and security tests.

### Phase 2 — Complete the visual editor

1. Reconcile the existing starter-template component names with the Puck component registry.
2. Register and test the existing widget implementations.
3. Introduce a consistent nested layout/container/columns architecture.
4. Build comprehensive responsive style schemas and inspector controls.
5. Add reusable/global components, navigator improvements and robust undo/redo.

### Phase 3 — Build the full theme system

Implement global header/footer, theme templates, template assignment rules and rendering for home, product, collection, search, blog/article, cart and content pages.

### Phase 4 — Expand Shopify dynamic data and commerce

Add typed resource contexts and bindings for products, variants, collections, metafields, metaobjects, navigation, articles, markets/locales and supported customer data. Complete cart state management and customer-account integration using currently supported Shopify APIs.

### Phase 5 — Publish and deploy independent storefronts

Add published immutable snapshots, preview authorization, transactional publishing, cache invalidation, custom domains, domain verification, SSL/deployment status and rollback behavior.

### Phase 6 — Billing, AI and ecosystem

Add plan entitlements, subscriptions, usage metering, AI generation using valid component schemas, template marketplace and permissioned developer extensions.

## 7. Deployment warning

This first pass materially improves the existing prototype's editor access controls and data handling, but it is not a production-ready multi-tenant SaaS. Do not expose it as a public merchant platform until real user authentication, tenant isolation, Shopify installation/OAuth, database migrations, shared rate limiting and full production verification are complete.
