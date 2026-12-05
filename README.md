# Shopify Lander

A Next.js + Puck prototype for visually composing headless Shopify landing pages.

## Stack

- Next.js 16 App Router
- React 19 and TypeScript
- Puck visual editor
- PostgreSQL and Drizzle ORM
- Shopify Storefront GraphQL API

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env.local`.
3. Configure `DATABASE_URL` and the Shopify Storefront credentials if you want to use a connected development store.
4. Run `npm run dev`.
5. Open `http://localhost:3000`.

Editor authentication is intentionally bypassed only in local development when the editor credentials are not configured. To test the login flow locally, set both `EDITOR_ACCESS_PASSWORD` and `EDITOR_SESSION_SECRET`.

## Production editor access gate

Production deployments fail closed unless both editor secrets are configured:

- `EDITOR_ACCESS_PASSWORD`: a unique password with at least 16 characters.
- `EDITOR_SESSION_SECRET`: a random secret with at least 32 characters. Generate one with `openssl rand -base64 48`.

The editor session is stored in an HTTP-only, Secure (in production), SameSite=Strict cookie and expires after 8 hours. This is a temporary single-workspace access gate, **not** a replacement for the planned merchant account, organization, role-based access and Shopify OAuth systems. Add rate limiting at the edge or through a shared rate-limit service before exposing the login endpoint to the public internet.

## Data storage

When `DATABASE_URL` is configured, PostgreSQL is treated as the source of truth. Database failures are surfaced rather than silently switching reads or writes to local JSON files. When no database is configured, a local development fallback is used under `.data/`, isolated by the configured store domain. Local filesystem fallback is not suitable for production or serverless multi-instance deployments. Older unscoped page files can only be read when `LEGACY_FALLBACK_STORE_DOMAIN` exactly matches the store being migrated; this opt-in prevents ambiguous legacy files from appearing in multiple stores.

## Current scope and limitations

This repository is an early single-store headless page and theme-layout builder, not yet a complete multi-tenant Shopify SaaS. It includes global Header/Footer layouts and Product, Collection, Blog, Article, Search, Cart and Customer Account template families. Search supports Shopify product results, price/relevance sorting, optional faceted filters and incremental Load More. Cart supports a private HTTP-only cart cookie, line add/update/remove, an editable cart page, mini-cart drawer, loading/error/empty states and Shopify-hosted checkout. Customer Account uses Shopify's Customer Account API for OAuth sign-in, profile details, order history and saved addresses when the Headless channel client and required permissions are configured. Shopify app installation/OAuth for merchant accounts, multi-store credential storage, custom-domain publishing, subscription billing, Shopify navigation synchronization, and the AI/template/developer marketplace ecosystem are not yet implemented.

The Shopify Storefront API default is set to `2026-10`; review Shopify's version schedule before future releases and keep `SHOPIFY_API_VERSION` explicitly configured in production.

## Visual editor workspace redesign

See [EDITOR_WORKSPACE_REDESIGN.md](./EDITOR_WORKSPACE_REDESIGN.md) for the Content / Style / Advanced inspector, editor styling updates, Puck dependency migration, and Windows installation instructions.

## Creating multiple landing pages

Use the dashboard's Create, Use Template, or Quick Blank Page actions to create pages. The application now reserves a unique page slug before opening the editor. If a requested slug already exists, it automatically appends `-2`, `-3`, and so on; existing pages are not reused by a create action. To edit an existing page, use its **Edit** action in the Saved Landing Pages list.

## Saved pages auto-refresh

The dashboard now fetches the authenticated `/api/pages` list without browser caching when it is opened or reactivated after returning from the editor. Page creation also revalidates the dashboard route. See `PAGE_LIST_AUTO_REFRESH_FIX.md` for details and verification steps.

## Container and responsive layout system

The visual editor includes a nested Container component for Flexbox and CSS Grid layouts. It supports layout presets, nested widgets and containers, boxed/full/narrow content widths, desktop/tablet/mobile columns and direction overrides, and responsive spacing. The Navigator, duplicate/delete actions and reusable-section snapshots preserve nested Puck slots alongside the existing legacy DropZone data. See [CONTAINER_LAYOUT_SYSTEM.md](./CONTAINER_LAYOUT_SYSTEM.md) for setup and testing instructions.

