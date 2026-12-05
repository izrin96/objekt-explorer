-- A lock this migration waits on would queue every later reader of trade_post behind it, so give
-- up after 3 s instead (the setting lasts to the end of the migrate transaction); rerun at a quiet time.
SELECT set_config('lock_timeout', '3s', true);--> statement-breakpoint
ALTER TABLE "trade_post" ADD COLUMN "name" text;--> statement-breakpoint
ALTER TABLE "trade_post" ADD CONSTRAINT "trade_post_name_length" CHECK ("name" IS NULL OR char_length("name") BETWEEN 1 AND 60);