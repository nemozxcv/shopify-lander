# Shopify Lander

A Next.js + Puck prototype for visually composing headless Shopify landing pages.

## Stack

- Next.js 16 App Router
- React 19 and TypeScript
- Puck visual editor
- PostgreSQL and Drizzle ORM
- Shopify Storefront GraphQL API

## Local setup

1. Install dependencies with `npm ci`.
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

This repository is an early single-store landing-page builder, not yet a complete multi-tenant Shopify SaaS. It does not yet include Shopify app installation/OAuth, merchant accounts, multi-store credential storage, the complete theme builder, custom-domain publishing, subscription billing, or the AI/template/developer marketplace ecosystem.

The Shopify Storefront API default is set to `2026-10`; review Shopify's version schedule before future releases and keep `SHOPIFY_API_VERSION` explicitly configured in production.