## Advanced layout and positioning

The shared Style inspector now exposes Flex child behavior (grow, shrink, basis, align-self and order), Grid item placement (column/row start and end plus justify-self), and responsive positioning/offset controls. Containers also support per-device content widths, grid alignment, auto-flow and separate tablet/mobile row and column gaps. See [ADVANCED_LAYOUT_POSITIONING.md](./ADVANCED_LAYOUT_POSITIONING.md) for how to use these controls and positioning guidance.


## Editor Experience 2.0 — Typography and Navigator

The editor now includes a more precise font-size control with a numeric input, slider, common presets and reset action. The same field is used for desktop typography and tablet/mobile overrides. Revision timestamps use a fixed `en-IN` locale and `Asia/Kolkata` time zone for consistent server/browser output.

The Advanced Navigator is a Puck plugin backed by the serialized page data. It displays nested Container slots and legacy Section/Column zones, synchronizes selection with the canvas, and supports layer search, expand/collapse, rename, multi-selection, drag-and-drop, copy/cut/paste, duplicate, delete, visibility, locking, reusable-section saving and keyboard navigation. Keyboard shortcuts include Ctrl/Cmd+C/X/V/D/A, Delete, F2, Alt+Arrow Up/Down, Escape, Ctrl/Cmd+I and Shift+?. Shortcuts are paused while editing form fields.

See [EDITOR_EXPERIENCE_2_0.md](./EDITOR_EXPERIENCE_2_0.md) for the full feature list, shortcuts, limitations and validation notes.

## Updating an existing Windows project

Extract the complete project ZIP into `C:\\Users\\n3mov\\shopify-lander` and choose **Replace files in destination**. Preserve `.env.local`, `.data`, `.git`, `node_modules`, `.next` and the local `package-lock.json`. The project manifest uses `@puckeditor/core` 0.24.2. If your existing `package-lock.json` still references the previous `@measured/puck` package, run `npm install` once to reconcile it before `npm run dev`.

## Theme Builder foundation — Global Header and Footer

Shopify Lander Hub now includes an initial Theme Builder area at `/theme-builder`. The first editable global structures are the storefront Header and Footer. Each uses a dedicated Puck template editor and a separate draft/published record; publishing a header or footer makes that layout render around public landing pages at `/p/[slug]`. Draft layouts are never rendered publicly.

The first Header component supports store name/logo URL, up to five navigation links, a primary call-to-action, sticky behavior, content width and color controls. The Footer supports brand copy, up to six links, content width and color controls. This global-layout foundation is complemented by Product, Collection, Blog, Article, Search, Cart and Customer Account template families. Shopify menu synchronization remains future work.

**PostgreSQL setup:** this release adds the `theme_templates` table. If `DATABASE_URL` is configured, apply the idempotent migration once before opening storefront pages:

```powershell
npm run db:migrate:theme
```

The migration script uses the existing `pg` dependency and `DATABASE_URL`. If no database URL is configured, local development stores theme templates under `.data/theme-templates/`.

See [THEME_BUILDER_FOUNDATION.md](./THEME_BUILDER_FOUNDATION.md) for scope, setup and testing instructions.

## Product and Collection Theme Templates

The Theme Builder now supports Product and Collection templates, including draft assignments, published assignments, default fallback templates, and Shopify handle-specific assignments.

When using PostgreSQL, apply the storefront-template migrations once after updating the project:

```bash
npm run db:migrate:storefront-templates
```

The command applies the base storefront template table migration and follow-up type-constraint migrations for Blog/Article, Search/Cart, and Customer Account templates. Existing template rows are preserved. Local development without `DATABASE_URL` stores storefront templates under `.data/storefront-templates/`. Public Shopify resource routes are `/products/[handle]`, `/collections/[handle]`, `/blogs/[blogHandle]` and `/blogs/[blogHandle]/[articleHandle]`. Set `SHOPIFY_STORE_DOMAIN` and `SHOPIFY_STOREFRONT_PRIVATE_TOKEN` to load live resource data. Blog and Article queries require the Shopify Storefront API `unauthenticated_read_content` access scope. Product, Collection and Search product data require `unauthenticated_read_product_listings`. Search facets are optional and are omitted automatically when the token cannot access product filter data. Cart reads/mutations require `unauthenticated_read_checkouts` and `unauthenticated_write_checkouts`; buyers are redirected to the `checkoutUrl` returned by Shopify.

