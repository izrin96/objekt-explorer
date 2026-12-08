# Tasks

These rules hold for every task:

- **Git.** No task commits, pushes or uses `git stash`. A checkpoint is a WIP commit, made only with the owner's approval.
- **Production.** The root `.env` is production. Every production write in this change (migrations, `--apply` runs, truncates, the Subsquid reset, deploys) is the owner's to run; a task prepares the command and its dry-run output. A production read uses `default_transaction_read_only=on` and never prints a connection string or secret.
- **"Checks pass"** means `bun run lint`, `bun run typecheck` and `bun run build` filtered to the touched package (`--filter=indexer`, `--filter=worker`, `--filter=web`; `@repo/lib`, `@repo/db` and `@repo/api` are also built through `--filter=web`).
- **Tests** cover pure modules only, never a database, an RPC or Cosmo.
- **Comments** state only a non-obvious why.
- Read `apps/indexer/AGENTS.md`, `apps/worker/AGENTS.md` and `packages/db/AGENTS.md` before the group that touches them.
- Addresses, heights and counts in design.md are as of 2026-12-08. Read the chain or the code before trusting one.

Groups 1 and 2 ship first and need no downtime. Groups 3 to 6 are written and verified locally, then run in the order of design.md, Migration Plan.

## 1. Nickname refresh moves the profile

- [x] 1.1 Confirm what `fetchByNickname` (`packages/cosmo/src/server/user.ts:9`) returns as the account id and which callers fill `user_address.cosmo_id` today; record both in design.md under "As built". Verify by reading the type and one read-only production count of rows with `cosmo_id`.
- [x] 1.2 Add `address_map` to `packages/db/indexer-migrations/` (hand-written SQL, `CREATE TABLE IF NOT EXISTS`, columns as design Decision 4, a partial index on `applied_at IS NULL`) and mirror it in `packages/db/src/indexer/schema.ts`. Verify the SQL applies twice without error on a scratch local Postgres and checks pass for `web`.
- [x] 1.3 In `packages/lib/src/server/user.ts`, add a pure decision `addressChange({ cachedCosmoId, fetchedCosmoId })` returning `move` or `split`, with tests for equal ids, different ids and a missing id on either side. Verify `bun test` passes.
- [x] 1.4 Implement the move (design Decision 9): update `user_address.address`, `lists.profile_address`, `pins.address` and `locked_objekts.address` in one transaction and insert the pair into `address_map` (`source 'refresh'`); call it from the address-change branch in `packages/api/src/services/profile.ts:153`. Verify read-only: log the statements a move would run for one production profile whose Cosmo address changed, without executing them, and checks pass for `web`.
- [x] 1.5 Update `packages/api/AGENTS.md` or `packages/db/AGENTS.md` where they describe nickname refresh and `user_address`; verify the text matches the code by reading both.

## 2. Explorer link

- [x] 2.1 Load `vercel-react-best-practices`. Change `apps/web/src/lib/explorer.ts` to `explorerTxUrl(hash, at)` choosing Abstract or Base by the freeze time (design Decision 10), with a test for a time on each side and the boundary; pass the leg's time in `apps/web/src/features/moderation/tracking/staff-trade-legs.tsx`. Verify the test passes and checks pass for `web`.

## 3. Map and rewrite scripts

