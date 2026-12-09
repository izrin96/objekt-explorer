# indexer

Subsquid processor that writes production data, so changes here are small, targeted, and agreed with the user before they are made. Proposals for broad refactors go to the user as optional, low-priority items. Known and deliberately left alone: the per-event `ctx.store.get` lookups in `src/main.ts`, and COMO self-transfers (`from === to`) adding the value when the owner is not already buffered in the chunk.

## Chain

Cosmo moved from Abstract to Base on 2026-12-07 and the indexer reads Base (chain 8453) from `START_BLOCK` 62,393,001, Cosmo's first Base block. Everything before it (Polygon, then Abstract) is already in the database, with its addresses rewritten to Base wallets through `address_map` and its Abstract block numbers stored minus 100,000,000 (`packages/db/AGENTS.md`, Indexer data), so every stored height sorts below a Base one. The contracts are `Addresses` in `@repo/lib`; `COMO_LEDGER` receives a copy of every COMO mint and, like every `Addresses` value, is never a COMO holder (`EXCLUDE` in `src/main.ts`).

## Re-mints

Cosmo minted every unspun objekt again on Base with the same token id. A mint of a token whose objekt is already recorded (with a collection, and not held) is a re-mint, never a mint: it fetches no Cosmo metadata and reads no chain transferability, so the objekt keeps its mint time, serial, collection and transferable. `src/remint.ts` decides it from the recorded owner, the receiver and `address_map`:

