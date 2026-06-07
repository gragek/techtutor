-- Optional: speeds up ILIKE '%term%' on faq_topics title/description on PostgreSQL.
-- Requires permission to create extensions (may not be available on all managed DB tiers).
-- Run manually against your DATABASE_URL when appropriate.

CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX IF NOT EXISTS faq_topics_title_trgm_idx
  ON faq_topics USING GIN (title gin_trgm_ops);

CREATE INDEX IF NOT EXISTS faq_topics_description_trgm_idx
  ON faq_topics USING GIN (description gin_trgm_ops);
