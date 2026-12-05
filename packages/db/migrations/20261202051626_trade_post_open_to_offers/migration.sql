-- A lock this migration waits on would queue every later reader of trade_post behind it, so give
-- up after 3 s instead (the setting lasts to the end of the migrate transaction); rerun at a quiet time.
SELECT set_config('lock_timeout', '3s', true);--> statement-breakpoint
ALTER TABLE "trade_post" ADD COLUMN "open_to_offers" boolean DEFAULT true NOT NULL;--> statement-breakpoint
-- The build live while this runs still writes only "user".only_wanted_offers, so
-- trade_post_open_to_offers_reconcile runs this again once the build that writes both is live.
UPDATE "trade_post" p SET "open_to_offers" = false FROM "user" u WHERE u."id" = p."user_id" AND u."only_wanted_offers";
