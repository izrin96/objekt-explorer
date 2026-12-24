# Tasks

## 1. The step (apps/worker/src/job)

- [x] 1.1 Add tests to `lib/serial-math.test.ts` for the two real cases, with their ranges, first minted tokens and reads taken once from production, read-only: `atom02-kimlip-301a` as it was before 2026-12-24 (saved in `.claude/worktrees/prototypes/serial-checks/kimlip-301a-*`) and `cream02-s3-x-s23-601a`. Verify: the first ranges become 24484006 to 24484205 and 23316208 to 23316307, no serial repeats, and each read keeps its serial. Lint, typecheck and build for `worker` pass.
- [x] 1.2 Add `closeStoredGaps` to `serial-batches.ts` and let `storeRanges` take a transaction, per design ("One shared step that only closes gaps", "Ranges and serials in one transaction"). Verify: read-only, it returns null for `atom02-kimlip-301a` and the expected range for `cream02-s3-x-s23-601a`. Lint, typecheck and build for `worker` pass.

## 2. The writers

- [x] 2.1 Use it in `processCollectionOffline` when no rediscovery is needed, honouring `dryRun`, and in `confirmSlug`. Merge the anchors again on the new ranges, write both parts together, and add the log line and the "gaps closed" count. Lint, typecheck and build for `worker` pass.
- [x] 2.2 Print the changed ranges in `script/renumber-serials.ts` and `script/serial-anchor.ts`, and store them with the anchor under `APPLY=1`. Verify: a read-only dry run of `renumber-serials.ts --stored-ranges cream02-s3-x-s23-601a` lists the range and 8 serials by -100. Lint, typecheck and build for `worker` pass.
- [x] 2.3 On a throwaway local database holding KimLip's saved rows, its old ranges and its read marked due, run the confirmed-serial step. Verify: 274 serials move by -1200, the range is stored and the read is settled; a second run writes nothing; and when the serial write is made to fail, the old range is still stored and the read is still due. Drop the database afterwards.

  Done 2026-12-24 on two local databases (`gaps_test_*`, dropped after). The reads are older than the 30-day due window, so the test dated them a day before the run. `confirmSlug`: with the serial write failing, the range stayed 24482806 to 24484205 and the read stayed due; the next run moved 274 serials by -1200, stored 24484006 to 24484205 and settled the read; a second run wrote nothing. The populate job gave the same, then numbered only the new mint. A dry run wrote and counted nothing.

## 3. Production

- [ ] 3.1 Archive `cosmo-reads-fit-any-batch` first. Then, read-only, compare every block-season offline collection before and after, with the worker's `COSMO_OBJEKT_WRITES`. Verify: list for the owner every range and serial that would move. Today that is 8 serials of `cream02-s3-x-s23-601a` and two blocks without objekts in `atom02-lynn-301a`; explain anything else before the deploy.
- [ ] 3.2 After the owner deploys the worker, read its log once both collections have had a mint or a read. Verify: one "gap closed" line for each, only the serials of 3.1 moved, and no gap is closed twice.

## 4. Documentation

- [ ] 4.1 Update `apps/worker/docs/offline-serials.md` ("Anchor gaps"): when a gap is closed, that ranges and serials are written together, and that removing an anchor does not put a range back. Check `apps/worker/AGENTS.md` and state whether it changed. Verify: `bun run check` passes.

## Workflow follow-up

- `/openspec-archive-change close-serial-gaps` once 3.2 is done.
