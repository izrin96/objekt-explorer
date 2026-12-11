# Design

## Context

See proposal.md for why. What shapes the approach, all checked on 2026-12-08 against Base (`base-rpc.publicnode.com`), Abstract and production, read-only:

- **Production indexer** is frozen at the Abstract snapshot: `squid_processor.status` height 90,212,158, 23.8M objekts (7.67M at the spin address), 42.9M transfers (8.97M of them Polygon-era, before 2025-04-18). No non-mint transfer after 01:00:00 UTC on 2026-12-07; the last seven rows are the mints of 31,619,881 to 31,619,887. So `objekt.owner` today is the snapshot.
- **The Polygon → Abstract move** (April 2025) was merged the same way this design does it, and left no re-mint rows in `transfer`: an objekt minted in 2024 has one mint row, dated 2024. Addresses changed then too. Checked on 2026-12-08 against the owner's pre-merge dump (`backup_test.sql`) and his merge script:
  - The map was the majority Abstract receiver per Polygon owner over 6,376,734 re-minted objekts: 230,398 wallets, 80 with a token re-minted to someone else (99 tokens), 4 Abstract wallets each receiving two Polygon wallets.
  - Every one of the 6,376,734 Abstract rows it deleted was a mint; 8,967,439 Polygon rows were copied, which production still holds.
  - Polygon addresses with no map entry were stored as an empty string: 1,168 rows with `from = ''` and 1,168 with `to = ''` in production today. This design leaves an unmapped address as it is instead.
  - The 99 changed-person tokens got no transfer row, so their history ends at one person and the objekt belongs to another. Decision 2 records that transfer this time.
  - 2,005,557 Polygon rows of 813,509 objekts that were never re-minted on Abstract (807,038 of them sends to the spin address) were not copied. They are still in the dump's `transfer_old`.
- **Spun objekts are not re-minted on Base either**: the spin address holds 8 objekts on Base and 7,669,379 on Abstract, which equals production's count. The spin address is the same on every chain and is no map key, so those rows and their history stay untouched by the rewrite.
- **Base contracts**: objekt `0xfff1b07ea8439d571c35dd36e942c66e3f63f56c` (`name()` Objekt, `symbol()` OBJEKT), COMO `0x15dce03f0e2e8bdb6f3b0e737cf7c38f7fea7f5b`, gravity `0x06e4f92d6284d12848ff4fa2e9394236bdf2ec12`, COMO ledger `0xb85d3e4315ee17cb4862b8b406617d3f4ceae0de`, Multicall3 at the usual address, EntryPoint v0.8 `0x4337084d9e255ff0702461cf8895ce9e3b5ff108`, Cosmo's paymaster `0x40fd1490807886b2f8bb2b8d519d122dddf6e44e`. First Cosmo block 62,393,001 (2026-11-26 04:56 UTC). Gravity's `Voted` topic equals the one in `src/abi/gravity/events.ts`.
- **Every Cosmo transaction on Base is a user operation**: a sampled mint's transaction goes to the EntryPoint with selector `0x765e827f` (`handleOps`), and its receipt holds a `UserOperationEvent` (`0x49628fd1…`) whose third topic is the paymaster. `processor.addTransaction({ to: [OBJEKT] })` and `{ to: [GRAVITY] }` would match nothing.
- **Base produces a block about every 0.2 s** (3.38M blocks between 2026-11-30 07:12 and 2026-12-08 03:02). Base heights (67.5M now) are below the stored Abstract heights (up to 90.2M) and will pass them in about 52 days.
- **The map** built on 2026-12-08 from two tokens per wallet: 632,964 wallets, 1:1. 23 wallets had their two tokens in different Base wallets; in all 23 one side was another wallet's new wallet, so the other side is theirs. Cosmo re-minted some tokens to a person other than the chain owner, so the count of such tokens is at least 23 and otherwise unknown. 99,443 wallets (504,790 objekts) have nothing on Base.
- **The app database** is already drifting: `cacheUsers` (`packages/lib/src/server/user.ts:89`) gives a nickname whose address changed a new `user_address` row and nulls `nickname`, `cosmo_id` and `last_cosmo_check` on the old one. 18,390 profiles were split that way by 2026-12-08. The owner's dump of 2026-12-07 01:12 UTC is the only record of nickname → Abstract address for them.
- **Sizes**: `transfer` 10 GB table + 29 GB indexes, `objekt` 2.9 GB + 11 GB, database 54 GB, on a 118 GB disk.
- `apps/indexer/AGENTS.md`: the indexer writes production data, changes are small and agreed, per-event `ctx.store.get` lookups are left alone, each batch stays SERIALIZABLE.

## Goals / Non-Goals

**Goals:**

- After the cutover every read works unchanged: a mapped person's profile, history and holdings sit under one Base address.
- Each step leaves the site consistent, so it can stay up between steps.
- Every write to production is one the owner runs, is re-runnable, and has a rollback up to the point the Base indexer starts.

**Non-Goals:**

- A `chain` column on any table. The offset in Decision 6 and the rewrite make one unnecessary.
- Making the map exact per token before the indexer runs. The indexer's own read of every Base mint is the per-token truth (Decision 2).
- Speeding up the indexer's per-event lookups in general.
- Restoring objekts spun on Polygon. It can be done later from `transfer_old` in the owner's `backup_test.sql`; the owner put it on hold on 2026-12-08.

## Decisions

### 1. Rewrite first, index second

Order: stop indexer and worker → build the map → rewrite the indexer database → rewrite the app database → reset the Subsquid status → start the Base indexer.

After the rewrite `objekt.owner` already holds Base addresses, so the indexer's re-mint rule (Decision 2) is a comparison with no map lookup in the common case, and a re-mint to a different person is recorded with a Base `from` that never needs a second rewrite.

*Alternative: index Base first and let the indexer build the map from the re-mints.* Rejected: for the hours of catch-up, owners would be Base addresses and history Abstract ones, and every changed-person transfer would be written with an Abstract `from` to rewrite later.

### 2. The re-mint rule

In `main.ts`, a transfer with `from = NULL` whose token already has an objekt row is a re-mint. With `owner` the recorded owner and `to` the receiver:

| Case | Action |
| --- | --- |
| `owner = to` | nothing: no transfer row, no outbox row, no publish, objekt untouched |
| `owner` is the spin address | transfer row `SPIN → to`, objekt moved as usual |
| `owner` is a key of `address_map` with a different `base_address`, or is no key and is some entry's `base_address` | transfer row `owner → to` (`owner` rewritten through the map when it is still a key), objekt moved as usual |
| `owner` is neither key nor value of the map | insert `address_map (owner → to, source 'remint', applied_at null)`, set `objekt.owner = to`, no transfer row, `received_at` untouched |

Re-mints skip `fetchMetadata` and `readTransferability`: 16M Cosmo metadata requests would take days and invite a block. To make that possible the chunk loop resolves known objekts first, with one `In(...)` query per chunk for the tokens of its `from = NULL` transfers, and only then fetches metadata and chain reads for the rest. This is the one place the per-event lookup is batched, because 16M single `get`s would dominate the catch-up.

The rule lives in a pure module (`src/remint.ts`: `decideRemint({ owner, to, mapped })`) with tests, as `hold.ts` does.

A transfer row written by the rule goes through the normal path, so it gets an outbox row and the list events of a real ownership change. That is correct: the objekt did leave that person.

*Alternative: record the Base mint as a second mint row.* Rejected: `transfer` documents one mint per objekt (`packages/db/AGENTS.md`, Indexer data), and mint counts, rarity, spin-reward pairing and the profile's mint filter all read `from = NULL`.

