# Shopify Lander Hub — Product & Collection Theme Templates

## Included

- Separate Product and Collection template types, each with its own slug and Puck data.
- Default fallback assignment and handle-specific assignment rules.
- Separate draft assignments from published assignments, so draft saves do not change the live storefront.
- Conflict detection for published handle-specific assignments.
- Product and Collection Puck components powered by Shopify Storefront API data.
- Public routes at `/products/[handle]` and `/collections/[handle]`.
- Existing Global Header and Footer are rendered around these resource templates.
- Local file persistence for development and PostgreSQL persistence when `DATABASE_URL` is configured.

## PostgreSQL migration

When using PostgreSQL, apply the new table migration once after extracting the project:

```powershell
npm run db:migrate:storefront-templates
```

This migration creates `storefront_templates`. It is safe to run more than once because the table and indexes use `IF NOT EXISTS`. When using local `.data` fallback storage without a real PostgreSQL `DATABASE_URL`, no migration is required.

## Assignment behavior

- `default`: this becomes the published fallback for the resource type. Publishing a new default atomically unassigns the previous default.
- `specific_handles`: this template applies only to the listed Shopify resource handles. A handle already assigned to another published template is rejected.
- `unassigned`: the template is stored and can be edited, but it is not selected by public storefront routes.

Draft assignment changes are kept separately from the published assignment. Public rendering reads only published assignments and published data. A specific handle match takes precedence over the published default.

## Editor routes

- `/theme-builder` — Theme Builder hub
- `/theme-builder/product/[slug]` — Product template editor
- `/theme-builder/collection/[slug]` — Collection template editor

## Public routes

- `/products/[handle]` — loads a published Shopify product and resolves a specific published Product template, then the published default.
- `/collections/[handle]` — loads a published Shopify collection and resolves a specific published Collection template, then the published default.

If no template is published for a resource type, a built-in default template is used. Existing landing page routes and their global Header/Footer behavior remain unchanged.

## Current scope and limitations

- Product and Collection data is read from the Storefront API using the project's current environment-configured Shopify store. This release does not add Shopify OAuth or multi-store merchant installations.
- Collection pages currently render the first 24 products returned by the Storefront API. The UI does not yet implement load-more or cursor pagination.
- Metafield/metaobject bindings, filter/sort controls, customer-specific pricing, full product media galleries, inventory messaging and Shopify Markets selection remain future milestones.
- Browser testing against a connected Shopify development store and a full production build must be completed in the local environment.

## Validation performed

- TypeScript/TSX syntax parsing across the source tree.
- Static inspection of the Product and Collection GraphQL fields against the Shopify Storefront API documentation.
- Manual review of draft/live assignment separation, handle conflict checks, and public route resolution.

A full dependency-aware build was not run in the packaging environment because project dependencies were not installed there.
