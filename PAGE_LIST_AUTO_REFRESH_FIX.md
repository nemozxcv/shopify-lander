# Saved Pages Auto-Refresh Fix

## What happened

The page creation API was successfully creating unique page records. The dashboard, however, initialized its visible list from `initialPages` only once. When Next.js restored a previously visited dashboard from its App Router cache, the component could retain the old list until a full browser refresh.

## What changed

- Added authenticated `GET /api/pages`, returning the latest page summaries.
- Added `Cache-Control: no-store` headers to the list response.
- The dashboard now fetches the latest page list without browser caching.
- The dashboard refreshes its list on initial mount, when the root route becomes active, on browser focus, on visibility restoration, on `pageshow`, and on history navigation.
- Client state is synchronized whenever fresh server-rendered `initialPages` arrive.
- Successful page creation calls `revalidatePath("/")` so the server-rendered dashboard snapshot is revalidated.
- Existing unique slug creation, page editing, delete, draft save and publish behavior are preserved.

## Files changed

1. `src/app/api/pages/route.ts`
2. `src/components/PagesHubClient.tsx`

## Installation

Extract this ZIP into `C:\Users\n3mov\shopify-lander` and choose **Replace files in destination**. Preserve local `.env.local`, `.data`, `.git`, `node_modules`, and any current local-only files. Then run `npm run dev`.

## Test

1. Open the dashboard.
2. Create a blank page or use a starter template.
3. From the editor, click **Hub** to return to the dashboard.
4. Confirm the newly created page appears without a manual browser refresh.
5. Create another page with the same requested slug and confirm it receives a unique suffix without changing the earlier page.
6. Edit and save a page, return to the dashboard, and confirm its block count and updated time refresh.

## Validation status

The two changed TypeScript/TSX files pass TypeScript transpilation/syntax diagnostics. A full dependency-aware TypeScript check, ESLint run, browser test and production build were not available in this packaging environment; run those checks locally after installing dependencies if needed.
