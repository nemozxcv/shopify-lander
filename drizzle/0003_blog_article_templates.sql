-- Keep the template type constraint monotonic so the migration runner can safely
-- replay this file on stores that already contain Search, Cart or Customer Account rows.
-- The superset includes every storefront template family supported by this release.
ALTER TABLE storefront_templates
  DROP CONSTRAINT IF EXISTS storefront_templates_type_check;

ALTER TABLE storefront_templates
  ADD CONSTRAINT storefront_templates_type_check
  CHECK (type IN ('product', 'collection', 'blog', 'article', 'search', 'cart', 'customer_account'));
