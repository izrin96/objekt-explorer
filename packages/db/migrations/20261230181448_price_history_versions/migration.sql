-- Give up after 2 s, since every later read and write queues behind this wait. The hourly job holds
-- the table from :05, so run it between :10 and :55.
SELECT set_config('lock_timeout', '2s', true);--> statement-breakpoint
ALTER TABLE "collection_price_history" ADD COLUMN "original_floor_usd" real;--> statement-breakpoint
ALTER TABLE "collection_price_history" ADD COLUMN "original_median_usd" real;--> statement-breakpoint
ALTER TABLE "collection_price_history" ADD COLUMN "original_listing_count" integer;--> statement-breakpoint
ALTER TABLE "collection_price_history" ADD COLUMN "reprint_floor_usd" real;--> statement-breakpoint
ALTER TABLE "collection_price_history" ADD COLUMN "reprint_median_usd" real;--> statement-breakpoint
ALTER TABLE "collection_price_history" ADD COLUMN "reprint_listing_count" integer;