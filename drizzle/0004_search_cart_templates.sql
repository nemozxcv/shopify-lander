-- Extend/retain the full supported template type set.
-- This migration is intentionally safe to replay after later template families exist.
ALTER TABLE storefront_templates
  DROP CONSTRAINT IF EXISTS storefront_templates_type_check;

ALTER TABLE storefront_templates
  ADD CONSTRAINT storefront_templates_type_check
  CHECK (type IN ('product', 'collection', 'blog', 'article', 'search', 'cart', 'customer_account'));
