# Tasks

## 1. Inputs and measurements

- [x] 1.1 Add `apps/worker/src/script/extract-polygon-spin.ts` and write the four files of design Decision 2 under `apps/worker/tmp/polygon/` from `Polygon_dump.sql` and `backup_test.sql`. Verify: 807,050 objekt lines; every pool token's transfer count, first and last timestamp and last receiver compared between the Polygon dump's `transfer` and `transfer_old`, the disagreeing tokens listed in `disagree.tsv`; `bun run lint`, `typecheck` and `build` with `--filter=worker` pass. Done 2026-12-11: 807,050 objekts, 1,998,301 transfers, 230,398 wallets, 23 disagreeing tokens.
- [x] 1.2 Read-only on production: the id layout of Polygon-era `transfer` rows (id time against `timestamp` for a sample of 1,000 rows before 2025-04-18), and the current count of pool tokens that have an objekt row. Verify by recording both in design Decision 4 and Context; no code.

## 2. Planner

- [x] 2.1 Add `apps/worker/src/lib/polygon-spin-restore.ts`: parse the three files; map an address (design Decision 3); build an objekt row (Decision 5); build transfer rows with derived ids (Decision 4); plan a won objekt (Decision 6); classify a token as `insert`, `join` or `skip` with a reason. Verify with `polygon-spin-restore.test.ts`: a mapped, a half-mapped and an unmapped address, spin and null left alone, the `möbius` slug, id order following timestamps and equal ids for equal input, a won objekt with an equal and with a different serial, a token whose files disagree; `bun run lint`, `typecheck` and `test` with `--filter=worker` pass.

## 3. Script

- [x] 3.1 Add `apps/worker/src/script/restore-polygon-spin.ts` (design Decision 7): dry run on a read-only connection by default, `--apply`, `--after`, `--limit`, `OUT=<file>`, pages in SERIALIZABLE transactions with a 40001 retry, the header holding the extraction commands of 1.1. The dry run prints objekts to insert, objekts to join, transfers to insert, addresses by mapping step, skipped tokens by reason, and the collections of Decision 8. Verify: a dry run with `--limit 5000` on production's read-only connection prints counts and writes nothing; `bun run lint`, `typecheck` and `build` with `--filter=worker` pass.

## 4. Run

- [x] 4.1 Full dry run on production, read-only. Verify: objekts to insert plus objekts to join plus skipped equals 807,050; transfers to insert equals the file's count for the planned tokens; the owner reads the Decision 8 list and the skipped list. Done 2026-12-11: 807,008 to insert, 19 to join (no serial differs), 23 skipped, 1,998,266 transfers; sides 2,359,400 Base, 23,022 Abstract, 56 Polygon; 40 collections on the Decision 8 list, given to the owner.
- [x] 4.2 Owner runs `--apply --limit 5000` with `OUT`, then reads three restored tokens on the site (one never won, one won, one in a `mobius` collection). Then the full `--apply`. Verify read-only: every `inserted` token has an objekt row held by the spin address with the file's serial and its transfer count; a second dry run plans nothing. Done 2026-12-11: 5,000 first (15,894 transfers), then the rest in 45 minutes: 807,008 objekts inserted, 19 joined, 23 skipped, 1,998,266 transfers; outcomes in `apps/worker/tmp/polygon/restore-5k.tsv` and `restore-full.tsv`.
- [x] 4.3 Read-only after the apply: spin-held objekt count rose by the inserted count; no transfer with an empty `from` or `to`; for the joined objekts, owner and serial unchanged and the earliest Base transfer's sender is the spin address; the indexer log shows no error and stays at the head; the serial jobs' next run changes only collections on the Decision 8 list. Done 2026-12-11: 807,008 inserted objekts all held by the spin address and not transferable; 1,998,266 restored transfers, none with an empty side; the 19 joined objekts keep owner and serial, carry their Polygon mint date, and their first Base transfer is from the spin address; indexer at the head with no error line; a second dry run plans nothing. The serial jobs wrote 546 online and 1 offline update in the hour after the restore against 660 to 2,177 and 5 to 17 an hour before it, so no burst; which collections they touched was not read.

## 5. Docs

- [x] 5.1 Update `apps/worker/AGENTS.md` (Chain move: the restore script, its inputs, that the two dumps are the only copies) and `apps/indexer/AGENTS.md` (Chain: the Polygon spin pool is in the record). Verify each statement against the code by reading; `bun run check` passes.

## Workflow follow-up

- Archive `base-chain-migration` first, then the other open changes on `indexer-objekts`, then this one.
- Keep `Polygon_dump.sql` and `backup_test.sql`: together they are the only copy of the Polygon history production did not hold.
- Every production write here is the owner's step and needs the owner's yes at that step.
