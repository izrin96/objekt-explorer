-- Any lock on list_entries this waits on would queue every later reader behind it, so give up
-- after 2 s; rerun at a quiet time.
SELECT set_config('lock_timeout', '2s', true);--> statement-breakpoint
ALTER TABLE "list_entries" ADD COLUMN "version" text;--> statement-breakpoint
-- NOT VALID: every row is null, and checking them would hold the lock for a full scan.
ALTER TABLE "list_entries" ADD CONSTRAINT "list_entries_version_check" CHECK ("version" IN ('original', 'reprint')) NOT VALID;--> statement-breakpoint
CREATE INDEX "list_entries_version_idx" ON "list_entries" ("list_id","collection_slug","version") WHERE version IS NOT NULL;
