# Search & Cart Theme Templates

Shopify Lander Hub includes editable Search and Cart storefront template families under `/theme-builder`.

## Search template

The default Search template includes:

- Search Hero and Search Form.
- Search Results Toolbar with count and sort controls.
- Optional faceted Search Filters.
- Responsive Search Product Grid.
- Incremental Load More pagination.
- Search Empty State.

Public route: `/search?q=your-query`.

Search results are retrieved from the Shopify Storefront API. The implementation requests product results with a page size of 12, uses the Shopify cursor returned in `pageInfo.endCursor`, and appends subsequent pages through `/api/shopify/search` without replacing earlier results. Sort changes and filter changes start a fresh URL/result set. Supported sort choices are Relevance and Price (low-to-high/high-to-low). Shopify's Storefront `SearchSortKeys` currently documents `RELEVANCE` and `PRICE` for the `search` query.

Faceted product filters are optional. The initial query requests `productFilters`; if that optional part is unavailable and no filters are currently selected, the data layer retries a product search without facets. If a buyer has selected filters and Shopify rejects them, the page shows an actionable error instead of silently ignoring them.

## Cart template

The default Cart template includes:

- Cart Heading and item count.
- Cart Items with product links, images, variant text and quantity controls.
- Cart Summary and estimated total.
- Checkout Button.
- Empty Cart State and Continue Shopping link.

Public route: `/cart`.

The cart ID is stored in an HTTP-only, SameSite=Lax cookie. It is not exposed to browser JavaScript. The same-origin `/api/shopify/cart` route reads, creates, updates and removes Shopify cart lines. Product add-to-cart updates the shared storefront runtime and opens the mini-cart drawer. The drawer supports Escape to close, focus management and background scroll locking. The checkout button uses the `checkoutUrl` returned by Shopify; payment and checkout remain Shopify-hosted.

A failed cart load is shown as an error with a retry action, not as a false empty-cart state. Buyers can still use the cart page's Continue Shopping action when the cart is genuinely empty.

## Shopify permissions

Configure the Storefront API token with the permissions required by the resources being used:

- `unauthenticated_read_product_listings` for Product/Collection data and product search results/facets.
- `unauthenticated_read_checkouts` for cart reads.
- `unauthenticated_write_checkouts` for cart creation and line mutations.
- `unauthenticated_read_content` for Blog and Article templates.

The exact scopes granted to a token must be checked in Shopify's current app/headless channel configuration. Missing optional facet access falls back to search without facets. Missing product or cart permissions will still prevent those resource flows from working.

## Database migration

Search and Cart template types are enabled by `drizzle/0004_search_cart_templates.sql`. For PostgreSQL, run:

```powershell
npm run db:migrate:storefront-templates
```

The existing migration script applies the base storefront-template table and all type-constraint migrations in order. Local `.data` fallback storage does not need a database migration.

## Validation steps

1. Open `/theme-builder` and create a Search template.
2. Add Search Form, Search Toolbar, Search Filters, Search Product Grid and Search Pagination.
3. Publish the default Search template.
4. Visit `/search?q=shirt`; verify results and sorting.
5. When Shopify returns `pageInfo.hasNextPage`, click Load More and confirm earlier results remain visible.
6. Apply and clear a facet when the token has filter permission.
7. Create and publish a Cart template.
8. Add an available product variant to cart from a product page.
9. Verify the mini-cart opens and the cart count updates.
10. Visit `/cart`, update quantity, remove a line and confirm the empty state.
11. Verify checkout opens Shopify's returned checkout URL.
12. Test the cart drawer with Escape and keyboard focus.

## Current limitations

- The app uses one environment-configured Shopify store; full multi-store OAuth is not implemented.
- Search currently searches Products only. Shopify can search Pages and Articles separately, but those result types are not included in this template yet.
- Sorting is limited to Shopify `SearchSortKeys` `RELEVANCE` and `PRICE`.
- Product facets depend on the token's granted Shopify permissions and the store's Search & Discovery filter configuration.
- Search pagination appends products client-side but has no URL update for each appended cursor; reloading the search URL returns the first result page.
- Cart line query requests the first 100 lines. Very large carts requiring line-level cursor pagination are not yet covered.
- Discount code entry, gift cards, buyer identity/localization controls, customer accounts and cart persistence across devices are future work.
- Shopify remains responsible for checkout, payment handling, tax/shipping calculations and order completion.

## Cart behavior and recovery details

- Cart line quantity/remove controls follow Shopify's `instructions.canUpdateQuantity` and `instructions.canRemove` flags. Controls are not shown when Shopify marks an operation unavailable.
- The mini-cart drawer supports Escape-to-close, focus management, and background scroll locking.
- If a cart mutation fails because Shopify no longer recognizes a saved cart ID, the API verifies that the cart is truly missing before creating a replacement. Transient verification failures preserve the existing HTTP-only cart cookie.
- Cart loading errors are shown separately from a genuinely empty cart, with a retry action.

## Local installation after extracting an update

Keep the existing `.env.local`, `.data`, `.git`, `node_modules`, `.next`, and `package-lock.json` in the local project. This release does not add runtime dependencies. Run `npm run db:migrate:storefront-templates` once if the project uses PostgreSQL and the Search/Cart template migration has not already been applied; local `.data` fallback storage does not require it.
