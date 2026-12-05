# Blog & Article Theme Templates

Shopify Lander Hub now supports separate **Blog** and **Article** storefront templates alongside the existing Product and Collection templates.

## Theme Builder

Open `/theme-builder` and use the new **Blog templates** and **Article templates** sections.

Each template supports the existing draft/publish lifecycle:

- Saving a draft updates only the draft content and draft assignment.
- Publishing copies the data and assignment into the published snapshot.
- Public routes render only published templates.
- A published specific assignment wins over a published default template.
- Global Header and Footer continue to wrap all public resource routes.

## Public storefront routes

- `/blogs/[blogHandle]` renders a Shopify blog index.
- `/blogs/[blogHandle]/[articleHandle]` renders an individual Shopify article.

Blog pages request the 12 newest published articles and expose a **Load more articles** link using Shopify's cursor pagination. Article pages look up the article within its parent blog.

## Template assignments

- Blog specific assignment: `journal`, `news`.
- Article specific assignment: `journal::launch-story`, `news::company-update`.
- Article pairs use `blog-handle::article-handle` so an article handle can be identified within its parent blog.

Default assignments are separate for each resource type. The existing product and collection assignments remain unchanged.

## Dynamic components

### Blog

- Blog Hero
- Blog Title
- Blog Article Grid

The article grid supports desktop/tablet/mobile columns and toggles for image, excerpt, author and published date.

### Article

- Article Hero
- Article Title
- Article Excerpt
- Article Author
- Article Published Date
- Article Image
- Article Content
- Article Tags
- Back to Blog Link

The Article Content component currently renders Shopify's plain-text `content` field as escaped React text with paragraph breaks. It deliberately does not inject `contentHtml` as raw HTML. Rich HTML article body formatting/sanitization is a separate follow-up task.

## Shopify permissions

The Storefront API Blog and Article objects require the `unauthenticated_read_content` access scope. Ensure the Storefront API token has this scope, otherwise Shopify will reject Blog/Article queries. Product and Collection functionality does not replace this content permission.

Shopify references:

- [Blog object](https://shopify.dev/docs/api/storefront/latest/objects/blog)
- [Article object](https://shopify.dev/docs/api/storefront/latest/objects/article)
- [Blog query](https://shopify.dev/docs/api/storefront/latest/queries/blog)

## Database migration

The existing `storefront_templates.type` database check constraint must allow `blog` and `article` values. The existing `npm run db:migrate:storefront-templates` command now applies both:

- `drizzle/0002_storefront_templates.sql`
- `drizzle/0003_blog_article_templates.sql`

Run the command once after extracting the update when using PostgreSQL with `DATABASE_URL`. Both migrations are idempotent and preserve existing Product/Collection rows. No migration is required for the local `.data` development fallback.

## Current limitations

- Article content is rendered as safe plain text; sanitized rich HTML rendering is not included yet.
- Blog pagination currently provides a next-page cursor link; previous-page navigation and configurable page size are future enhancements.
- Search, Cart, customer account and localization templates remain future Theme Builder families.
- The integration still uses the environment-configured Shopify store; multi-store OAuth is not part of this milestone.
