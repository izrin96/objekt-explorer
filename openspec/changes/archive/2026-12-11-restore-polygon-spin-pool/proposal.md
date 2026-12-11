# Proposal

## Why

About 807,000 objekts were sent to Cosmo's spin address on Polygon between January and April 2025 and were never re-minted on Abstract. The 2025 merge copied only objekts it found on Abstract, so these have no objekt row and no transfer rows in production. The site therefore understates the spin pool and each collection's supply, and when one is won on Base it appears as a brand-new 2026 mint with its 2022 to 2025 history cut: 19 so far.

Restoring them was on hold because no file held their serials. The owner has now found the Polygon indexer's own dump (`Polygon_dump.sql`, Polygon block 72,410,234, data to 2025-04-16): its `objekt` table holds all 807,050 with a serial. For the 19 already won, the dump's serial equals the serial Cosmo's metadata gave production, 19 of 19.

## What Changes

- A one-off worker script restores the Polygon spin pool into the indexer database: one objekt row per token, held by the spin address, with the dump's serial, mint time and received time, and every Polygon transfer of that token.
- Past owners are written under their current address: Polygon wallet to Abstract wallet by the 2025 map, then to the Base wallet by `address_map`. An address with no mapping stays as the lowercased Polygon address.
- A restored objekt is stored not transferable, as every objekt the spin address holds.
- The spin-pool objekts already won on Base keep their row, owner and serial. They gain their Polygon transfers and their Polygon mint time, and their Base mint row becomes a transfer from the spin address.
- The script is a dry run on a read-only connection by default, writes only with `--apply`, in small transactions, and a second run changes nothing.
- No existing objekt's owner or serial changes.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `indexer-objekts`: adds what the record holds for objekts left in the Polygon spin pool, and what happens to one that was won before the restore.

## Non-goals

- The 6,353 never-re-minted objekts last held by a wallet and the 117 burned ones. Their owners are Polygon wallets Cosmo never moved; showing them is a separate decision.
- COMO balances and votes in the Polygon dump: production already holds the votes, and Polygon COMO was replaced.
- Recomputing serials. Restored objekts carry the dump's serial; the serial jobs are not changed. Any collection whose later serials would move because of a restored serial is reported by the dry run and decided before the apply.
- Any change to how the indexer handles a win from the spin pool: a known objekt held by the spin address already becomes a transfer from the spin address.
- No schema change, no migration, no web route or API change. Counts on existing pages rise because the rows exist.

## Impact

- New: `apps/worker/src/script/restore-polygon-spin.ts`, a pure planner in `apps/worker/src/lib/` with tests.
- New: `apps/worker/src/script/extract-polygon-spin.ts`, which writes the inputs under `apps/worker/tmp/` from `Polygon_dump.sql` (objekt rows) and `backup_test.sql` (`transfer_old`, which carries each transfer's hash, and `objekt_owner_mapping`). Neither dump is loaded into any database.
- Production indexer database: about 807,000 `objekt` rows (+3%) and about 2,000,000 `transfer` rows (+5%), an estimated 1 to 2 GB with indexes; 22 GB were free on 2026-12-10.
- `apps/worker/AGENTS.md` (Chain move) and `apps/indexer/AGENTS.md` (Chain).
- `base-chain-migration` is archived before this change, as for the other open changes on `indexer-objekts`.
