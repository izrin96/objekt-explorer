-- Records only that auth-schema.ts no longer has user.only_wanted_offers and allow_collection_asks:
-- the offer rule now lives on each post (trade_post.open_to_offers). The columns stay in the
-- database, NOT NULL DEFAULT false so Better Auth's user insert works without them, until
-- drop_user_offer_rules drops them in a migrate run of its own (DROP COLUMN IF EXISTS), once web
-- and a worker rebuilt from this build are both live.
SELECT 1;