### 3. User operations

Add one log filter: EntryPoint, topic0 `UserOperationEvent`, topic3 the paymaster, with `transaction: true`. The parser decodes the parent transaction's `handleOps(PackedUserOperation[], address)`, and for each operation whose `(sender, nonce)` matches a `UserOperationEvent` with `success = true`, decodes the account call (`execute(address,uint256,bytes)` or the batch form) and keeps inner calls whose target is the objekt contract with `batchUpdateObjektTransferability`, or the gravity contract with `reveal`. `transactionIndex` and the hash come from the parent transaction, so `transferableAfterRead` orders them as before. The existing direct-transaction filters stay: an admin wallet may still call the contracts directly.

The account's `execute` and batch selectors are read from a real Cosmo operation during task 3.1, not assumed.

*Alternative: traces.* Rejected: the public RPCs do not serve them and Subsquid's RPC ingestion would need a debug endpoint.

*Alternative: `addTransaction({ to: [ENTRYPOINT] })`.* Rejected: it returns every user operation on Base.

### 4. The map table

`address_map` in the indexer database, Drizzle-owned (hand-written SQL in `packages/db/indexer-migrations/`, mirrored in `packages/db/src/indexer/schema.ts`): `abstract_address text primary key`, `base_address text not null` (indexed, not unique: the 2025 move put two Polygon wallets into one Abstract wallet four times, and a late re-mint that does the same must not fail the indexer's batch; `build-address-map` still reports any such pair), `source text not null` (`objekt`, `nickname`, `remint`, `refresh`), `created_at`, `applied_at timestamptz`. The indexer writes it through a TypeORM model, like `pending_transfer`. It sits in the indexer database because the indexer must read and extend it inside its batch transaction; the worker scripts hold both connections and carry it to the app database's rewrite.

No existing table fits: `address_link_event` is the app's history of who linked a profile, keyed by site account.

### 5. Building the map

`apps/worker/src/script/build-address-map.ts`, the script form of the 2026-12-08 run:

1. From the indexer: each non-spin owner with its smallest and largest token id.
2. `ownerOf` for those tokens on Base through Multicall3 `aggregate3`, pinned at one block, 800 calls per request.
3. Both agree → entry. They differ and exactly one side is no other wallet's new wallet → that side, and the pair is logged. Otherwise no entry.
4. Nickname pairs from a file the owner extracts from the 2026-12-07 dump (`address`, `nickname`) against production `user_address`: fills wallets with no objekts, and any disagreement with step 3 removes the entry and is reported.

It prints the report and writes nothing without `--apply`; with it, it inserts into `address_map` with `ON CONFLICT DO NOTHING`.

### 6. Abstract block numbers move down by 100,000,000

One statement per column subtracts 100,000,000 from every stored Abstract height: `transferability_update.block_number`, `vote.block_number`, `pending_transfer.block_number`, `list_event_outbox.block_number` in the indexer database, and `cosmo_objekt.chain_height`, `cosmo_transferable.chain_height` and `superseded_block` in the app database. Order within Abstract is kept, every Abstract position sorts below every Base one, and `int4` holds the result. No reader changes: `collection.ts`, `drain.ts`, `collection-media/transferable.ts`, `fix-transferability.ts` and `cosmo-objekt-plan.ts` all compare stored heights with each other or with the indexer's height.

*Alternative: a chain column and composite ordering.* Rejected: six readers and three scripts to change for a comparison that only has to say "older".

### 7. Rewriting the indexer database

`apps/worker/src/script/apply-address-map.ts --indexer`, two modes:

- **Bulk** (first run, about 633,000 entries touching nearly all 42.9M rows): build `transfer_new` as `SELECT … COALESCE(mf.base_address, t."from"), COALESCE(mt.base_address, t."to") … FROM transfer t LEFT JOIN address_map mf … LEFT JOIN address_map mt …`, create the indexes and constraints of `transfer` on it by the names production holds (`pg_indexes`, compared against `indexer-migrations/20261104000000_match_prod_indexes`), then swap the names in one transaction and drop the old table after the owner checks counts. `objekt.owner` and `vote."from"` are updated in place in batches by primary-key range (16M and under 1M rows), with a `VACUUM` after.
- **Targeted** (late entries, `applied_at IS NULL`): per entry, `UPDATE` through `idx_transfer_from_ts_id`, `idx_transfer_to_ts_id` and the objekt owner index.

Both stamp `applied_at`. The bulk mode needs about 40 GB free; task 5.1 measures it, and if it is not there the bulk mode falls back to batched in-place updates with a vacuum between batches, slower but bounded.

`como_balance` is truncated instead of rewritten: Base's COMO events from block 62,393,001 give the full balance. `COMO_LEDGER` joins `Addresses`, which is what `EXCLUDE` in `main.ts` reads.

*Alternative: `UPDATE transfer` in one statement.* Rejected: it rewrites every row and all twelve indexes in place, doubling 39 GB with no way to stop halfway.

### 8. Rewriting the app database

`apply-address-map.ts --app`, one transaction, reading the entries from the indexer connection into a temporary table:

- `user_address`: where a row exists at the new address, copy its `nickname`, `cosmo_id` and `last_cosmo_check` onto the old row, delete the new row, then set the old row's address. Lists, pins and locks made under the new address since the freeze already name it and stay. Both rows linked to different accounts: skip the entry and report it.
- `lists.profile_address`, `pins.address`, `locked_objekts.address`, `address_link_event.address`: plain updates. A unique conflict on `pins` or `locked_objekts` (the same token pinned under both addresses) keeps the old-address row.
- `trade_leg.from_addresses` / `to_addresses`: rewritten on legs with no `transfer_id` yet; verified legs keep the addresses they were verified with.
- `cosmo_session`: opened with the old address in the AAD and sealed again with the new one (`COSMO_SESSION_KEY`), `cosmo_address` updated. A row that does not open is marked dead through the existing columns.
- `mod_audit` payloads are history and stay.

The `cosmo_session` AAD is `cosmo_session:<user_id>:<lowercased address>` (`packages/db/AGENTS.md`, Cosmo sessions); the script uses the existing seal and open helpers rather than its own crypto.

### 9. Nickname refresh moves instead of splitting

`cacheUsers` takes an optional `cosmoId` per value. In the address-change branch of `fetchUserByIdentifier` (`packages/api/src/services/profile.ts:153`), when the cached row's `cosmo_id` is set and equals the id Cosmo returned, the row's address is updated in place, with `lists.profile_address`, `pins.address` and `locked_objekts.address` in the same transaction, and `address_map` gains the pair (`source 'refresh'`, unapplied) so the indexer history follows on the next targeted apply. Any other case keeps today's split.

This ships before the rewrite: it stops new splits among profiles whose `cosmo_id` survived. Profiles already split have lost it, and Decision 8 merges those.

### 10. Chain constants

`Addresses.OBJEKT`, `COMO`, `GRAVITY` take the Base values and `COMO_LEDGER` is added; `SPIN` is unchanged. `START_BLOCK` defaults to 62,393,001. `MULTICALL3_DEPLOY_BLOCK` becomes Base's (Multicall3 predates every Cosmo block, so the single-call branch no longer runs; it stays for a future chain). `explorerTxUrl` takes the transaction's time and returns `abscan.org` before 2026-12-07 01:00 UTC and `basescan.org` after.

### 11. Repairing the 2025 merge before the rewrite

The owner chose on 2026-12-08 to repair two flaws of the Polygon → Abstract merge (Context). `apps/worker/src/script/repair-polygon-merge.ts` runs after the map is built and before the rewrite, so the rows it writes hold Abstract addresses and the rewrite carries them like any other. Its input is two small files extracted locally from `backup_test.sql`, never the dump itself.

- **Blank addresses.** For each `transfer_old` row whose `from` or `to` had no entry in the 2025 map (2,336 sides over 275 wallets): find the production row by `objekt_id`, `timestamp` and `hash` (through `idx_transfer_objekt_timestamp_desc`; `transfer` has no index on `hash` or `token_id`) and set the blank side to the lowercased Polygon address. A row that is not blank on that side is left alone, so a second run changes nothing. The owner kept these transfers on purpose, since the wallets may be banned accounts; the repair keeps them too and only restores which wallet it was.
- **Changed-person tokens.** For each of the 99 tokens whose Abstract re-mint receiver was not its last Polygon owner's Abstract wallet: insert one transfer from that wallet to the receiver, with the re-mint's time and transaction hash (both in the dump's pre-merge `transfer` table), the objekt's `collection_id`, and an id from `uuidv7(<re-mint time> - now())` so id order follows time as the merge's ids do. Then set the objekt's `received_at` to its latest transfer. No outbox row. A token that already has a transfer with that hash is skipped.

The pattern behind these tokens, read from the dump: in 71 of 99 the receiver is the Abstract wallet of the sender of the token's last Polygon transfer, and in 89 it is a wallet in the token's own history. Cosmo re-mints from its own records, which missed that last transfer. Of the 23 such tokens found on Base so far, 21 fit the same pattern. The inserted row therefore shows a move the holder never made; it is recorded because owner and history must agree for every read that walks transfers, and its hash is the re-mint's, so it can be told apart.

*Alternative: leave history ending at the previous holder.* Rejected by the owner: the objekt then belongs to someone its history never names.

## Risks / Trade-offs

- [Catch-up speed: 5.2M blocks behind and 5 new blocks a second, read block by block over a public RPC] → task 4.6 measures blocks per second locally before the cutover. If it is under about 50, use a paid RPC with a higher `RPC_RATE_LIMIT`, or SQD Portal's Base dataset if `@subsquid/evm-processor` 1.30 supports it (checked through `ctx7` in that task).
- [A changed-person token is shown under the wrong Base owner between the rewrite and the indexer reaching its re-mint] → hours, not days; the indexer corrects it with a transfer row. Accepted.
- [The indexer writes `transfer` rows while `transfer_new` is being built] → the indexer is stopped for the whole of Decisions 7 and 8.
- [The worker's offer upkeep cancels offers whose objekts the indexer has not reached, and cancels are final (`apps/indexer/AGENTS.md`, Resync scope)] → the worker stays stopped until the indexer is at the Base head.
- [`fix-collection` replay, `drain` and the verifier compare against `squid_processor.status`, which restarts near 62.4M] → Decision 6 puts every stored height below it; `pending_transfer` is empty and `list_event_outbox` holds one row today.
- [Unmapped wallets show 504,790 objekts that do not exist on Base] → left as is (proposal, Non-goals); the late re-mint rule picks them up if Cosmo mints them.
- [The 2026-12-07 dump holds every user's address and nickname] → the nickname-pair file is extracted locally, never committed, and deleted after the run.
- [Table swap leaves `transfer` with new index names if done carelessly, and Drizzle's mirror then disagrees] → the script creates indexes under temporary names and renames them to production's exact names inside the swap transaction; task 5.3 diffs `pg_indexes` before and after.
- [SERIALIZABLE batches and the new `address_map` read] → the read is inside the batch transaction; a concurrent targeted apply is run only with the indexer stopped.

## Migration Plan

1. Owner applies the `address_map` indexer migration by hand (it only adds a table), then deploys the nickname-refresh change (Decision 9). No downtime. Without the table the move still works and only its map insert is logged as failed; `build-address-map` finds such pairs again through the nickname file.
2. Owner: back up both databases to storage off the VPS (25 GB free there cannot hold a 54 GB dump beside the rewrite); confirm free disk.
3. Stop the worker and the indexer. Web stays up on frozen data until step 5, and returns after step 6.
4. Owner runs the indexer migration that adds `address_map`, then `build-address-map --apply`, then `repair-polygon-merge --apply` (Decision 11).
5. With the web stopped too: drop the secondary indexes of `objekt` and `transfer`, run `apply-address-map --indexer --bulk --transfer-in-place`, recreate the indexes, check counts (As built, Cutover as run, says why the indexes and the web cannot stay); run the block offset statements; truncate `como_balance`.
6. Owner runs `apply-address-map --app`.
7. Owner resets the Subsquid state: `DELETE FROM squid_processor.status`, `TRUNCATE squid_processor.hot_block CASCADE`.
8. Deploy the Base indexer with `INDEXER_RPC_ENDPOINT` set and `INDEXER_START_BLOCK` at 67,098,000, after one pass over block 64,161,910 (As built, Cutover as run); let it reach the head.
9. Run `fix-transferability` against Base (dry run, then apply).
10. Start the worker. Deploy web with the explorer link.

Rollback: before step 8, restore both backups and start the old images. After step 8 there is no automatic way back. The in-place rewrite keeps no old `transfer` table, so the off-VPS backup of step 2 is the only copy of the Abstract-address rows.

## Open Questions

- Which RPC serves the head for good. The catch-up ran on a public node of a discontinued service; a paid endpoint costs by the block, and SQD Portal needs a newer processor (As built, Cutover as run).
- Whether Cosmo's stored session cookies still work after its network change on 2026-12-15. If not, sessions die through the existing path and owners reconnect.
- Whether Base's on-chain gravity poll id is still Cosmo's poll id. Read on the first Base poll (302 was seen in `Voted` logs on 2026-12-08); votes are indexed either way.

## As built

### Nickname refresh (Decision 9), 2026-12-08

- `fetchByNickname` (`CosmoByNickname`) returns `nickname`, `address`, `profileImageUrl` and a string `guid`, and no numeric id, so the comparison Decision 9 describes cannot be made from that answer. `user_address.cosmo_id` is written by `cacheUsers` when a caller passes an id (user search, `discover-cosmo-users`) and by `cosmo-link.ts` on a verified link; `profile.ts`'s own `cacheUsers` calls pass none.
- The refresh therefore makes a second Cosmo call on an address change, only when the cached row has a `cosmo_id`: the profile of that id (`fetchUserProfile`, as `cosmo-verify.ts` does). Same address as the nickname's → move; another address or `USER_NOT_FOUND` → split; any other error → neither, the cached profile is served and the next hourly check tries again, because a split would clear the `cosmo_id` a later move needs.
- A row at the new address that is linked to any site account, even the same one, makes it a split: deleting a linked row is an unlink, which only `cosmo-link.ts` and `moderation/links.ts` write (`packages/api/AGENTS.md`).
- `address_link_event` and `cosmo_session` stay at the old address after a move until Decision 8's rewrite reaches them through the map entry.
- Production on 2026-12-08, read-only: 748,821 `user_address` rows, 722,810 with `cosmo_id` (729,278 in the dump of 2026-12-07), 6,577 with a nickname and no `cosmo_id`; 3,194 linked, 2,194 of them with `cosmo_id`.

### 4.1 Cosmo user operations on Base (read 2026-12-08, public RPC; call trees from `debug_traceTransaction` on `base.drpc.org`)

- **Accounts.** Every Cosmo account, the minting relayer `0x057c…8804` included, is an ERC-1167 minimal proxy to `0x2053b3655ce1d95281b6d0594922bbef02a86b32`, whose bytecode carries the eth-infinitism SimpleAccount v0.8 selectors: `execute(address,uint256,bytes)` `0xb61d27f6`, `executeBatch((address,uint256,bytes)[])` `0x34fcd5be`, `validateUserOp` `0x19822f7c`, `entryPoint()` `0xb0d691fe`. Of 274,490 Cosmo operations between blocks 67,080,000 and 67,568,984, every sampled one used `execute`; none used `executeBatch` yet. Bundles hold 1 to 6 operations.
- **`handleOps`** `0x765e827f`: `(PackedUserOperation[] ops, address beneficiary)`, each op `(address sender, uint256 nonce, bytes initCode, bytes callData, bytes32 accountGasLimits, uint256 preVerificationGas, bytes32 gasFees, bytes paymasterAndData, bytes signature)`. `paymasterAndData` starts with the paymaster `0x40fd…e44e`; the beneficiary was the bundler `0xf163…b703` or another bundler EOA.
- **`UserOperationEvent`** `0x49628fd1471006c1482da88028e9ce4dbb080b815c9b0344d39e5a8e6ec1419f`: topics `userOpHash`, `sender`, `paymaster`; data `nonce`, `success`, `actualGasCost`, `actualGasUsed`. An operation in the calldata is its event's when `(sender, nonce)` match; the EntryPoint never accepts a `(sender, nonce)` twice. No Cosmo operation in that range had `success = false`.
- **Calldata suffix.** The transferability operation's `callData` ends with 29 bytes after the ABI arguments (`bc_c61cwzex`, a length byte and an `0x8021…` marker: Base's builder-code attribution). The codecs read by offset and ignore it.
- **Transferability change, found:** `0x5ac1d0066b2440dda5c020adaf3e10679b18ea538d108917c7b887515f4f5c99` (block 67,520,194, transaction 15). Sender `0xdce2a0d3cd94165c5f3f55d6f9e3d3737cda8741`, nonce 3, `execute(objekt, 0, batchUpdateObjektTransferability([31621524, 31621537, 31621538, 31621541, 31621542, 31621544, 31621546, 31621547], false))`. The call tree shows the account calling the objekt contract directly, and the contract emits no event for it, so calldata is the only record.
- **Gravity reveal, found:** `0x12d0f4073b9cc09ebcdfbcdd8c9a90423b0b75e92a8f8f80a99070824e8349ed` (block 67,534,635). Sender `0x367be15a31a37a1e9ab965a8352af9f3bf9e78e4`, nonce 1, `execute(gravity, 0, reveal(tokenId 2, poll 302, 4 candidates, offset 0))`; gravity emits `Revealed` for it.
- **Mints** go through another contract: `execute(0xd1bd007de31ba37a69a19b9db4fcd42afa53a928, …)` with selectors `0x8a87ced8`, `0xaef9baa9`, `0x689edd9e` and `0xab9b7136`, which calls the objekt contract with `0xd1a1beb4` once per token (140 per call in the re-mint `0x960e6283…`). COMO is minted through `0x99c07e1524518866be6d0a8f6e3c79a4ff2d1da1` (`0xcd18d389`), which mints each amount to the holder and to the COMO ledger. Neither touches transferability as far as the sampled traces show; a new objekt's value still comes from the read at its mint block.
- **Multicall3** has code on Base from block 5,022, so `MULTICALL3_DEPLOY_BLOCK` is 5,022 and the single-call branch never runs from `START_BLOCK`.
- **RPC.** `base-rpc.publicnode.com` and `mainnet.base.org` answered an `eth_call` pinned by hash at block 62,393,200; publicnode refuses state far older than that ("Archive requests require a personal token") and serves no traces.
- **Hot blocks and `address_map`.** `@subsquid/typeorm-store` 1.9.2 rolls a hot block back with `DELETE … WHERE id = $1`. `address_map` has no `id` column (its key is `abstract_address`, which the model maps its `id` onto), so a fork that drops a hot block holding a re-mint's map insert would fail the rollback and stop the indexer until the change log row is removed by hand. Map inserts at the head are late re-mints only.

### Map build dry run (task 3.1), 2026-12-08, production read-only, Base block 67,574,211

- 732,368 owners sampled. 632,925 objekt entries (23 of them resolved from two candidates, 0 ambiguous), 99,443 wallets with nothing on Base. 36 more entries from nickname pairs: 632,961 in all, and no Base wallet with two sources.
- Nickname pairs: 20,221 (the dump holds 729,281 usable nicknames; one of its 729,282 rows has an empty nickname and is skipped). 20,175 agree with the objekt pair, 0 disagree.
- 278 sampled tokens are owned by the spin address on Base: people are spinning there already, so Base is not fully paused. Such a sample is ignored and the wallet's other token decides.
- App `user_address`: 628,167 rows at a mapped address, 20,225 of which also have a row at the Base address (the splits Decision 8 merges). Of 3,194 linked rows, 3,165 are mapped and 19 hold objekts Cosmo has not re-minted.
- The dry run runs before `address_map` exists and reads a missing table as empty; `--apply` refuses without it.

### `address_map.id`

Subsquid's hot-block rollback deletes with raw `WHERE id = $1`, so the table carries `id text GENERATED ALWAYS AS (abstract_address) STORED`. The indexer only inserts into the table: an upsert's rollback would try to write the generated column.

### Re-mint rule, as implemented (`apps/indexer/src/remint.ts`)

Decision 2's table gained three cases: an owner that is a map key whose `base_address` equals the receiver moves the owner with no insert and no transfer (a wallet's second late re-mint); an owner at the null address (a burned token minted again) is a mint; a receiver at the spin address is always a transfer, never a map entry, since such an entry would rewrite the owner's whole history to the spin address.

### 2025 repair dry run (task 3.6), 2026-12-08

`backup_test.sql` restored into a local scratch database (about 25 minutes, 6.5 GB; its only errors are grants to a role that does not exist locally). The two extractions give 1,168 blank `from` sides, 1,168 blank `to` sides and 99 tokens. The second one needs `m.objekt_id::text`: the mapping's `objekt_id` is an integer and `transfer.objekt_id` is text; the script's header carries the cast. The read-only dry run against production matched every side to exactly one row and every token to one objekt: 2,336 sides to fill, 99 transfers to insert, nothing skipped.

### Indexer rewrite on a local sample (tasks 3.3 and 3.5), 2026-12-08

Sample: production's schema (`pg_dump --schema-only`) with 4,738 objekts of 528 mapped owners, their 5,747 transfers, 648 votes, 5,000 `transferability_update` rows and the full map.

- `--bulk --apply`: no mapped address left in `transfer`, `objekt` or `vote`; row counts and the transfers' ids, hashes and timestamps unchanged; `pg_indexes` and the constraints of `transfer` identical before and after; a second run finds no unapplied entry. `--transfer-in-place` and `--targeted` give the same result.
- A fault the sample found: the check after the copy, and the in-place batch for `transfer`, tested `"from" IN (SELECT …) OR "to" IN (SELECT …)`. Under an `OR` Postgres cannot turn `IN` into a join, and with a 633,000-row map it does not hash the subquery at the default `work_mem`, so it scanned the map for every row: minutes for 5,747 rows, and on production it would not have finished while holding the lock. The counts are now joins and the batch uses `EXISTS` on the map's primary key.
- Block offset: every value negative, order within each table unchanged, a second run changes nothing.

### App rewrite dry run, 2026-12-08, production app database read-only, map from the local sample

- 632,964 entries read, 632,963 applied, 1 skipped: its Abstract and Base addresses are linked to two different accounts. Both rows stay as they are, for the owner to decide.
- `user_address`: 607,390 rows moved and 20,779 merged (the split row at the Base address deleted, its nickname, Cosmo id and last check kept). `pins` 8,540, `locked_objekts` 125,762, `lists` 5,042, with no twin and no slug clash. `address_link_event` 3,343. `trade_leg` 865 unverified legs.
- `cosmo_session`: 22 dead sessions moved, 1 kept because the Base address has its own, and 25 live ones that the run could not open, because the root `.env` on this machine has no `COSMO_SESSION_KEY`. Run the pass where the key is set: with it they are sealed again for the Base address.
- The run took 12.5 minutes from a laptop, nearly all of it network round trips for the address lookups. `--apply` holds its table locks for that long, so run it on the VPS, where the lookups are local.

### Nickname refresh move, read-only check (task 1.4), 2026-12-08

For one linked production profile with a cached Cosmo id, a mapped address and no row at its Base address, the statements `moveProfileAddress` runs were counted read-only without running them: the `FOR UPDATE` select finds 1 row, no row to delete at the new address, 0 other rows hold the nickname, 0 pin and 0 lock twins, 12 pins and 1 list move, 1 `user_address` row takes the new address, and 1 `address_map` insert follows. Most linked rows have no cached Cosmo id (6 of the 8 sampled), so a refresh before the cutover still splits them and the app rewrite merges the split.

### Local indexer run against Base (task 4.6), 2026-12-08

Setup: a local database with production's schema, the 106,768 objekts re-minted in Base blocks 67,266,900 to 67,268,899 with their 169,940 transfers (read-only export), the map, the bulk rewrite and the block offset applied; the indexer started at 67,266,900 with a local Valkey. The window is 2,000 blocks, not the task's 20,000: the re-mint packs about 53 objekts into a block, so 20,000 blocks would need a sample of over a million objekts. The run was stopped at block 67,267,889 (990 blocks, 77,000 re-mints).

- Re-mints: 66 transfers written for those 77,000 re-mints and no row with a null `from`. Every other objekt kept its owner, `received_at` and `transferable`. No `remint` map entry, since the map already held every wallet seen.
- Changed-person tokens: the five known ones in the range (9639274, 9695937, 9702637, 9744040, 9673090) each got one transfer from the old owner's Base address to the receiver, and `received_at` moved to the re-mint's time.
- Spin: 44 of the first 59 transfers come from the spin address. Tokens the frozen database shows at spin since 2025 were re-minted on Base to a person's wallet, so the rule records spin → that wallet. Across the 2,000-block sample 65 of 106,768 tokens are such.
- New token: 31620416, absent from the frozen database, was recorded as a mint, with its collection, one mint row and `transferable` read from the chain.
- COMO: 12 balance rows after the first COMO activity in the range, none for the ledger address, none negative, all at Base addresses.
- Speed: 1.3 to 2 blocks a second through `base.drpc.org`, with 74 throttled requests in 13 minutes. Base makes 5 blocks a second, so a free public RPC never reaches the head.
- `base-rpc.publicnode.com` cannot serve the indexer at all: the processor's RPC source requests `eth_getLogs` for a block range with no address filter and that node refuses it. `base.drpc.org`, `1rpc.io/base`, `base-mainnet.public.blastapi.io` and `base.gateway.tenderly.co` accept it. `.env.example` now names `base.drpc.org`. The worker scripts keep publicnode, whose `eth_call` works.
- SQD: the v2 archive's Base dataset stops at block 49,267,990, below Cosmo's first block, so `SQD_ENDPOINT` has nothing to point at. SQD Portal serves `base-mainnet` live (`https://portal.sqd.dev/datasets/base-mainnet`, head checked), but `@subsquid/evm-processor` 1.30.1 and 1.31.0 have no `setPortal`; it exists only in the `portal-api` prerelease (last published 2025-10) and in the new `@subsquid/squid-sdk` (0.9.x), whose data source API differs.

**Open, for the owner, before step 5.6:** how the Base indexer gets its blocks. From block 62,393,001 to the head is 5.2 million blocks and the head moves 432,000 a day. The choices are a paid Base RPC that allows address-less `eth_getLogs` at well over 5 blocks a second, or a move to SQD Portal (a processor change outside this change's tasks).

### App rewrite on the local app database (task 3.4), 2026-12-08

Test rows at made-up addresses in the local app database, the map in a scratch database, a session sealed under a throwaway key. One `--apply`: the split profile merged (the linked row took the Base address and the split row's nickname and Cosmo id, the split row was deleted, the bio stayed); a pin and a lock held under both addresses kept one row; the list, the link event and a plain unlinked profile moved; the pair linked to two accounts was skipped with every row of it untouched; the session opened under the Base address and no longer under the old one. A second `--apply` changed nothing. The test rows were deleted and the table counts are back to what they were.

### Block source checks, 2026-12-08 (after the owner's questions)

- SQD Portal is current: its `base-mainnet` head was 4 to 5 blocks (about a second) behind the chain on two reads, and its finalized head about 5,800 blocks (19 minutes) behind, which is Base's own finality.
- The owner's Alchemy Base endpoint (free tier) accepts the processor's address-less `eth_getLogs`, limited to a 10-block range, which is what the processor requests. The local indexer on it: about 22 blocks a second at `RPC_RATE_LIMIT=25` for 40 seconds, then a fatal "exceeded its compute units per second capacity" error (the processor does not retry it); a steady 9 blocks a second at `RPC_RATE_LIMIT=10` for three minutes with no error. At 9 against the chain's 5, the 5.2 million block backlog takes about 15 days, and the free tier's monthly allowance is unlikely to cover it (not measured). So the free tier can hold the head but cannot do the backlog; a paid tier or Portal has to.

### VPS disk and the rewrite mode (task 5.1), 2026-12-08, read-only

- Disk: 118 GB, 89 GB used, 25 GB free. Indexer volume 55 GB, image layers 20 GB, Umami 11 GB, app database 1.5 GB, container logs 1.5 GB.
- Indexer database 54 GB: `transfer` 10 GB plus 29 GB of indexes (about 42.9 million rows), `objekt` 2.9 GB plus 11 GB (about 23.8 million), `transferability_update` 680 MB, `como_balance` 453 MB, `vote` 267 MB. WAL 80 MB, `max_wal_size` 1 GB.
- `squid_processor.status` height 90,212,158; the newest transfer is 2026-12-07 01:00:43 UTC.
- **Mode: `--bulk --transfer-in-place`** (it did not fit as described here; see Cutover as run)**.** The copy-and-swap needs a second `transfer` (39 GB plus WAL) and 25 GB is free. In place, `transfer` is rewritten in keyset batches with a vacuum every 20; it leaves index bloat, reclaimed afterwards with `REINDEX … CONCURRENTLY` one index at a time, as on 2026-11-04. `objekt` is updated in place in either mode; its bloat at full size is not measured.
- The 14 indexes of `transfer` that step 5.4 compares against: `PK_fd9ddbdd49a17afcbe014401295` (unique, `id`), `idx_transfer_collection_from_id`, `idx_transfer_collection_to_id`, `idx_transfer_collection_ts_id`, `idx_transfer_from_ts_id`, `idx_transfer_mint_collection_ts_id`, `idx_transfer_mint_spin_ts`, `idx_transfer_mint_to_ts_id`, `idx_transfer_objekt_timestamp_desc`, `idx_transfer_spin_collection_ts`, `idx_transfer_spin_ts`, `idx_transfer_to_ts_id`, `idx_transfer_ts_id`, `idx_transfer_type_transfer_collection_ts_id`. The in-place mode never drops or creates an index, so the check is that the same 14 names remain.

### Free block sources compared, and the owner's choice, 2026-12-08

The owner chose to start on a public or free-tier RPC and pay only if it fails.

- The processor's speed follows `RPC_RATE_LIMIT`, about 0.9 blocks a second per request a second, until the node throttles. At `RPC_RATE_LIMIT=10` the local indexer ran a steady 9 blocks a second on `base-mainnet.public.blastapi.io`, on `base.gateway.tenderly.co` and on Alchemy's free tier alike, two minutes each with no throttling.
- At `RPC_RATE_LIMIT=50`, `base-mainnet.public.blastapi.io` averaged 34 blocks a second over 75 seconds with no throttle and no error. That average includes a slow tail: the run left the 2,000-block sample, where every token is unknown and costs a Cosmo metadata request. Runs made after that point (tenderly at 50, both at 150) were outside the sample throughout and measure nothing; tenderly did log throttling at 50.
- `base.drpc.org` throttles (1.3 to 2 blocks a second); `1rpc.io/base` is slower still; Alchemy's free tier fails fatally above roughly 20 requests a second.
- Not measured: whether blastapi's public node sustains 50 requests a second for the two days the backlog needs. At 34 blocks a second against the chain's 5, 5.2 million blocks take about two days.

**Setup to start with:** `INDEXER_RPC_ENDPOINT=https://base-mainnet.public.blastapi.io`, `INDEXER_RPC_RATE_LIMIT=50` (`.env.example` carries both). If it throttles during the backlog, lower the limit; if it cannot hold the head (under 5 blocks a second), move to the owner's Alchemy endpoint at `RPC_RATE_LIMIT=10` for the head, or a paid tier.


### Cutover as run, 2026-12-08 to 2026-12-09

The cutover followed the Migration Plan except for step 5, whose in-place mode did not work as planned. Times are UTC+8.

**Backup.** Only the indexer database was backed up (owner's choice), streamed off the VPS as a custom-format dump with zstd: 3.6 GB for a 54 GB database, since a dump holds rows and index definitions, not index pages. Read back whole in a `postgres:18` container: 43,188,015 transfers, 24,127,127 objekts, 725,443 votes. A `pg_restore` without zstd support (Homebrew's libpq) lists the archive and reads no data.

**Map (5.2).** `build-address-map --apply` inserted 632,961 entries; with 17 `refresh` entries the live web had written, 632,978. Four nickname disagreements appeared that the morning's dry run did not have, and their entries were left out. Profiles with a row at both addresses had grown from 20,779 to 36,583, because people keep opening profiles.

**Repair (5.3).** 2,336 blank sides filled, 99 transfers inserted; a second run plans nothing.

**Indexer rewrite (5.4).** What failed, in order:

- The dry run's own worst case for `--transfer-in-place` was 51.8 GB against 24 GB free, so the 13 secondary indexes of `transfer` were dropped first (28 GB back). With the web still up, about 28 of its feed queries each scanned and sorted the whole table into temp files: free disk went from 52 GB to 10 GB in ten minutes. `ALTER SYSTEM SET temp_file_limit = '256MB'` and cancelling those queries stopped it; the cap was removed afterwards.
- In that state one 50,000-row batch of `objekt` did not finish in 13 minutes. Each row updates ten indexes at scattered pages, and the web's scans held the disk.
- The script's closing count died on the temp cap after all writes were done; the same count was run by hand.

What worked: web, worker and indexer all stopped; every secondary index of `objekt` (9) and `transfer` (13) dropped, primary keys kept; `apply-address-map --indexer --bulk --transfer-in-place --apply`; the 22 indexes recreated from definitions saved beforehand with `maintenance_work_mem = '1GB'`. `objekt` took 18 minutes (15,833,327 rows changed; one batch had committed in the failed attempt), `vote` seconds (707,564), `transfer` 47 minutes (42,111,990), the index builds 25 minutes. Afterwards no mapped address was left in any of the three tables and row counts were unchanged. The two primary keys roughly doubled (`transfer` 1.3 to 2.6 GB, `objekt` 0.7 to 1.2 GB) and can be rebuilt with `REINDEX … CONCURRENTLY`. No `transfer_old` exists.

**Block offset and COMO.** 2,094,502 `transferability_update` and 725,443 `vote` heights shifted, 133,433 `cosmo_objekt` and 133,195 `cosmo_transferable` heights and 51 superseded blocks; `como_balance` truncated from 1,174,822 rows.

**App rewrite (5.5).** Run from the owner's machine with `COSMO_SESSION_KEY` read from the web service's environment. The first run was lost: it merged 37,257 profiles with one statement each, about 0.15 s a round trip, and hit a one-hour limit. The merges now go in chunks like the moves, and the run took 16 minutes, 14 of them reading. Committed: `user_address` 590,783 moved and 37,257 merged (766,882 rows to 729,625), `locked_objekts` 124,374, `pins` 8,495, `lists` 5,050, `address_link_event` 3,339, `trade_leg` 914, `cosmo_session` 25 resealed, 22 dead moved, 1 kept. Skipped for the owner: 1 pair linked to two accounts, 22 entries sharing 11 Base addresses.

**Base indexer (5.6).** Subsquid state reset, then started on the public node of the Free block sources section.

- That node (`base-mainnet.public.blastapi.io`) belongs to a service its operator shut down on 2025-10-31; it still answers, with another provider's rate-limit text. At `RPC_RATE_LIMIT=50` it returned a 429 inside a normal JSON-RPC reply after 80 seconds, which the processor treats as fatal. Swarm restarts the container and it resumes from the saved height. At 40 it ran without a crash at 36 blocks a second.
- Every Cosmo event before the re-mint, from a scan of all blocks from 62,393,001 to 67,099,000: 25 setup events (role grants, upgrades, initialisation) up to 62,395,534, one objekt mint at 64,161,910 (token 246722 to cosmo-spin, a token the database never had), then COMO mints from 67,098,261. No gravity event. Objekt re-mints run from about 67,121,000 to about 67,370,000, some 75 a block.
- So `START_BLOCK` was set to 64,161,900, then to 67,098,000, skipping 4.6 million empty blocks. The runner starts from the higher of the saved height and `START_BLOCK`. Production keeps `START_BLOCK=67098000`.
- Token 246722 sits in `pending_transfer`: Cosmo returned no metadata for it. The verifier's `seenUntil` stops before the oldest held transfer, so this row must be replayed or removed before the worker starts.
- First 3 million re-mints: no mint row for a known token; 88 owner-change rows, among them cosmo-spin to the wallet that had sent the objekt to spin in April 2025. Mint rows only for token ids the database never had (offline objekts minted for the first time, serial 0 until the worker runs). For all 117 objekts given a row by then, the stored owner equalled `ownerOf` at the indexer's block. `como_balance` holds no row for the ledger address.
- Inside the re-mint the indexer runs 25 to 33 blocks a second; its own mapping is the limit there, about 2,800 objekts a second.

**Reading every block has a price.** At about 1.1 requests a block, the head costs about 475,000 requests a day. A free account tier of 30 million compute units a month lasts about three days at the head, so the owner's free Alchemy key is not a long-term endpoint. Public endpoints that passed all three needs (address-less `eth_getLogs`, full blocks, `eth_call` on old state) on 2026-12-09: the one in use, `gateway.tenderly.co/public/base` and `base.public.blockpi.network/v1/rpc/public`, the last two never run under the indexer. `base.drpc.org` passes and throttles below the chain's pace.

### At the head, 2026-12-09

The indexer reached the Base head about a day after its start, with `RPC_RATE_LIMIT` then lowered to 10. At 10 it barely outruns the chain (6 blocks a second against 5), so a stop of ten minutes takes most of an hour to recover; raise the limit for a longer one. Times here are UTC.

**Checks at the head, all read-only.**

- Ownership: 142,943 objekts (a 0.5% sample plus the newest 20,000 moves) against `ownerOf` at the indexer's final block, through a different endpoint than the indexer's. 102,650 equal; 32 differed by seconds of timing only; 37,775 are cosmo-spin's, which Cosmo did not re-mint; 2,486 belong to 1,155 owners with no map entry and do not exist on Base, since Cosmo has not re-minted those accounts. About 2.4% of non-spin objekts wait that way, and each account that moves later adds a `remint` entry.
- Transferability: Base carried each objekt's flag across. Of 133,433 objekts read from connected Cosmo accounts, Base agrees on 98.96%, and on all 74,397 gridded ones (Abstract left some of those open). The two disagreeing groups are the known ones and `objekt.transferable` already holds Base's value: 234 welcome objekts Cosmo calls closed and the chain leaves open, 1,152 Cosmo calls open and the chain has closed. Base emitted 6,621 transferability changes by then, all closing, so no Cosmo record was superseded in bulk. `fix-transferability` on the oldest 20,000 objekts: 18 mismatches, all open in the database and closed on Base, none held by a Cosmo record.
- The full `fix-transferability` dry run was not finished: from outside the VPS it reads about 7 million objekts an hour, not the 23 million in 100 minutes the worker's notes give, and it prints its table only at the end. Its apply is still open and does not block the worker: every mismatch seen is open in the database and closed on Base, and the worker cancels an offer only for an objekt the database holds as closed.

**Token 246722.** Its `pending_transfer` row (the mint to cosmo-spin at block 64,161,910) and its one unapplied `transferability_update` row were deleted before the worker started. With `START_BLOCK=67098000` the indexer never reads that block again.

**Late entries.** 81 entries added since the bulk run (77 `remint`, 4 `refresh`) were applied with the indexer stopped for ten minutes: `--indexer --targeted --apply` changed 177,607 transfer sides, 860 objekts and 387 votes; `--app --apply` moved 59 profiles and merged 15. This repeats for as long as accounts keep moving, and nothing schedules it yet.

**The verifier's first run.** `seenUntil` jumped from the freeze to the head, about two days.

- 62 trades completed from 257 legs, sent on Base between 2026-12-08 04:00 and 2026-12-09 04:00, each with a transaction hash. Cosmo reopened sending at about 2026-12-08 04:00.
- 3 trades expired, the ones whose 14 days ended inside the gap. Expiry is `accepted_at` plus 14 days against `seenUntil` with no allowance for downtime, and `accepted_at` cannot be moved to give the days back, because it also starts the window in which a send counts (`copyWindowStart`).
- 18 offers were cancelled as moved. 12 were real. 6 were wrong, and came from the map (next paragraph).
- The web and the worker each read `INDEXER_RPC_ENDPOINT` from their own environment. Left on Abstract, neither fails loudly: Abstract has a block at Base's height number, so the verifier reads a months-old time as `seenUntil`, and the web's cancel check waits its 20 seconds and answers "behind".

**Twelve wrong map entries.** Decision 5 pairs an account with the Base wallet that holds its smallest and largest token at one pinned block. That block (2026-12-08, about 14:00) came ten hours after Cosmo reopened sending, so an account that had sent those tokens to someone was paired with the receiver's wallet.

- Eleven showed as the "many-to-one" wallets of the build report: two Abstract addresses on one Base wallet, one of them the true owner. The app rewrite skipped both sides while the indexer rewrite applied both, so the true owner's objekts sat under the Base wallet and their profile, offers and open trade legs under the Abstract address. Five of the eleven true owners are linked site accounts; the six wrong cancels were offers of two of them.
- One showed nowhere: the receiver had no Abstract address, so nothing clashed.
- How they were found: a wrongly paired account's other objekts were re-minted to its real wallet, and the indexer wrote each as an owner change from the wrong wallet to the real one. Of 330 wallet pairs with such rows inside the re-mint, 310 are 1 to 4 objekts between two mapped wallets (moves in Abstract's last minutes); 12 have a receiver in no map entry and 5 to 290 objekts. Abstract's `ownerOf`, still answering at the old contract, names one account for each, and Cosmo's nickname lookup agrees in all six cases that have a nickname.
- The fix: each of the 12 entries was pointed at the wallet the re-mint used, with source `remint`, then `--app --apply` with the worker stopped moved 11 profiles and merged 9, with 11 lists, 10 pins and 20 open trade legs. No Base wallet is shared now, and the five linked accounts each have one profile on their Base address.
- Not repaired: in `transfer` and `vote` the old history of those 12 accounts stays under the other person's wallet, and the owner-change rows from the wrong wallet to the real one record moves that never happened. The entries, as corrected:

| Abstract address | Base wallet first paired | Base wallet of the re-mint |
| --- | --- | --- |
| `0x6097a31368c4049442851a5166fbaa06d86e7ce7` | `0xf2eee87ef8a20a9b05dcf21ed456d0f8bfd138c0` | `0xf79a9ca5230697649e152061c83583c02fada9d2` |
| `0x7d2de2eb3b163c454cc827b18a26ee4349122a4c` | `0x3139db6df313343cefdf7f91f9a80412b62d5ccc` | `0x2bd4ce188576ca3f591a4d7f71bda9093cf5037a` |
| `0x660077901cb21e3eed04521f8f038ff7bfa9d00e` | `0x51549902745de2d6227b8bb7d94db4e623d6a717` | `0xd075aea0db7e89ecd4f57553dd1e7341a44c23fa` |
| `0x255a845344d68b25915e5844f9cc85252ab47dba` | `0xac194bf603e07d7b6f0991fb54bbde502f71b9ff` | `0xcf589000f354da425a7bd0a1e68332c8865d3b5f` |
| `0xc649e6d3c30b992db5d61dd13625e1ae14ad5865` | `0x53f92713faea67b50a036856ffa5e8b7b716c0c7` | `0x5243f6af0d42443c6f6eded920ce316e024a3713` |
| `0xa27f9a511d5369fc59f3db3ac46061a383b11313` | `0xbfa92e6d0c49492c7927d20c29615cc4510e4808` | `0xd39fbc909dbeb82ebb26f307d028588e443cfc25` |
| `0x531d94dbd667a4a6f0e337b24e6d46e55441613c` | `0xef6b7b5f090b0f2129ff598991971c029406df1e` | `0xfcc459242b64446e5ca07ef1bb0df84bf04dee57` |
| `0x5da5ea91915aeb29ca7fb7992a6befd54f96fbbf` | `0xe7d04fb5e8eb4dec9a647124c5a88898e9ce8c34` | `0xd38d7bddab1bdd638dc6bb7536b1c0c08d349e9b` |
| `0x36e5ce0cb00b4bdb270bb28091859dfe577fa20a` | `0xc89b3ac218d0dbb03a23eaf60d7d61c2bb2cfdca` | `0x12cd992fc380cfb7c271fae7a69883c122ead0fd` |
| `0x5919645da799474042d5e9631229921a65a032e2` | `0x4bbb696d132e21adf437a134bef8c0321509d7a9` | `0xb4c77603c2e171e4da88c18fc1183e5952654683` |
| `0x1ca0b5d78faf8a01bfcd242cc34b99ea8c807dbc` | `0xa39997c1202dabed13c20e15286c6e4eb5205be4` | `0xa739efbc2fabd78e47a62ca270d19e2f0b62dc8b` |
| `0xd370ebeb09c29dca88531c3f73c6c05982a11b01` | `0x3994fe8a09ec00f9a73d623b72bc83746e6c112c` | `0x31836fdbb8c033d050740514f1954a9e43fb6a16` |

The second row is the one that clashed with nothing; its profile was moved to the first-paired wallet by the bulk app run and waits for the nickname refresh to move it. The check cannot see an account that sent away every objekt before the pinned block: nothing of it was re-minted to a wallet of its own afterwards, so only its old history sits under a wrong address.

A map for a later chain move should pair from the re-mint's mint events, which name the wallet before anyone can send; `remint` entries are made that way.

### Map checked against both chains, 2026-12-09 and 2026-12-10

`apps/worker/src/script/check-address-map.ts` (read-only; rule in `lib/map-check.ts`) ran against production with public endpoints. Two checks, because the first cannot do what it was written for.

**Abstract ownership (default mode).** For 20,000 entries picked pseudo-randomly, up to three objekts of the entry's Base address received before 2026-12-06, 49,942 in all, were read with `ownerOf` on the Abstract contract at block 90,233,290. Every one named the entry's own Abstract address. 19,943 entries were confirmed (19,937 `objekt`, 6 `remint`); 57 hold no objekt from before the move and could not be read. This shows the rewrite was faithful and that no sampled wallet holds two accounts' objekts. It cannot tell a wrong pair from a right one: the indexer's owner was itself written through the map, so a wrong entry reads as a match.

**Base receipts (`--receipts`).** This one tests the pairs. Every re-mint the indexer read was compared with the map as it arrived (Decision 2): one that landed in the mapped wallet wrote nothing, one that landed elsewhere became a transfer from the wallet the indexer had the objekt under. So every transfer since 2026-12-07 not from the null or spin address and not to spin, 145,231 in 129,402 transactions, had its receipt read on Base.

| | Count |
| --- | --- |
| An ordinary transfer on Base | 144,651 |
| A mint on Base, so a re-mint that landed away | 337 |
| No receipt (an Abstract-era transfer, or the call failed; not retried) | 243 |

For all 337 the Abstract owner's entry names another wallet than the one Cosmo minted to. They are 307 owner-and-receiver pairs over 240 Abstract owners: 288 of one objekt, 11 of two, 5 of three, 3 of four. In every pair the receiver is another account's mapped wallet, and the owner's mapped wallet still holds more objekts than left it (none empty, 301 of 307 hold ten or more). A wrong entry would show the opposite, an account's objekts leaving its mapped wallet in bulk, so none was found. These read as sends Cosmo's own records held that Abstract never saw; the indexer wrote them as transfers dated at the re-mint.

A first query for the same trace in bulk, sender-and-receiver pairs moving five or more objekts within two block times since the move, found none among 73,914 pairs.

**Spin.** Transfers from the spin address were left out of the receipt check. Since the move 638 wallets received 1,330 objekts from spin, where none did in the week before it: 634 wallets got one to three, one got 583 within three hours on 2026-12-08, one 67 on 2026-12-09. Three of the last were read on chain: a mint from the null address to that wallet on Base, the token still under the spin address on Abstract, sent to spin by another account in October. The likely reading, not proven, is that Cosmo had handed a spun objekt to its winner in its own records without a chain transfer, and the re-mint now names the real owner. The transfer is dated at the re-mint.

**Not covered.** The roughly 99,000 wallets with no entry, and an account with no objekt of its own, which only Cosmo's own lookup by user id can confirm (`script/discover-cosmo-users.ts` asks it, but writes through `cacheUsers` outside the map and compares nothing, so it would need a read-only compare mode first). A public endpoint read about 22 receipts a second over three hosts, 100 minutes for the full run.

**Primary keys rebuilt (2026-12-10).** The in-place rewrite kept the primary keys of `objekt` and `transfer` while every other index was dropped and recreated, and left both about twice their fresh size. Each was rebuilt with `REINDEX INDEX CONCURRENTLY` and `maintenance_work_mem = '512MB'` for the session, one at a time, with the web, the worker and the indexer running:

| Index | Before | After | Time |
| --- | --- | --- | --- |
| `objekt` (`PK_a50fda223abd7f6ae55f2cf629f`) | 1,253 MB | 670 MB | 2 min 48 s |
| `transfer` (`PK_fd9ddbdd49a17afcbe014401295`) | 2,614 MB | 1,314 MB | 2 min 24 s |

About 1.9 GB came back: the database went from 54 GB to 53 GB and the disk from 20 GB free to 22 GB. Read afterwards: both indexes valid and still the primary keys, no `_ccnew` or `_ccold` index left, no invalid index in the database, and the indexer at the head with no warning or error line. The load average of the two-core server, about 4.4 before, reached 7.3 during the second rebuild; the web's response times were not measured.

**Map checked against Cosmo's records (2026-12-10).** The check the "Not covered" note above asks for. A read-only walk asked Cosmo for every user id from 1 to 752,023 (five at a time, about 2,000 ids a minute, six and a half hours, no refusal or rate limit) and compared each account's wallet with our `user_address` row of the same Cosmo id and with `address_map`. It wrote nothing: `discover-cosmo-users.ts` itself was not used, since with `FULL=1` it moves a nickname to a new row at the new wallet and writes no map entry, which splits the profile of every account that has moved.

| Outcome | Accounts |
| --- | --- |
| Our wallet equals Cosmo's and is an entry's Base wallet | 621,535 |
| Our wallet equals Cosmo's and is in no entry | 99,213 |
| Cosmo names another wallet, ours is in no entry | 2,334 |
| Our address is an entry's key and the entry names a wallet other than Cosmo's | 0 |
| Ours is an entry's Base wallet and Cosmo names another | 0 |

Of our 723,082 rows with a Cosmo id, none is paired with a wallet Cosmo does not name. Another 14,751 ids have no user and 14,190 accounts are not in our rows.

- **Not moved yet (99,213).** Cosmo still shows the Abstract wallet. Of 288 sampled, all hold objekts at that address in our data and none has received one since the move; for 61 of them one objekt was read on both chains, not minted on Base and owned by that address on Abstract in every case. Over half sit in Cosmo ids 300,000 to 350,000. Cosmo has not moved every account, so `remint` entries will keep arriving and the `address-map` job stays needed; at 20 entries a run it applies 5,760 a day, which a mass move would outrun.
- **Wallet assigned, not re-minted (2,334).** 825 hold 4,108 objekts at our address; one objekt of each was read on both chains, not minted on Base and owned by our address on Abstract in all 825. The indexer writes their entry when the first re-mint lands. 1,505 hold nothing at either address. Four hold nothing at the old address and have objekts at the new wallet (14 in all, minted or received since the move): no re-mint will ever name them, so their profile stays at the old address until a nickname refresh on the web writes a `refresh` entry. None of the four is linked to a site user.

Limits: the first row compares addresses only, its chain ownership being what the two checks above cover; the walk is one day's reading of accounts that keep moving; and the script does not log the requests it repeated after a network failure, only that every id was counted once.