## Blog and Article Theme Templates

See [BLOG_ARTICLE_THEME_TEMPLATES.md](./BLOG_ARTICLE_THEME_TEMPLATES.md) for Blog/Article routes, dynamic components, assignment key format (`blog-handle::article-handle`), required Shopify permissions, migration notes and current limitations.

## Search and Cart Theme Templates

The Theme Builder includes global Search and Cart templates. Search uses Shopify Storefront API product search with cursor-based pagination, relevance/price sorting and optional product facets. The **Load more products** control appends the next cursor page without replacing already displayed products. Sort and filter changes start a fresh result set. Cart uses a private HTTP-only, SameSite=Lax cookie to retain the Shopify Cart ID; shopper mutations are same-origin protected and use Shopify Storefront cart operations. The editable cart page includes line quantities, remove actions, cost summary, checkout redirect, retryable load errors and an empty-cart state. Product add-to-cart opens a mini-cart drawer with keyboard escape handling and focus management.

Shopify scopes: Search and product data need `unauthenticated_read_product_listings`; cart access needs `unauthenticated_read_checkouts` and `unauthenticated_write_checkouts`. If product-filter facets are unavailable, search results still load without facet controls. Shopify's Storefront `search` query supports cursor pagination and the `PRICE` and `RELEVANCE` sort keys; cart creation returns the Shopify-hosted `checkoutUrl`. See [SEARCH_CART_THEME_TEMPLATES.md](./SEARCH_CART_THEME_TEMPLATES.md) for setup, behavior and limitations.

## Search & Cart Theme Builder

The Theme Builder now includes Search and Cart template families in addition to Product, Collection, Blog, and Article. Public routes are `/search` and `/cart`. Search results support product queries, sorting by relevance or price, optional Shopify product facets, and cursor-based incremental loading. Cart uses an HTTP-only cart cookie, Shopify cart APIs, an accessible mini-cart drawer, cart page, line controls that respect Shopify's cart instructions, and Shopify-hosted checkout redirection. See `SEARCH_CART_THEME_TEMPLATES.md` for implementation details, required Storefront API scopes, setup, tests, and current limitations.

## Next.js 16 Theme Builder prerender fix

The authenticated Theme Builder routes opt out of instant-navigation validation with `export const instant = false` because their per-store template data is read at request time from PostgreSQL or local filesystem storage. See `NEXT_PRERENDER_FIX.md` for the affected routes and installation details.


## Customer Account templates and authentication

Shopify Lander Hub includes an account template editor and customer-account API routes for sign-in, profile details, order history, saved addresses and sign-out. These features remain in setup mode until a Shopify Customer Account API client is configured.

Configure the environment variables documented in `.env.example`. Use the Customer Account API client ID from the store's Shopify Headless sales channel, not an Admin API token. Register the exact HTTPS callback and logout URLs in Shopify. Shopify does not support `localhost` as a Customer Account API redirect URI; use an HTTPS development tunnel for local testing. If Shopify discovery returns a custom customer accounts API hostname, configure that exact hostname in `SHOPIFY_CUSTOMER_ACCOUNT_DOMAIN`; do not add a URL path or credentials.

The OAuth request uses `openid email customer-account-api:full`, Authorization Code with PKCE, discovery endpoints, state/nonce validation and ID-token signature checks. The application stores the resulting tokens only in an encrypted, HTTP-only, same-site cookie. The browser receives customer profile data only after a valid session is established; access and refresh tokens are never sent to client JavaScript.

Configure the Headless customer account client with the necessary customer API access scopes (`customer_read_customers`, `customer_read_orders`, and `customer_write_customers`) and the required protected customer data access in Shopify. Public apps may need additional Level 2 Protected Customer Data approval for customer names, contact details and addresses.

After configuration, open `/account`. The editor route is `/theme-builder/customer-account/default`. Customer account routes are private to the signed-in shopper and marked `noindex`.
