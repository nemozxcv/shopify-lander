# Next.js 16 Cache Components — Theme Builder prerender fix

## Symptom

Next.js showed `Next.js encountered uncached data during prerendering` while rendering the Theme Builder hub and Blog template editor. The stack pointed to `src/lib/storefront-templates.ts` in `readFallbackList()` at the `fs.readdir()` call.

## Root cause

The application enables `cacheComponents: true` in `next.config.ts`. The Theme Builder routes are authenticated, store-specific workspaces. They read template records from PostgreSQL or local filesystem storage at request time. Those reads are intentionally not build-time cacheable: they depend on the active store and current saved drafts.

## Fix

Added this route-level setting to the authenticated Theme Builder hub and each Theme Builder editor route:

```ts
export const instant = false;
```

This tells Next.js that these routes may render as blocking, request-time routes rather than requiring their per-store filesystem/database reads to be included in an instant prerendered shell. It preserves `cacheComponents: true` globally and does not disable caching for unrelated public storefront routes.

Updated routes:

- `src/app/theme-builder/page.tsx`
- `src/app/theme-builder/[type]/page.tsx`
- `src/app/theme-builder/product/[slug]/page.tsx`
- `src/app/theme-builder/collection/[slug]/page.tsx`
- `src/app/theme-builder/blog/[slug]/page.tsx`
- `src/app/theme-builder/article/[slug]/page.tsx`
- `src/app/theme-builder/search/[slug]/page.tsx`
- `src/app/theme-builder/cart/[slug]/page.tsx`

## What was deliberately not changed

- No changes to `storefront-templates.ts` persistence logic.
- No caching of merchant drafts or filesystem-backed data.
- No disabling `cacheComponents` globally.
- No changes to public Product, Collection, Blog, Article, Search or Cart storefront rendering.
- No changes to the existing saved template data or database schema.

## Installation

Extract the complete ZIP into the existing project directory and replace files. Preserve `.env.local`, `.data`, `.git`, `node_modules`, `.next`, and your local `package-lock.json`.

Then clear the generated Next.js cache and restart:

```powershell
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
npm run dev
```

## Validation

The changed TSX route files were parsed with the TypeScript compiler API. The archive was checked for integrity. A full Next.js build and browser verification must still be run in the local Windows environment because this packaging environment does not have the project's installed Next.js dependencies.
