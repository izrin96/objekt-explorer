-- A lock this migration waits on would queue every later reader of offer_item behind it, so give up
-- after 3 s instead (the setting lasts to the end of the migrate transaction); rerun at a quiet time.
SELECT set_config('lock_timeout', '3s', true);--> statement-breakpoint
ALTER TABLE "offer_item" ADD COLUMN "gone" boolean DEFAULT false NOT NULL;
