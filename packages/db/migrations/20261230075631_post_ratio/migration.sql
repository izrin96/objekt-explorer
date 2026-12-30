-- While this waits for lists, every later reader and writer of lists queues behind it, so give up
-- after 1 s (the setting lasts to the end of the migrate transaction); rerun at a quiet time.
SELECT set_config('lock_timeout', '1s', true);--> statement-breakpoint
-- lists first, holding nothing, then the rest at once or fail, as post_only_lists does: a read
-- holding one of them while queued behind us on lists would deadlock a wait.
LOCK TABLE "lists" IN ACCESS EXCLUSIVE MODE;--> statement-breakpoint
LOCK TABLE "list_rule", "list_entries", "trade_post", "offer" IN ACCESS EXCLUSIVE MODE NOWAIT;--> statement-breakpoint
ALTER TABLE "offer" ADD COLUMN "ask_ratio_give" smallint;--> statement-breakpoint
ALTER TABLE "offer" ADD COLUMN "ask_ratio_get" smallint;--> statement-breakpoint
ALTER TABLE "trade_post" ADD COLUMN "ratio_give" smallint;--> statement-breakpoint
ALTER TABLE "trade_post" ADD COLUMN "ratio_get" smallint;--> statement-breakpoint
ALTER TABLE "offer" ADD CONSTRAINT "offer_ask_ratio_both" CHECK (("ask_ratio_give" IS NULL) = ("ask_ratio_get" IS NULL));--> statement-breakpoint
ALTER TABLE "offer" ADD CONSTRAINT "offer_ask_ratio_range" CHECK ("ask_ratio_give" BETWEEN 1 AND 99 AND "ask_ratio_get" BETWEEN 1 AND 99);--> statement-breakpoint
ALTER TABLE "offer" ADD CONSTRAINT "offer_ask_ratio_alone" CHECK ("ask_ratio_give" IS NULL OR ("ask_count" IS NULL AND "ask_currency" IS NULL));--> statement-breakpoint
ALTER TABLE "trade_post" ADD CONSTRAINT "trade_post_ratio_both" CHECK (("ratio_give" IS NULL) = ("ratio_get" IS NULL));--> statement-breakpoint
ALTER TABLE "trade_post" ADD CONSTRAINT "trade_post_ratio_range" CHECK ("ratio_give" BETWEEN 1 AND 99 AND "ratio_get" BETWEEN 1 AND 99);--> statement-breakpoint
-- NOT VALID: every row passed the narrower check, and scanning list_entries would hold the lock.
-- Validate them later, outside a migration: the migrate app runs all pending files in one transaction.
ALTER TABLE "list_entries" DROP CONSTRAINT "list_entries_ratio_range", ADD CONSTRAINT "list_entries_ratio_range" CHECK ("ratio" BETWEEN 1 AND 99) NOT VALID;--> statement-breakpoint
ALTER TABLE "list_rule" DROP CONSTRAINT "list_rule_ratio_range", ADD CONSTRAINT "list_rule_ratio_range" CHECK ("ratio" BETWEEN 1 AND 99) NOT VALID;--> statement-breakpoint
ALTER TABLE "lists" DROP CONSTRAINT "lists_ratio_range", ADD CONSTRAINT "lists_ratio_range" CHECK ("ratio" BETWEEN 2 AND 99) NOT VALID;
