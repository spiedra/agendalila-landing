-- D1 schema for the AgendaLila landing invite-request form.
--
-- Two databases hold it: `agendalila-leads` (the prod Worker) and
-- `agendalila-leads-dev` (the dev Worker), each bound as `DB` in wrangler.jsonc.
-- Apply this schema to both:
--   npx wrangler d1 execute agendalila-leads --remote --file=./schema.sql
--   npx wrangler d1 execute agendalila-leads-dev --remote --file=./schema.sql

CREATE TABLE IF NOT EXISTS leads (
  id          TEXT PRIMARY KEY,
  nombre      TEXT NOT NULL,
  whatsapp    TEXT NOT NULL,
  pais        TEXT NOT NULL,
  negocio     TEXT NOT NULL,
  rubro       TEXT NOT NULL,
  equipo      TEXT NOT NULL,
  created_at  INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads (created_at);
