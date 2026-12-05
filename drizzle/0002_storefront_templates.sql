CREATE TABLE IF NOT EXISTS storefront_templates (
  id serial PRIMARY KEY,
  store_domain text NOT NULL DEFAULT 'default',
  type text NOT NULL CHECK (type IN ('product', 'collection', 'blog', 'article')),
  slug text NOT NULL,
  title text NOT NULL,
  assignment_mode text NOT NULL DEFAULT 'unassigned' CHECK (assignment_mode IN ('default', 'specific_handles', 'unassigned')),
  assignment_handles jsonb NOT NULL DEFAULT '[]'::jsonb,
  published_assignment_mode text NOT NULL DEFAULT 'unassigned' CHECK (published_assignment_mode IN ('default', 'specific_handles', 'unassigned')),
  published_assignment_handles jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  draft_data jsonb NOT NULL,
  published_data jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  CONSTRAINT storefront_templates_store_type_slug_unique UNIQUE (store_domain, type, slug)
);

CREATE UNIQUE INDEX IF NOT EXISTS storefront_templates_one_default_idx
  ON storefront_templates (store_domain, type)
  WHERE published_assignment_mode = 'default';

CREATE INDEX IF NOT EXISTS storefront_templates_lookup_idx
  ON storefront_templates (store_domain, type, status);
