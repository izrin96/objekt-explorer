-- Moves every stored Abstract chain height 100,000,000 down, so it sorts below every Base height
-- (openspec `base-chain-migration`, design Decision 6): the app database's half of
-- base-block-offset-indexer.sql, which says why. `superseded_block` is null on a record that was
-- never superseded, and `WHERE … > 0` leaves nulls alone.
--
-- Run it once, on the app database, only BEFORE the Base indexer starts (Migration Plan step 5,
-- before step 8): once the worker records Base heights, a positive height is a Base one, and a
-- second run would move it too.
--
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f src/script/sql/base-block-offset-app.sql

BEGIN;
UPDATE cosmo_objekt SET chain_height = chain_height - 100000000 WHERE chain_height > 0;
UPDATE cosmo_transferable SET chain_height = chain_height - 100000000 WHERE chain_height > 0;
UPDATE cosmo_transferable SET superseded_block = superseded_block - 100000000 WHERE superseded_block > 0;
COMMIT;
