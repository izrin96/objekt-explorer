ALTER TABLE "offer" ADD COLUMN "receive_address" citext;--> statement-breakpoint
ALTER TABLE "trade" ADD COLUMN "receive_a" citext;--> statement-breakpoint
ALTER TABLE "trade" ADD COLUMN "receive_b" citext;