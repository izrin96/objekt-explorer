-- Any lock on list_rule this waits on would queue every later reader behind it, so give up after
-- 2 s; rerun at a quiet time.
SELECT set_config('lock_timeout', '2s', true);--> statement-breakpoint
ALTER TABLE "list_rule" ADD COLUMN "version" text;--> statement-breakpoint
ALTER TABLE "list_rule" ADD CONSTRAINT "list_rule_version_check" CHECK ("version" IN ('original', 'reprint'));