# Tasks

## 1. The step (apps/worker/src/job)

- [x] 1.1 Add tests to `lib/serial-math.test.ts` for the two real cases, with their ranges, first minted tokens and reads taken once from production, read-only: `atom02-kimlip-301a` as it was before 2026-12-24 (saved in `.claude/worktrees/prototypes/serial-checks/kimlip-301a-*`) and `cream02-s3-x-s23-601a`. Verify: the first ranges become 24484006 to 24484205 and 23316208 to 23316307, no serial repeats, and each read keeps its serial. Lint, typecheck and build for `worker` pass.
- [x] 1.2 Add `closeStoredGaps` to `serial-batches.ts` and let `storeRanges` take a transaction, per design ("One shared step that only closes gaps", "Ranges and serials in one transaction"). Verify: read-only, it returns null for `atom02-kimlip-301a` and the expected range for `cream02-s3-x-s23-601a`. Lint, typecheck and build for `worker` pass.

## 2. The writers

- [x] 2.1 Use it in `processCollectionOffline` when no rediscovery is needed, honouring `dryRun`, and in `confirmSlug`. Merge the anchors again on the new ranges, write both parts together, and add the log line and the "gaps closed" count. Lint, typecheck and build for `worker` pass.
- [x] 2.2 Print the changed ranges in `script/renumber-serials.ts` and `script/serial-anchor.ts`, and store them with the anchor under `APPLY=1`. Verify: a read-only dry run of `renumber-serials.ts --stored-ranges cream02-s3-x-s23-601a` lists the range and 8 serials by -100. Lint, typecheck and build for `worker` pass.

  Also run 2026-12-24, read-only and before the review fixes: a dry run of `serial-anchor.ts add 23316623 412` listed the same range, 23316108-23316307 to 23316208-23316307, and the same 8 serials by -100, and wrote nothing.
- [x] 2.3 On a throwaway local database holding KimLip's saved rows, its old ranges and its read marked due, run the confirmed-serial step. Verify: 274 serials move by -1200, the range is stored and the read is settled; a second run writes nothing; and when the serial write is made to fail, the old range is still stored and the read is still due. Drop the database afterwards.

  Done 2026-12-24 on the reviewed code (`e5eb1d98`), on two new local databases (`gaps_test_*`, dropped after). The reads are older than the 30-day due window, so the test dated them a day before the run.

  - KimLip, `confirmSlug` and the populate job: with the serial write made to fail, the range stayed 24482806 to 24484205, no serial changed and the read stayed due. The next run moved 274 serials by -1200, stored 24484006 to 24484205 and settled the read. A second run wrote nothing. The populate job also numbered its new mint.
  - Two collections in one populate run, KimLip's write made to fail: the other was numbered, the confirmed-serial step still ran, and the log warned "1 collection(s) failed".
  - The first member of a fitted drop (slot 400 from token 1000, first mint 1250, a restock 9000 to 9099 with 9010 = #211): no range changed, the drop still fitted and `grid_fitted_at` stayed. The read moved the restock's serials by -200, so token 9050 then repeats 1250's #251. With the token after the drop removed, so that no grid fits, the same data closed the gap to 1200 to 1399.
  - A token outside the ranges: `closeGapsThenMerge` closed nothing, and `confirmSlug` wrote no range. Without that token the gap closed.
  - `serial-anchor.ts` under `APPLY=1`: an add that closes the gap stored the range and 274 serials and read back 0 differences. With the job's lock held and another range added between the plan and the write, it wrote nothing and exited with status 1.

## 3. Production

- [x] 3.1 Archive `cosmo-reads-fit-any-batch` first. Then, read-only, compare every block-season offline collection before and after, with the worker's `COSMO_OBJEKT_WRITES`. Verify: list for the owner every range and serial that would move. Today that is 8 serials of `cream02-s3-x-s23-601a` and two blocks without objekts in `atom02-lynn-301a`; explain anything else before the deploy.

  Early run 2026-12-24, read-only, before the archive: 1,573 offline collections and the 6 pre-assigned ones, on rows read that day. Two change their ranges.

  - `cream02-s3-x-s23-601a`: 23316108-23316307 becomes 23316208-23316307. 8 serials move by -100: tokens 23316231 to 23316233 (124 to 126 become 24 to 26) and 23316235 to 23316239 (128 to 132 become 28 to 32).
  - `atom02-lynn-301a`: gains 8869603-8869702 and 8869704-8869803, where none of its tokens has minted. No serial moves for the step. Token 8858275 has 499 stored and computes to 498 with or without it.
  Repeated the same day after the review fixes, calling `closeGapsThenMerge` itself on the 1,573 collections and the same saved rows: the same two collections, the same ranges and the same 8 serials.

  Final run 2026-12-24, after the archive, on the code merged with `main` and freshly read rows: 1,573 collections, the same two change, with the same ranges and the same 8 serials.

- [x] 3.2 After the owner deploys the worker, read its log once both collections have had a mint or a read. Verify: one "gap closed" line for each, only the serials of 3.1 moved, and no gap is closed twice.

  Done 2026-12-24 with the owner's approval by `renumber-serials.ts --apply`, not by waiting for the worker, so no worker log line was seen. The script runs the same step: one "anchor gap closed" line for each collection; `cream02-s3-x-s23-601a` moved the 8 serials of 3.1 by -100, and `atom02-lynn-301a` gained its two empty blocks (its one other moved serial, 8858275 #499 to #498, comes from `cosmo-reads-fit-any-batch`). A second dry run of `cream02-s3-x-s23-601a` plans no change.

## 4. Documentation

- [x] 4.1 Update `apps/worker/docs/offline-serials.md` ("Anchor gaps"): when a gap is closed, that ranges and serials are written together, and that removing an anchor does not put a range back. Check `apps/worker/AGENTS.md` and state whether it changed. Verify: `bun run check` passes.

  `apps/worker/AGENTS.md` did not change: it already sends a reader of these files to `offline-serials.md`.

## Workflow follow-up

- `/openspec-archive-change close-serial-gaps` once 3.2 is done.
