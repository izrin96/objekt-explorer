-- A lock this migration waits on would queue every later reader of offer behind it, so give up
-- after 3 s instead (the setting lasts to the end of the migrate transaction); rerun at a quiet time.
SELECT set_config('lock_timeout', '3s', true);--> statement-breakpoint
ALTER TABLE "offer" ADD COLUMN "ask_count" integer;--> statement-breakpoint
ALTER TABLE "offer" ADD COLUMN "ask_amount" numeric(12,2);--> statement-breakpoint
ALTER TABLE "offer" ADD COLUMN "ask_currency" varchar(10);--> statement-breakpoint
ALTER TABLE "offer" ADD COLUMN "ask_unpriced" integer;--> statement-breakpoint
ALTER TABLE "offer" ADD CONSTRAINT "offer_ask_count_positive" CHECK ("ask_count" > 0);--> statement-breakpoint
ALTER TABLE "offer" ADD CONSTRAINT "offer_ask_one_kind" CHECK ("ask_count" IS NULL OR "ask_currency" IS NULL);--> statement-breakpoint
ALTER TABLE "offer" ADD CONSTRAINT "offer_ask_money_complete" CHECK (("ask_currency" IS NULL) = ("ask_unpriced" IS NULL) AND ("ask_amount" IS NULL OR "ask_currency" IS NOT NULL) AND ("ask_currency" IS NULL OR "ask_amount" IS NOT NULL OR "ask_unpriced" > 0));--> statement-breakpoint
ALTER TABLE "offer" ADD CONSTRAINT "offer_ask_money_range" CHECK ("ask_amount" >= 0 AND "ask_unpriced" >= 0);