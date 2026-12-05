CREATE TABLE IF NOT EXISTS theme_templates (
  id serial PRIMARY KEY,
  store_domain text NOT NULL DEFAULT 'default',
  type text NOT NULL,
  title text NOT NULL,
  status text NOT NULL DEFAULT 'draft',
  draft_data jsonb NOT NULL,
  published_data jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS theme_templates_store_type_idx
  ON theme_templates (store_domain, type);
