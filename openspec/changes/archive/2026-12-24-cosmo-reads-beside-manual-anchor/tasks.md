# Tasks

## 1. Numbering (apps/worker/src/lib)

- [x] 1.1 In `serial-math.ts`, make `computeOfflineSerials` and `anchorGaps` take a batch's end from its last anchor, and export `MAX_UNMINTED_SEPARATORS`. Tests in `serial-math.test.ts`: a batch 29519320–29522719 anchored at 38 on 29519351 and 2416 on 29521735 gives the next anchorless batch 3401 as its first serial; `anchorGaps` reports no gap for a next batch anchored at that serial; every existing test passes unchanged. Verify: `bun test src/lib/serial-math.test.ts`, then lint, typecheck and build for `worker`.
- [x] 1.2 In `cosmo-anchors.ts`, let the reads of a batch with a manual anchor and no v1 serial join it under the spec's fit rules, and return `shifts`. Tests in `cosmo-anchors.test.ts`, one per scenario of the first two new requirements, with the HaYeon numbers for the first three; two manual anchors with a read between them; a batch refused as a whole when one of two reads rises. The existing test "a batch pinned by a manual anchor: a disagreeing serial is a conflict" uses a rise and must pass unchanged; "an agreeing serial is dropped without a conflict" and "only batches no manual or v1 serial pins take confirmed anchors" change, since an agreeing read is now kept. Verify: `bun test src/lib/cosmo-anchors.test.ts`, then lint, typecheck and build for `worker`.

## 2. Reporting

- [x] 2.1 Carry `shifts` through `merge-tally.ts` (`withConfirmed`, `record`, `tallyWarning`, `tallyDetails`), and print them per collection in `script/cosmo-objekt-plan.ts`. Online merges report none. Tests in `merge-tally.test.ts`: shifts alone give a warning that names their tokens and does not call them conflicts; a later clean merge clears them. Verify: `bun test src/lib/merge-tally.test.ts`, then lint, typecheck and build for `worker`.
- [x] 2.2 Update `apps/worker/docs/offline-serials.md`, "Confirmed serials": reads join a manual anchor under the fit rules, what a shift is, and that a mistyped anchor shows up as a conflict or a shift. Verify: the section no longer says manual anchors always win over a read in their batch; lint, typecheck and build for `worker`.

## 3. Production (each write needs the owner's approval)

- [x] 3.1 Read-only dry run of `renumber-serials.ts --all-offline --stored-ranges`, from `main` and from the branch, with the worker's `COSMO_OBJEKT_WRITES`. Verify: the only collections whose planned serials differ hold a manual anchor and a disagreeing read; `cream02-hayeon-348a` moves by -6 only and 29519351 stays 38; the list of moves is shared with the owner. Lint, typecheck and build for `worker` pass on the branch. Done 2026-12-23 by running the old and new modules over one read-only snapshot (3,020 offline collections, 2.47M objekts, stored ranges), so new mints could not blur the difference, then `renumber-serials.ts` on the one collection that differed: `cream02-hayeon-348a`, 832 serials by -6, 4 conflicts before and 4 shifts after, 29519351 still 38.
- [x] 3.2 After the owner deploys the worker, and with their approval, apply `cream02-hayeon-348a` with `renumber-serials.ts --apply`. Verify: a rerun plans 0 changes; 29519351 is 38, 29521735 is 2416 and 29522536 is 3217; the next populate run that rewrites the collection reports four shifts and no conflict for it. Done 2026-12-24 (worker live at `5c133cde` since 2026-12-23 20:13:43 UTC, applied 20:38 UTC): 832 serials by -6, the other 454 unchanged; a rerun plans 0 changes; 29519351 is 38, 29521735 is 2416 and 29522536 is 3217. The apply run goes through the populate job's own `processCollectionOffline` and reported four shifts and no conflict; the scheduled job had not rewritten the collection yet. The two repeats design.md accepts are there: 1228 on 29520541 and 29520547, 1230 on 29520543 and 29520549. `cosmo-reads-fit-any-batch` removes them.

## 4. Documentation

- [x] 4.1 Check `apps/worker/AGENTS.md` and the root `AGENTS.md`: the rules live in `docs/offline-serials.md` (2.2), so state that none changed, or update the line that did. Verify: `bun run check` passes. Neither file changed: both leave these rules to `docs/offline-serials.md`.

## Workflow follow-up

- `/openspec-archive-change cosmo-reads-beside-manual-anchor` once 3.2 is done.
