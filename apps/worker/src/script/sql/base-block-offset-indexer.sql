-- Moves every stored Abstract block height 100,000,000 down, so it sorts below every Base height
-- (openspec `base-chain-migration`, design Decision 6). Base heights (67.5M on 2026-12-08) are
-- below the stored Abstract ones (up to 90.2M), and every reader compares stored heights with each
-- other or with `squid_processor.status`, which restarts near 62.4M on Base. Order within Abstract
-- is kept, and int4 holds the result.
--
-- Run it once, on the indexer database, only after `apply-address-map --indexer` and only BEFORE
-- the Base indexer starts (Migration Plan step 5, before step 8): `WHERE … > 0` makes a second run
-- a no-op only while every positive height is an Abstract one. Once Base rows exist, a positive
-- height is a Base height, and this would move it too.
--
--   psql "$INDEXER_DATABASE_URL" -v ON_ERROR_STOP=1 -f src/script/sql/base-block-offset-indexer.sql
--
-- The app database has its own file, base-block-offset-app.sql.

BEGIN;
UPDATE transferability_update SET block_number = block_number - 100000000 WHERE block_number > 0;
UPDATE vote SET block_number = block_number - 100000000 WHERE block_number > 0;
UPDATE pending_transfer SET block_number = block_number - 100000000 WHERE block_number > 0;
UPDATE list_event_outbox SET block_number = block_number - 100000000 WHERE block_number > 0;
COMMIT;
