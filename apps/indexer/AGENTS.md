# indexer

Subsquid processor that writes production data: keep changes small, targeted, and agreed with the user first; offer broad refactors as optional, low-priority items. Known and left alone on purpose: the per-event `ctx.store.get` lookups in `src/main.ts`, and COMO self-transfers (`from === to`) adding the value when the owner is not already buffered in the chunk.

## Chain

The indexer reads Base. Everything before Cosmo's move on 2026-12-07 (Polygon, then Abstract) exists only in the database, with addresses rewritten to Base wallets through `address_map` and Abstract heights stored minus 100,000,000 (`packages/db/AGENTS.md`, Indexer data), so every stored height sorts below a Base one. The record also holds the 807,027 objekts the spin address kept on Polygon and Cosmo never re-minted (restored 2026-12-11 from the owner's dumps, `apps/worker/docs/chain-move.md`, Polygon spin pool); a win from that pool is a known objekt, so it becomes a transfer from the spin address.

## Re-mints

`src/remint.ts` (`decideRemint` and its tests) decides a Base mint of a token already recorded. Each chunk reads its mints' objekts and their owners' map rows in batch queries, since per-event lookups would dominate 16M re-mints.

A re-mint takes `isObjektTransferable` at its block (`transferableAtRemint`), on every decision, `skip` included: after the `address-map` job has moved an account, its later re-mints are all `skip`. Only a re-mint to the spin address keeps the stored value. A read that changes the value also inserts an applied `transferability_update` row at that block; without it the worker writes an older Cosmo read back over the re-mint. Abstract-era rows (negative heights) never count against the read.

The worker's `address-map` job rewrites `transfer`, `objekt` and `vote` while the indexer runs, skipping entries named in `hot_change_log`. An overlap shows as a silent 40001 retry, visible only in Postgres's error log.

## User operations

Every Cosmo transaction on Base is an ERC-4337 user operation, and the objekt contract emits no event for a transferability change. So `src/contract-calls.ts` reads `batchUpdateObjektTransferability` and `reveal` from Cosmo-paymaster user operations as well as direct transactions. Invariants: an operation counts only when its `(sender, nonce)` event has `success` true; calls are ordered by block and transaction index, since `handleTransferabilityUpdates` applies them in order; no change is read twice.

## Missing metadata

A failed metadata fetch holds the transfer in `pending_transfer` (`src/hold.ts`); the worker's `fix-collection` job replays it (`apps/worker/docs/trade-verifier.md`, Held transfers). Every transfer but a re-mint fetches metadata, with no flag to skip it.

## Transferability at mint

- A new objekt's `transferable` comes from `isObjektTransferable` at its mint block, never from Cosmo's metadata, whose v3 value guesses from the class.
- `src/mint-transferability.ts` makes one Multicall3 call per block through the ingestion client, so each call counts against `RPC_RATE_LIMIT`.
- Cosmo often sends `batchUpdateObjektTransferability(false)` a few blocks before a mint, and such objekts never move, so false wins over the read (`transferableAfterRead`).
- Known gap: a held mint's row carries the read alone, so the replay takes it over an earlier false.
- The codec reads an empty `eth_call` return as `true`, so keep the one-bool-word check that fails the batch.
- A run needs an RPC with state back to `START_BLOCK`.
- Base answers `false`, without failing, for a token id it has not minted. A value means something only from the token's mint or re-mint block on, so never compare a not-yet-re-minted objekt with the chain (`fix-transferability` asks `ownerOf` first).
- Older rows are corrected by the worker's `script/fix-transferability.ts`, which also holds values the worker wrote from Cosmo reads (`apps/worker/docs/cosmo-objekts.md`, Cosmo objekt data).

## Schema changes

1. `schema.graphql`, then the matching TypeORM model in `src/model/generated/`.
2. A hand-written Subsquid migration in `db/migrations/` (`<timestamp>-Data.js`).
3. Drizzle-owned columns or indexes go in `packages/db/indexer-migrations/` as hand-written SQL.
4. Mirror the result in `packages/db/src/indexer/schema.ts`.

`objekt_variant` is Drizzle-owned and written by the worker alone (`apps/worker/docs/reprints.md`, Reprints). It is a table and not a column on `objekt`, because the model's upsert writes back every column it loaded and could undo the worker's write.

## Staff colours on `collection`

The web writes staff colours onto `collection` under a row lock while `handleCollection`'s upsert writes back every model column it loaded. A staff save survives only because each batch runs SERIALIZABLE: a row changed after the batch began fails with 40001 and Subsquid reruns the batch. Keep the batch SERIALIZABLE or REPEATABLE READ.

- The `source_*` and `*_color_pinned` columns stay in `schema.graphql` and the model so a generated migration never drops them; the pins stay nullable so a new row's upsert can write NULL.
- `collectionFields` carries no colour or media column: a colour written over a set source column fails `collection_staff_colors` on every retry, and the media columns belong to the worker's `collection-media` job. `front_media` holds only our bucket's URL; `band_image_url` stays unwritten so the web's band map shows.
- After a resync from scratch no job restores staff colours; the history is in `mod_audit`.

## Resync scope

Production sets `START_BLOCK` to 67,098,000, just before the first COMO mint, so a reset walks no empty stretch. There is no resync from scratch: the Polygon and Abstract history exists only in the database and its backups, so restore a backup rather than truncating.

RPC: about 1.1 requests a block. A rate-limit error inside a JSON-RPC reply crashes the container, which restarts from the saved height; lower `RPC_RATE_LIMIT` if it repeats, and raise it to catch up after a stop (at `10`, ten minutes down takes most of an hour). The endpoint must serve addressless `eth_getLogs`, full blocks, and `eth_call` at an old block.

Stop the worker, or its verifier, for a resync, restore or switch of the database it reads: its offer upkeep cancels offers whose objekts the indexer has not reached, and those cancels are final.

## Production database

Postgres 18 on a Dokploy swarm service with its data on a named volume: **Reload** is safe, **Rebuild** is not. Read `pg_stat_statements` before any index decision. Build production indexes `CONCURRENTLY` by hand, then record the change in `packages/db/indexer-migrations/` as `CREATE INDEX IF NOT EXISTS` or `DROP INDEX IF EXISTS`, so a fresh database gets the same index set.
