# Tasks

## 1. Worker

- [x] 1.1 Add `own?: true` to the entry type of `collection.serial_anchors` in `packages/db`. In `withConfirmed`, take `own` entries out of the anchors and their tokens out of the reads, and return them as `own`, with a conflict for a read that differs. Tests: the HaYeon case (29519320 is 1, 29519351 is 38, 29520541 is 1222), a read of 29519351 as 38 and as 32, and a collection with no reads. Verify: lint, typecheck and tests pass for `worker` and `@repo/db`, and `worker` builds.
- [x] 1.2 Require `own` in `Numbering` and apply it in `computeOfflineSerialUpdates`, never over a v1 serial. Verify: `bun run typecheck` fails for a caller that leaves it out; lint, typecheck, tests and build pass for `worker`.
- [x] 1.3 Add the `only` command to `script/serial-anchor.ts`, its refusals, its lines in `list` and its header text. Verify: a read-only dry run on production for `only 29519351 38` plans 453 changes (451 by -6, 29520541 by -2, 29520543 by -1) and leaves 29519351 out; `list` output for today's entries is unchanged; lint, typecheck and build pass for `worker`.

## 2. Estimated serials

- [x] 2.1 In `anchoredSerialIds`, stop an `own` entry from anchoring its range and count its own token as exact. Verify against the local database: with only that entry in a range, its token is exact and a neighbour is not; lint, typecheck and tests pass for `@repo/api`, and `web` builds.

## 3. Documentation and measure

- [x] 3.1 Update `apps/worker/docs/offline-serials.md`: the `own` entry, and the HaYeon example under "Confirmed serials" and "Grids". State whether any `AGENTS.md` changed. Verify: `bun run check` passes.

  Done 2026-12-24. No `AGENTS.md` changed: the worker's points to the doc, and the script's header has the new command.
- [x] 3.2 Read-only dry run of every offline collection on production, with the worker's `COSMO_OBJEKT_WRITES`, before and after the change. Verify: no shown serial moves from the code alone.

  Done 2026-12-24 with the new code only, 3,020 collections on their stored ranges: 0 shown serials would move, so the change moves none. `only 29519351 38` as a dry run plans 453 moves of -6 to -1.

## 4. Production (each step needs the owner's approval)

- [x] 4.1 The owner deploys the worker and the web, then decides whether to renumber HaYeon now or wait for a Cosmo read or a holder's number between 29519351 and 29521735. Verify: the decision and its reason are written here.

  Web and worker deployed on 2026-12-24 (`2d2c94f4`). The owner chose to renumber the same day: no holder can be asked, and the numbers shown until then were a weaker guess.
- [x] 4.2 With the owner's approval, save the collection's serials to a file, check the dry run's result with a script that does not use the worker's code, then run `APPLY=1 … serial-anchor.ts only 29519351 38 "reported by promise00"`. Verify: 29519351 reads 38, 29520541 reads 1222, all 4 Cosmo reads still match, only the 453 planned serials moved, and a second dry run plans no change.

  Done 2026-12-24 18:34 MYT with the owner's approval. An independent count matched the plan before the write; 453 serials moved (451 by -6, one by -2, one by -1), 29519351 reads 38, 29520541 reads 1222, the 4 reads match, there are no repeats, and a second dry run plans no change.

## Workflow

- The owner approves the commit, the push, the deploy and 4.2 one by one.
- `/openspec-archive-change one-objekt-serial` once 4.2 is done, or once the owner decides against it.
