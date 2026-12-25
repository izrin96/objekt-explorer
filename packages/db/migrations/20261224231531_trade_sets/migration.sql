-- list_entries is locked from its first change to the end of the migrate transaction, and a lock
-- this waits on would queue every later reader behind it, so give up after 2 s; rerun at a quiet time.
SELECT set_config('lock_timeout', '2s', true);--> statement-breakpoint
CREATE TABLE "list_bundle" (
	"id" serial PRIMARY KEY,
	"list_id" integer NOT NULL,
	"size" smallint NOT NULL,
	"price" numeric(12,2),
	"asks" smallint,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "list_bundle_list_id_id_uniq" UNIQUE("list_id","id"),
	CONSTRAINT "list_bundle_size_range" CHECK ("size" BETWEEN 2 AND 200),
	CONSTRAINT "list_bundle_price_min" CHECK ("price" >= 0),
	CONSTRAINT "list_bundle_asks_range" CHECK ("asks" BETWEEN 1 AND 200),
	CONSTRAINT "list_bundle_one_term" CHECK ("price" IS NULL OR "asks" IS NULL)
);
--> statement-breakpoint
-- Before the first change to list_entries: writers take lists before list_entries too.
ALTER TABLE "list_bundle" ADD CONSTRAINT "list_bundle_list_id_lists_id_fkey" FOREIGN KEY ("list_id") REFERENCES "lists"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "list_entries" ADD COLUMN "bundle_id" integer;--> statement-breakpoint
CREATE INDEX "list_entries_bundle_idx" ON "list_entries" ("bundle_id") WHERE bundle_id IS NOT NULL;--> statement-breakpoint
ALTER TABLE "list_entries" ADD CONSTRAINT "list_entries_bundle_fk" FOREIGN KEY ("list_id","bundle_id") REFERENCES "list_bundle"("list_id","id");