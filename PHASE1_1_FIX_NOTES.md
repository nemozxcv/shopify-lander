# Phase 1.1 Fix Notes

## Error fixed

The editor client bundle was importing `src/lib/brand-kit.ts`. That module included `node:fs/promises`, `node:path`, Drizzle ORM, and the PostgreSQL driver (`pg`). Those dependencies are server-only and caused browser build errors for Node built-ins such as `dns`, `fs`, `net`, `tls`, and `util/types`.

## Code changes

- Added `src/lib/brand-kit-shared.ts` for `BrandKitConfig`, default values, normalization, and CSS variable generation. This module contains no database or filesystem dependencies.
- Updated `src/app/editor/[slug]/EditorClient.tsx` to import Brand Kit helpers from `brand-kit-shared.ts`.
- Kept persistence functions (`getBrandKit`, `saveBrandKit`) in `src/lib/brand-kit.ts`, used by server components and API routes.
- Kept backwards-compatible re-exports in `brand-kit.ts` for existing server-side consumers.

## Validation

- TypeScript transpile/syntax checks passed for the two Brand Kit modules and the editor client.
- A static traversal of the editor client's runtime import graph found no Node.js built-ins, PostgreSQL driver, or Drizzle node-postgres adapter.
- Full `next build` remains unverified in this workspace because `node_modules` is not installed here.

## Local verification

From the project directory, run:

```bash
npm ci
npm run build
npm run dev
```

Then reopen `/editor/dtc-product-funnel?template=dtc-funnel`. Do not add browser polyfills for `dns`, `fs`, `net`, or `tls`, and do not install those modules to address this issue; they are Node.js server modules and must not be bundled into the client.
