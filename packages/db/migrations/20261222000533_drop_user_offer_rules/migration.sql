-- auth-schema.ts lost user.only_wanted_offers and user.allow_collection_asks in
-- 20261205022151_retire_user_offer_rules, and no live build reads them: each post's
-- trade_post.open_to_offers holds the rule since post-offer-rules deploy B. DROP COLUMN takes "user"
-- ACCESS EXCLUSIVE, which every signed-in request queues behind, so give up after 3 s; rerun at a
-- quiet time. IF EXISTS: a database may already lack the columns.
SELECT set_config('lock_timeout', '3s', true);--> statement-breakpoint
ALTER TABLE "user" DROP COLUMN IF EXISTS "only_wanted_offers", DROP COLUMN IF EXISTS "allow_collection_asks";
