ALTER TABLE "cosmo_objekt" ADD COLUMN "variant" varchar(32);--> statement-breakpoint
ALTER TABLE "cosmo_objekt" ADD COLUMN "variant_due" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "cosmo_session" ADD COLUMN "variant_consented" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "cosmo_objekt_variant_due_idx" ON "cosmo_objekt" ("token_id") WHERE "variant_due";--> statement-breakpoint
ALTER TABLE "cosmo_objekt" ADD CONSTRAINT "cosmo_objekt_variant_check" CHECK ("variant" IS NULL OR "variant" = 'none' OR "variant" ~ '^[A-Z_]+$');