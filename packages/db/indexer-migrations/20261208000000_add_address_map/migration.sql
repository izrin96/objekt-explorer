CREATE TABLE IF NOT EXISTS "address_map" (
  "abstract_address" text PRIMARY KEY,
  -- Subsquid rolls a hot block back with raw `WHERE id = $1`
  "id" text GENERATED ALWAYS AS ("abstract_address") STORED,
  "base_address" text NOT NULL,
  "source" text NOT NULL,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "applied_at" timestamptz,
  CONSTRAINT "address_map_source" CHECK ("source" IN ('objekt', 'nickname', 'remint', 'refresh'))
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_address_map_unapplied" ON "address_map" ("abstract_address") WHERE "applied_at" IS NULL;
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "idx_address_map_base_address" ON "address_map" ("base_address");