- [x] 3.1 `apps/worker/src/script/build-address-map.ts` (design Decision 5): pure modules for the `aggregate3` encode and decode and for the pairing rules (agree, resolve, no entry, nickname disagreement), each with tests; the script prints the report and writes only with `--apply`. Verify by a dry run against production (read-only) whose counts are within 1% of 632,964 mapped wallets and report zero nickname disagreements; record the counts in design.md under "As built".
- [x] 3.2 A one-off command, documented in the script's header, that extracts `address` and `nickname` from the owner's 2026-12-07 dump into a local file for 3.1's nickname pairs. Verify it yields 729,281 rows with a non-empty nickname (one of the dump's 729,282 is empty) and that the file path is gitignored.
- [x] 3.3 `apps/worker/src/script/apply-address-map.ts --indexer`, bulk and targeted modes (design Decision 7), dry run by default: the dry run prints row counts per table that would change and the free-disk requirement. Verify on a local Postgres loaded with a sample (a few thousand transfers and objekts exported read-only from production) that after `--apply` no mapped Abstract address remains in `transfer`, `objekt` or `vote`, row counts are unchanged, `pg_indexes` for `transfer` is identical before and after, and a second `--apply` changes zero rows.
- [x] 3.4 `apply-address-map.ts --app` (design Decision 8), dry run by default. Pure planners with tests for the profile merge (new row absent, new row unlinked, both linked to different accounts) and the pin/lock conflict rule. Verify on the local app database, with the owner's approval for the test rows, that a split profile merges as the spec's scenario says and a second run changes nothing; verify the session re-seal with a session sealed locally under a test key.
- [x] 3.5 SQL for the block offset (design Decision 6), one statement per column, each with `WHERE <column> > 0` so a second run is a no-op. The file's header says it runs only before the Base indexer starts (Migration Plan step 8): once Base rows exist, a positive value is no longer an Abstract one. Verify on the local sample that order within a table is unchanged and every value is negative.
- [x] 3.6 `apps/worker/src/script/repair-polygon-merge.ts` (design Decision 11), dry run by default, with a header documenting the two one-off extractions from `backup_test.sql` (the `transfer_old` rows with an unmapped side; the 99 tokens with last Polygon owner, majority Abstract wallet, re-mint receiver, time and hash). A pure planner with tests builds the blank-side updates and the inserted rows from those files, including "side already filled" and "transfer with that hash exists". Verify the extraction yields 1,168 blank `from` sides, 1,168 blank `to` sides and 99 tokens, and that a read-only dry run against production matches every one of them to exactly one row or objekt.
- [x] 3.7 Add the scripts and their order to `apps/worker/AGENTS.md`; verify each documented command runs as written in dry-run mode.

## 4. Indexer on Base

