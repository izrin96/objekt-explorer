# Chain move

Part of `apps/worker/AGENTS.md`, which points here.

## Chain move (Abstract → Base)

History and the cutover as run: openspec `base-chain-migration` (design.md). The address scripts are dry runs on a read-only connection (`PGOPTIONS='-c default_transaction_read_only=on'`) and write only with `--apply`; input files go under `tmp/`. `script/check-address-map.ts` checks `address_map` against Abstract's `ownerOf`.

**Late entries.** Cosmo keeps re-minting accounts: the indexer adds `remint` entries and the web `refresh` entries, with `applied_at` null. Until one is applied, that person's objekts sit under the Base wallet while their profile and offers sit under the Abstract address. `job/address-map/` applies them live (openspec `address-map-auto-apply`):

- It holds the verifier's lock, so no offer or trade is judged against a half-applied entry.
- An entry is planned with plain reads first; only an accepted entry opens the app transaction that locks seven tables, so a refused or waiting entry never queues that lock ahead of the web.
- `BEGIN` sits inside the `try`, and the run destroys both clients after a failed entry, so no aborted transaction returns to the shared pools.
- **Refused** entries wait for the owner, counted in an hourly `warn`: a Base wallet two entries point at, an old address that is another entry's Base wallet, two profiles linked to different accounts, an entry whose Base address is itself a key, a malformed or spin/null entry. An entry with a live Cosmo session waits for a working `COSMO_SESSION_KEY`.
- An applied entry can leave a list (the new address has its slug) or a Cosmo session behind; the run counts them in one `warn`. Move them by hand.

By hand: `apply-address-map.ts --app --unapplied --apply`, with the worker stopped or the job off, since the script takes no lock.

Two Abstract addresses on one Base wallet means one entry is wrong, never a shared wallet: `build-address-map` paired an account with the wallet holding its smallest and largest token, so an account that sent those away first got the receiver. The wrong side is the one whose other objekts the indexer wrote as owner changes from the shared wallet to another wallet; Abstract's `ownerOf` names their owner. Point that entry at the real wallet, then run `--app --apply`.

**Polygon spin pool.** `script/restore-polygon-spin.ts` restores the objekts the spin address held when Cosmo left Polygon (openspec `restore-polygon-spin-pool`); `script/extract-polygon-spin.ts` writes its inputs from the owner's two dumps, which are the only copy of that history and are never loaded into a database. Restored transfer ids are timed at the transfer, so they sort below every other id in the table.

The verifier reads the chain head through the worker's own `INDEXER_RPC_ENDPOINT`, and the web reads its own. An old-chain endpoint raises no error: the old chain has a block at the new height, so `seenUntil` reads months old and every trade reads as behind.
