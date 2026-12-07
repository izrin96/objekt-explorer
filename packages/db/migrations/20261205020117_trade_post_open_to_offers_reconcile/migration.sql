-- A lock this migration waits on would queue every later writer of lists behind it, so give up
-- after 3 s instead (the setting lasts to the end of the migrate transaction); rerun at a quiet time.
SELECT set_config('lock_timeout', '3s', true);--> statement-breakpoint
-- Stops post writers inserting a row mid-statement. Every trade_post writer starts with
-- lockTradeLists (FOR UPDATE, ROW SHARE), so EXCLUSIVE waits for those in flight and stops new ones
-- before they touch trade_post. SHARE would deadlock: deleteList holds its lists rows and has
-- written its trade_post rows, then its DELETE waits on this lock while the UPDATE waits on its rows.
LOCK TABLE "lists" IN EXCLUSIVE MODE;--> statement-breakpoint
-- trade_post_open_to_offers' backfill again: the build live during that migration wrote only
-- "user".only_wanted_offers, so rows it inserted or switched then may disagree. The build that
-- dual-writes keeps every other row at the inverse, so this changes only those.
UPDATE "trade_post" p SET "open_to_offers" = NOT u."only_wanted_offers" FROM "user" u WHERE u."id" = p."user_id" AND p."open_to_offers" IS DISTINCT FROM (NOT u."only_wanted_offers");
