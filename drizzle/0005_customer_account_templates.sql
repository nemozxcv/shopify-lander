-- Extend/retain Customer Account templates without changing existing template records.
-- Keep this constraint monotonic so the complete migration command is safe to rerun.
ALTER TABLE storefront_templates
  DROP CONSTRAINT IF EXISTS storefront_templates_type_check;

ALTER TABLE storefront_templates
  ADD CONSTRAINT storefront_templates_type_check
  CHECK (type IN ('product', 'collection', 'blog', 'article', 'search', 'cart', 'customer_account'));
