CREATE TABLE IF NOT EXISTS "objekt_variant" (
  "token_id" varchar PRIMARY KEY,
  "variant" text NOT NULL,
  "source" text NOT NULL,
  "decided_at" timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT "objekt_variant_variant" CHECK ("variant" IN ('reprint', 'original')),
  CONSTRAINT "objekt_variant_source" CHECK ("source" = 'cosmo' OR ("variant" = 'reprint' AND "source" IN ('sale', 'spin', 'grid')))
);
