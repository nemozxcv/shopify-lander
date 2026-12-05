# Component Registry Compatibility Fix

## Root cause

The saved templates use legacy Puck component identifiers (`CountdownBanner`, `Hero`, `Section`, `BuyBox`, `Testimonials`, `FAQ`, `ColumnBox`, `IconBox`, `Heading`, `Text`, and `NewsletterForm`). The active Puck configuration only registered newer names such as `SectionBlock`, `ColumnBlock`, `HeroBlock`, `TextBlock`, and `ButtonBlock`.

Puck therefore had valid saved data but no matching component configuration for the legacy types, which produced the “No configuration for …” placeholders.

## Changes

- Registered the legacy component names without renaming or deleting saved page data.
- Connected each name to its existing React widget/block implementation.
- Added editable fields and sensible defaults for the legacy blocks.
- Added `DropZone` rendering for legacy `Section` and `ColumnBox` components so existing `zones` data renders in its original locations.
- Allowed both `ColumnBox` cards and direct content widgets inside section columns, because the lead-magnet template stores direct widgets in section zones.
- Added component categories in the Puck sidebar.
- Retained the newer `*Block` names for backward compatibility with pages created in the newer editor.
- Changed the login page's internal navigation anchor to `next/link` to clear the repository's existing ESLint error.

## Validation

- `npx tsc --noEmit`: passed.
- ESLint: no errors; three existing `<img>` optimization warnings remain in `PageRenderer.tsx`, `BuyBoxBlock.tsx`, and `widgets.tsx`.
- Production build: not verified in this environment. The uploaded `node_modules` tree is Windows-based; Next.js attempted to download its Linux SWC binary, but network access to the npm registry was unavailable.

## Local verification

On the Windows development machine, keep the existing `.env.local`, `.data`, `.git`, and `node_modules` folders. Replace the updated source files, stop the old Next.js process, clear `.next`, then run `npm run dev`.
