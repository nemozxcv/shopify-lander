# Shopify Lander Hub — UI Redesign

## Visual direction
- Emerald + Graphite + Cloud brand palette.
- Geist Sans and Geist Mono typography supplied by the existing Next.js font setup.
- Apple-inspired clarity and spacing, Fluent-inspired restrained glass surfaces, and Google-inspired interaction clarity.

## Updated files
- `src/app/globals.css` — centralized design tokens, dashboard, login, editor shell, Puck UI, responsive and motion styles.
- `src/components/PagesHubClient.tsx` — dashboard redesign. Existing page creation, template selection, search, edit, live view, delete and logout handlers are preserved.
- `src/app/editor/[slug]/EditorClient.tsx` — applies the new editor shell, toolbar and panel styles while preserving the existing Puck editor and behaviors.
- `src/app/login/LoginClient.tsx` — redesigned sign-in experience with unchanged authentication flow.
- `src/app/layout.tsx` — product metadata and Geist font display settings.
- `src/app/page.tsx` — branded loading fallback.

## Local installation
Extract this ZIP into the existing project directory and choose Replace files. Preserve local `.env.local`, `.data`, `.git`, `node_modules`, and `.next`.

Run:

```powershell
Remove-Item -Recurse -Force .next -ErrorAction SilentlyContinue
npm run dev
```

## Validation
- TypeScript: passed (`tsc --noEmit`).
- ESLint: 0 errors; 3 existing `no-img-element` warnings remain in storefront renderer and product widgets.
- Global CSS PostCSS parse: passed.
- Production build: not completed in this environment because the archive contains the Windows SWC binary and the Linux SWC package could not be downloaded (network unavailable).

No credentials, local `.data`, Git history, dependencies, or Next.js build cache are included in the ZIP.
