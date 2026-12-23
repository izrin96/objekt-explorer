# Tasks

## 1. The fit (apps/worker/src/lib)

- [x] 1.1 In `drop-grid.ts`, let `gridOf` take slot indexes, and add `fitPartialGrid(region, roster)` with the minimums (5 members, half the roster) per design. Tests in `drop-grid.test.ts`: Cream02 322A's 12 members and foreign tokens (read once from production, trimmed to what the fit needs) give size 100, Nien at 29952699–29952798 and HaYeon in slot 6; two sizes give no grid; a first minted member outside slot 1, a sibling's token inside, 8 of 24 members, and 3 of 4 members each give none; a member's token in a neighbour's slot rules a size out. Every existing test passes unchanged. Verify: `bun test src/lib/drop-grid.test.ts`, then lint, typecheck and build for `worker`.

## 2. Wiring (apps/worker/src/job)

- [x] 2.1 In `serial-grids.ts`, return the roster from `loadDrop`, and have `fitDrop` fall back to `fitPartialGrid` when there is no grid, the drop is pinned and it is short of the roster, saying whether the fit is partial. Verify: a read-only `script/drop-grid.ts Cream02 322A triples` on production reports a fit of slot 100 with members still to mint and 0 serials to change (Nien's manual anchor already holds the right count); lint, typecheck and build for `worker`.
- [x] 2.2 In `populate-serial.ts`, let `settleDrop` write a partial fit without marking, and log it only when it writes. Put the write-or-not and mark-or-not decision in a pure function in `lib/drop-grid.ts` with tests for complete, partial, unpinned, and incomplete full fits. Verify: those tests, then lint, typecheck and build for `worker`.
- [x] 2.3 Have `script/drop-grid.ts` call a partial fit "partial" in its verdict and totals, and update its header and `apps/worker/docs/offline-serials.md` ("Grids": what a partial fit is, its gates, that it is never marked, why the first slot must be taken). Verify: a dry run of one season prints the new verdict; lint, typecheck and build for `worker`.

## 3. Production (each write needs the owner's approval)

- [x] 3.1 Dry run `script/drop-grid.ts` for every season from `main` and from the branch, read-only on production with the worker's `COSMO_OBJEKT_WRITES`, seasons in parallel. Verify: no drop or run that fits on `main` changes its slot, no known serial goes from right to wrong, and the drops that newly fit with their serial moves are shared with the owner. Lint, typecheck and build for `worker` pass on the branch.
  Result, 2026-12-23, all 9 seasons on `ac59d5cd` (the later commit only refuses odd sizes, and neither fit is odd): no fitted drop or run changed and no serial moves. Two partial fits: Cream02 322A (slot 100, 12 members with new ranges, known 0 to 1 of 1) and Summer25 204A (slot 5000, 1 member with new ranges, known 3948 of 3948). Seven unfitted Summer25 idntt runs (202A to 205A) are now held by 204A.
- [ ] 3.2 After the owner deploys the worker, watch the next drop with members missing. Verify: read-only, its minted members hold their slots within 10 minutes of the fit, none carries a fit time, and a second look an hour later shows no serial moving back and forth.

## 4. Documentation

- [x] 4.1 Check `apps/worker/AGENTS.md` and the root `AGENTS.md`: the rules live in `docs/offline-serials.md` (2.3), so state that neither changed, or update the line that did. Verify: `bun run check` passes.

## Workflow follow-up

- `/openspec-archive-change partial-drop-grid` once 3.2 is done.
