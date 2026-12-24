# Tasks

## 1. The rule

- [x] 1.1 In `serial-math.ts`, skip other collections' tokens first, and return the token spans to read for them (`foreignSpans`). Tests: the Nien and Lynn cases, a drop explained in part, and random batches where knowing the other collections' tokens makes every serial exact.
- [x] 1.2 In `serial-batches.ts`, read those tokens and return them with the anchors (`mergeConfirmed`); a collection's own newest mints never count as another's. Every path that writes offline serials takes both. Verify: `bun run typecheck` fails for a caller that passes anchors alone.
- [x] 1.3 Update `docs/offline-serials.md`. Verify: `bun run check` passes.

## 2. Measure

- [x] 2.1 Read-only dry run of every offline collection on production, with the worker's `COSMO_OBJEKT_WRITES`. Verify: the only shown serials that move are 8528392 (21399 to 21400), 8858275 (498 to 499) and 8858276 (499 to 500).

  Done 2026-12-24 on the final code, 3,020 collections: exactly those three move, and new mints get their first serial.

## 3. Production

- [x] 3.1 After the owner deploys the worker, and with their approval, apply `atom02-nien-301a` and `atom02-lynn-301a` with `renumber-serials.ts --apply`. Verify: the three serials read back, a second dry run plans no change, and a check that does not use the worker's code finds no provable serial wrong.

  Done 2026-12-24 on worker `d0787ce9`, with the owner's approval: the three serials read back as listed, nothing else in the two collections moved, and a second dry run planned no change. The independent check over every offline collection found 0 of 622,333 provable serials wrong.

## Workflow

- The owner approves the push, the deploy and 3.1 one by one.
- `/openspec-archive-change skip-foreign-tokens` once 3.1 is done.
