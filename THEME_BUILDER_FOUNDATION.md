# Theme Builder Foundation — Global Header and Footer

## What this milestone adds

- An authenticated Theme Builder hub at `/theme-builder`.
- Separate Puck editors at `/theme-builder/header` and `/theme-builder/footer`.
- A dedicated `theme_templates` persistence table with unique `(store_domain, type)` records.
- Separate draft and published snapshots.
- Protected same-origin save/publish API at `/api/theme-builder`.
- Local development fallback under `.data/theme-templates/<store>/` when `DATABASE_URL` is not configured.
- Public storefront rendering of published global header/footer around `/p/[slug]` landing pages.
- A dashboard shortcut to Theme Builder.

## Header controls

- Store/brand name.
- Optional HTTPS or local logo image URL.
- Logo destination.
- Up to five navigation label/URL pairs.
- Optional primary CTA label and URL.
- Sticky header on/off.
- Background, text, navigation and button colors.
- Content width preset.
- Responsive mobile menu disclosure.

## Footer controls

- Brand name and description.
- Copyright text (`{brand}` placeholder supported).
- Up to six footer label/URL pairs.
- Background, primary text, muted text and link colors.
- Content width preset.

URLs are restricted to common safe destinations (`https:`, `http:`, local paths, fragment/query, `mailto:` and `tel:`). Logo images accept HTTPS or local paths. Arbitrary script/HTML injection is not supported.

## Persistence and publishing

- Saving a draft updates `draft_data` and leaves `published_data` unchanged.
- Publishing copies the current draft into `published_data` and changes status to `published`.
- Public rendering only reads `published_data`.
- The table is scoped to the configured `SHOPIFY_STORE_DOMAIN` (or `default` for local development).
- When `DATABASE_URL` is set, database errors are surfaced; the application does not silently switch to local JSON.

## PostgreSQL migration

Run once after installing dependencies and configuring `DATABASE_URL`:

```powershell
npm run db:migrate:theme
```

The SQL file `drizzle/0001_theme_templates.sql` uses `CREATE TABLE IF NOT EXISTS` and `CREATE UNIQUE INDEX IF NOT EXISTS`, so it can be safely re-run.

If `DATABASE_URL` is absent, no migration is needed; local JSON fallback is used. Local filesystem storage is for development only, not production/serverless multi-instance deployments.

## Test checklist

1. Open the dashboard and choose **Theme Builder**.
2. Open Global Header and edit the brand name, navigation labels and CTA.
3. Save draft. Verify the hub shows the draft as configured.
4. Open a published landing page in another browser tab: the draft header must not appear.
5. Publish the header. Refresh the published landing page: the new header should appear.
6. Repeat for Global Footer.
7. Edit the header again and save as draft: public pages should continue showing the last published header.
8. Publish the new draft and verify public pages update.
9. Confirm that pages remain independently saved and page editor routes still work.

## Deliberate scope limits

This milestone does not yet implement product/collection/blog/article/cart template types, display conditions, Shopify navigation menu synchronization, custom mega-menu authoring, theme template revision history, custom-domain deployments or a Shopify Theme App Extension. Those remain separate follow-on milestones.
