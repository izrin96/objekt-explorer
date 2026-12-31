-- While this waits for trade_post, every later reader and writer of it queues behind it, so give up
-- after 1 s (the setting lasts to the end of the migrate transaction); rerun at a quiet time.
SELECT set_config('lock_timeout', '1s', true);--> statement-breakpoint
ALTER TABLE "trade_post" DROP CONSTRAINT "trade_post_ratio_both", ADD CONSTRAINT "trade_post_ratio_both" CHECK (("ratio_give" IS NULL) = ("ratio_get" IS NULL) OR ("ratio_give" = 1 AND "ratio_get" IS NULL));