- owner = receiver: nothing is written.
- owner is the spin address (or the null address), an `address_map` key whose `base_address` is another wallet, or some entry's `base_address`: a transfer from the owner (a key rewritten to its `base_address`) to the receiver, through the normal path for a known objekt (moved, `received_at` set, outbox row, live publish).
- owner is a key whose `base_address` is the receiver: the owner moves, nothing else.
- owner is in no entry: the entry owner → receiver is inserted (`source` `remint`, `applied_at` null, for the worker's `address-map` job) and the owner moves, with no transfer row and `received_at` unchanged. A receiver that is the spin address never becomes an entry.

Each chunk reads the objekts of its mints in one query and the map rows of their owners in two, since the per-event lookups would dominate 16M re-mints. `base_address` is not unique. `address_map.id` is a generated copy of `abstract_address`, there only so Subsquid's rollback of a hot insert (`DELETE … WHERE id`) finds the row.

The worker's `address-map` job writes `transfer`, `objekt` and `vote` while the indexer runs: per entry, one READ COMMITTED transaction with `lock_timeout` 10 s that rewrites the entry's Abstract address to its Base address and stamps `applied_at` (`apps/worker/AGENTS.md`, Chain move, Late entries). It never touches an entry whose Abstract address a `squid_processor.hot_change_log` row names, so a fork undoes nothing the job already rewrote. A batch that meets one of its rows fails with SQLSTATE 40001 and the store retries it without logging; Postgres's error log shows it (measured on a scratch database: one retry per overlap).

## User operations

Every Cosmo transaction on Base is an ERC-4337 user operation: the transaction goes to the EntryPoint (`src/abi/entry-point.ts`), the account's `execute` or `executeBatch` makes the call, and the objekt contract emits no event for a transferability change. So besides the transactions sent straight to the objekt and gravity contracts, the processor takes every `UserOperationEvent` paid by Cosmo's paymaster with its transaction, and `src/contract-calls.ts` reads `batchUpdateObjektTransferability` and `reveal` from both: an operation counts only when its `(sender, nonce)` has an event with `success` true (`src/user-operations.ts`), and a call takes the block, index and hash of the transaction carrying it. The calls are ordered by block and transaction index, since `handleTransferabilityUpdates` applies them in order. A transaction to the EntryPoint is never one sent straight to a contract, so no change is read twice.

## Missing metadata

`collection`, `objekt` and `transfer` hold only metadata-backed rows. When Cosmo's metadata fetch fails for a token with no objekt, its transfer goes to `pending_transfer` (same id, plus block and log position), and every later transfer of a held token follows it there, even when its own fetch succeeds, so the mint replays first (`src/hold.ts`). A known objekt keeps its collection on a failed fetch; one with no collection is held like a new token. Held transfers get no outbox row and no live publish; the worker's `fix-collection` job replays them (`apps/worker/AGENTS.md`, Held transfers). Every transfer but a re-mint fetches metadata: there is no flag to skip it.

## Transferability at mint

A new objekt's `transferable` comes from `isObjektTransferable` at its mint block, never from Cosmo's metadata, whose v3 value `normalizeV3` guesses from the class. `src/mint-transferability.ts` makes one Multicall3 `aggregate3` per block with mints, pinned by block hash, through `ctx._chain.client`: that is the ingestion client, so each call counts against `RPC_RATE_LIMIT`. Below `MULTICALL3_DEPLOY_BLOCK` (5,022 on Base, so never from `START_BLOCK`) it reads one token per `eth_call`. A held mint stores the value as a pending `transferability_update` at the mint's position, which the worker's replay applies. Cosmo often sends `batchUpdateObjektTransferability(false)` for a token id a few blocks before minting it, and `isObjektTransferable` reads true after that mint although such objekts never move (1 of 7,447 moved, against 17% of transferable siblings, checked 2026-11-16). So when a change at or before the read block and the read disagree, false wins (`transferableAfterRead`), and only a change after the read block can turn an objekt true. A held mint's row still carries the read alone, so the replay takes it over an earlier false: a known gap. A token first seen on a non-mint transfer (a run from a late `START_BLOCK`) is read at that transfer's block. A failed read, or a return that is not one bool word, fails the batch and Subsquid retries it; the codec reads an empty return as `true`, so keep the word check. A run needs an RPC with state back to `START_BLOCK` (`base-rpc.publicnode.com` had it on 2026-12-08). Re-mints read nothing (Re-mints). Rows recorded before this rule are corrected by the worker's `script/fix-transferability.ts`. The worker also writes `transferable` from connected accounts' Cosmo reads, under `fix-transferability`'s guards plus "not received since the read" (`apps/worker/AGENTS.md`, Cosmo objekt data), and `fix-transferability` holds those values.

## Schema changes

1. `schema.graphql`, then the matching TypeORM model in `src/model/generated/`.
2. A Subsquid migration in `db/migrations/` (`<timestamp>-Data.js`), written by hand.
3. Anything Drizzle-owned (columns or indexes the app adds on top) goes in `packages/db/indexer-migrations/` as hand-written SQL; see `packages/db/AGENTS.md`.
4. Mirror the result in `packages/db/src/indexer/schema.ts`.

The indexer applies both migration sets on start (`start` runs `squid-typeorm-migration apply`, then `migrate-drizzle`).

## Staff colours on `collection`

The web writes staff colours onto `collection` (`text_color`, `background_color` and their Drizzle-owned `source_*` columns; `packages/db/AGENTS.md`, Collection colours), under a row lock, while `handleCollection`'s upsert writes every model column back with the values it loaded. A staff save survives that only because each batch runs SERIALIZABLE (`TypeormDatabase` with no isolation level): a row changed after the batch began fails the upsert with 40001, and Subsquid reruns the batch, reloading the staff colour. Keep the batch SERIALIZABLE or REPEATABLE READ. The `source_*` and `*_color_pinned` columns are in `schema.graphql` and the model, like the `processed*` columns, so a generated Subsquid migration never drops them; nothing in the indexer sets them, and the pins stay nullable so a new row's upsert can write NULL. Never write `text_color` or `background_color` of an existing row whose source column is set (for example by adding a colour to `collectionFields`): `collection_staff_colors` would fail that batch on every retry. After a resync from scratch staff colours are not restored by any job or script (the history stays in `mod_audit`; staff save each colour again; the removed script is in git before commit `516b2b3e`).

The worker's `collection-media` job also writes `front_media`, `has_audio`, and `back_image`, `accent_color` and `text_color` on existing rows (`apps/worker/AGENTS.md`, Collection media). `front_media` holds only our bucket's URL, never Cosmo's. `band_image_url` stays unwritten, so the web's hardcoded band map shows. Never add these columns to `collectionFields`.

## Resync scope

`START_BLOCK` (`src/env.ts`) defaults to Cosmo's first Base block, 62,393,001, and Base makes about five blocks a second. Production sets it to 67,098,000: before the first COMO mint at 67,098,261 the three contracts emitted only setup events and one objekt mint (token 246722, block 64,161,910), so a reset state walks no empty stretch. The runner starts from the higher of its saved height and `START_BLOCK`. There is no resync from scratch any more: the Polygon and Abstract history exists only in the database (and its backups), so restore a backup rather than truncating.

Every block comes over `RPC_ENDPOINT`, about 1.1 requests a block, and the processor treats a rate-limit error returned inside a JSON-RPC reply as fatal: the container exits, swarm restarts it, and it resumes from the saved height. Lower `RPC_RATE_LIMIT` when that repeats. The endpoint must answer `eth_getLogs` with no address, full blocks, and `eth_call` at an old block. At the head the chain makes five blocks a second and `RPC_RATE_LIMIT=10` reads about six, so a stop is recovered at one block a second: ten minutes down takes most of an hour. Raise the limit until it is back at the head.

Stop the worker, or its verifier, for a resync, restore or switch of the database it reads: its offer upkeep cancels offers whose objekts the indexer has not reached, and those cancels are final.

## Production database

Postgres 18 on a Dokploy swarm service with its data on a named volume: **Reload** is safe, **Rebuild** is not. `pg_stat_statements` is installed; read it before any index decision. Build production indexes `CONCURRENTLY` by hand, then record the same change in `packages/db/indexer-migrations/` as `CREATE INDEX IF NOT EXISTS` or `DROP INDEX IF EXISTS`, so it is a no-op there and a fresh database gets the same index set (`20261104000000_match_prod_indexes` holds those made before).