- [x] 4.1 Read one real Cosmo user operation on Base that calls `batchUpdateObjektTransferability` (or, if none exists yet, a mint) and record in design.md under "As built": the `handleOps` argument layout, the account's `execute` and batch selectors, and how `(sender, nonce)` ties an operation to its `UserOperationEvent`. Verify by decoding that transaction by hand with the recorded layout.
- [x] 4.2 Add ABI codecs for `handleOps`, `UserOperationEvent` and the account calls under `apps/indexer/src/abi/`, and a pure `parseUserOperations(tx, events)` returning the inner calls of successful operations, with tests built from the 4.1 transaction's real input: a successful operation, a failed one, an operation to another contract. Verify `bun test` passes.
- [x] 4.3 `packages/lib/src/index.ts`: Base values for `OBJEKT`, `COMO`, `GRAVITY`, new `COMO_LEDGER`. `apps/indexer`: `START_BLOCK` default 62,393,001, `MULTICALL3_DEPLOY_BLOCK`, the EntryPoint log filter in `processor.ts`, and `parser.ts` reading transferability changes and reveals from both direct transactions and user operations (design Decision 3). Verify the existing parser and transferability tests pass, a new test covers a change arriving each way, and checks pass for `indexer`, `worker` and `web`.
- [x] 4.4 `apps/indexer/src/remint.ts`: `decideRemint` (design Decision 2's table) with a test per row, plus the TypeORM model for `address_map`. Verify `bun test` passes.
- [x] 4.5 Wire it into `main.ts`: resolve known objekts for the chunk's `from = NULL` transfers in one query, apply `decideRemint`, and fetch metadata and chain transferability only for the rest. Keep the batch SERIALIZABLE. Verify with the existing `hold` and `mint-transferability` tests and checks pass for `indexer`.
- [x] 4.6 Run the indexer locally against Base and a local database restored from the sample of 3.3, from a start block inside the re-mint window, for 20,000 blocks. Verify: a re-minted sample token has no new transfer row and its `received_at` is unchanged; a new token id is recorded as a mint; one of the 23 known changed-person tokens gets a transfer row from the old owner's Base address; COMO balances appear for Base addresses and none for the ledger. Record blocks per second in design.md under "As built" and, if it is under 50, check SQD Portal support for Base through `ctx7` and record the chosen RPC setup. Run 2026-12-08 on 990 blocks with every check passing (design.md, As built); the owner picked a public RPC to start with (design.md, Free block sources compared), which measured 34 blocks a second.
- [x] 4.7 Update `apps/indexer/AGENTS.md` (re-mints, user operations, the map, `START_BLOCK`), `apps/indexer/README.md`, `.env.example` (`INDEXER_RPC_ENDPOINT`) and the Polygon/Abstract note in `packages/db/AGENTS.md` (Indexer data: block offset, Base era). Verify each statement against the code by reading.

## 5. Cutover (owner runs each write)

- [x] 5.1 Read-only, with the owner's go-ahead: free disk on the VPS, sizes of `transfer` and its indexes, `squid_processor.status`, and that no transfer is newer than 2026-12-07 01:00:43. Record them in design.md and pick bulk or batched mode for 5.4. Verified by the recorded numbers.
- [x] 5.2 Owner backs up both databases, stops worker and indexer, applies the `address_map` migration and runs `build-address-map --apply`. Verify read-only that `address_map` row count equals the dry run's. Done 2026-12-08: only the indexer database was backed up, off the VPS (owner's choice); 632,961 entries inserted, 632,978 with the web's 17 `refresh` entries.
- [x] 5.3 Owner runs `repair-polygon-merge --apply`. Verify read-only: zero transfers with `from = ''` or `to = ''`; 99 new transfers whose hashes are the 2025 re-mints'; for each of those objekts the latest transfer's receiver equals `objekt.owner` unless the objekt moved again on Abstract; `transfer` row count is 5.1's plus 99. Done 2026-12-08: 2,336 blank sides filled and 99 transfers inserted; a second run plans nothing.
- [x] 5.4 Owner runs `apply-address-map --indexer --bulk --transfer-in-place --apply` (the mode 5.1 picked), then the block offset statements and `TRUNCATE como_balance`. Verify read-only: zero mapped Abstract addresses left in `transfer`, `objekt`, `vote`; `transfer` and `objekt` row counts equal 5.3's; `pg_indexes` for `transfer` equals the list saved in 5.1; `max(block_number)` is negative on each shifted table. Done 2026-12-09, with the web stopped and the secondary indexes of `objekt` and `transfer` dropped for the run and recreated after it (design.md, Cutover as run): no mapped address left, row counts unchanged, 14 `transfer` and 10 `objekt` indexes valid under their old names, every shifted height negative.
- [x] 5.5 Owner runs `apply-address-map --app --apply`. Verify read-only: no `user_address`, `lists`, `pins` or `locked_objekts` row holds a mapped Abstract address; linked profile count is unchanged from the dump's 3,186 plus links made since; the skipped pairs are listed for the owner. Done 2026-12-09: 590,783 profiles moved and 37,257 merged; 1 pair and 22 shared-address entries skipped and listed.
- [x] 5.6 Owner resets the Subsquid state and deploys the Base indexer. Verify read-only after the first batches: `squid_processor.status` height is above 62,393,001 and rising, `transfer` gains no `from = NULL` row for a token minted before the freeze, and `address_map` gains `remint` rows only for wallets that had no entry. Done 2026-12-09: started from 67,098,000 after one pass over block 64,161,910; over the first 3 million re-mints no known token got a mint row and `address_map` gained no entry.
- [ ] 5.7 Once the indexer is at the Base head: `fix-transferability` dry run against Base, its counts reviewed by the owner, then the apply; then start the worker and deploy web. Verify the trade verifier's next run reads a head from the Base RPC and cancels no offer for a missing objekt, and one mapped production profile opened in the browser shows its pre-freeze history, pins and lists under its Base address.

## 6. Close

- [x] 6.1 Run `bun run check` for the whole repo and `bun run build`; verify both pass.
- [x] 6.2 Update the root `AGENTS.md` if the Environment or Commands sections changed (the RPC default, the indexer's chain), or state in this file that none changed; verify by reading the diff of every `AGENTS.md` against what groups 1 to 5 altered. Done 2026-12-08: the root `AGENTS.md` needed no change, since its Environment and Commands sections name neither the chain nor an RPC; the RPC default lives in `.env.example` and `apps/indexer`.

## Workflow follow-up

- Delete the nickname-pair file and the two repair files extracted from the dumps once 5.5 is verified. Keep `backup_test.sql` itself: it is the only copy of the Polygon-only rows.
- No old `transfer` table was kept, so there is none to drop. Rebuild the two primary keys the in-place rewrite bloated: `REINDEX INDEX CONCURRENTLY` on `transfer`'s and `objekt`'s.
- Before the worker starts: replay or remove the `pending_transfer` row of token 246722 (design.md, Cutover as run).
- Owner decides the entries left out: 1 pair linked to two accounts, 22 entries sharing a Base address, 4 nickname disagreements.
- Choose the head's RPC endpoint (design.md, Open Questions).
- Archive the change after the owner confirms the cutover.
