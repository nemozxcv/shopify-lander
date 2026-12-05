# New Page Creation Fix

## Problem

The dashboard previously navigated directly to `/editor/<slug>` without first reserving a new page record. If the slug already existed (especially the fixed Quick Blank Page slug `new-landing-page`), the editor loaded the existing page and subsequent saves updated that record. This made a create action behave like editing an existing page.

## Fix

- Added an authenticated, same-origin `POST /api/pages` endpoint.
- The endpoint creates and reserves the page before navigating to the editor.
- It checks the requested slug and atomically claims it. If it is already used, it tries `-2`, `-3`, and so on.
- PostgreSQL creation uses the existing unique `(store_domain, slug)` index and `ON CONFLICT DO NOTHING`.
- Filesystem fallback uses exclusive file creation (`flag: "wx"`) so it cannot overwrite an existing JSON file.
- The dashboard form, all template launch buttons, and Quick Blank Page now use the creation endpoint.
- Existing Edit links continue to open the existing page intentionally.

## Expected behavior

If `/p/new-landing-page` already exists, Quick Blank Page creates `/p/new-landing-page-2`; the existing page remains unchanged.

If a manually entered slug already exists, a new page is created with the next available suffix.

## Files changed

- `src/lib/storage.ts`
- `src/app/api/pages/route.ts` (new)
- `src/components/PagesHubClient.tsx`
- `src/app/globals.css`

## Install

Extract the complete project ZIP into the existing project directory and replace files. Preserve `.env.local`, `.data`, `.git`, `node_modules`, and `.next` locally. Clear `.next` and run `npm run dev`.
