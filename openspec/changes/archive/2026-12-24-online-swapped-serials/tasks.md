# Tasks

## 1. The rule

- [x] 1.1 In `lib/online-anchors.ts`, number a collection's post-cutoff rows from its known serials under the design's rule, and return the serials with the conflicts. Tests, one per scenario of the spec, with the real tokens where the spec names them; `autumn26-kenshiro-214z` (a step of 1, then three objekts of one second out of order); two equal known serials in one second.
- [x] 1.2 Add a random test with known truth: batches of one second in shuffled order, real steps between seconds, some serials known. Verify: every known serial is shown, no serial repeats, and every objekt outside a swapped second and between two known serials on one count is exact.
- [x] 1.3 Use it in `processCollection`, `script/serial-anchor.ts` and `script/cosmo-objekt-plan.ts`, so a preview and the job cannot differ. Verify: undoing the rule in any of them fails a test or the type check.
- [x] 1.4 Update `apps/worker/AGENTS.md` (Confirmed serials, online). Verify: `bun run check` passes.

## 2. Measure before any write

- [x] 2.1 Read-only dry run of `renumber-serials.ts` on every online collection with a known serial on a post-cutoff objekt, with the worker's `COSMO_OBJEKT_WRITES`, on current rows. Verify: the serials it would move equal the list of an independent script that shares no code with the worker (`online-rules2.py`, rule "final"), rerun on the same rows; 1,831 serials of 23 collections on 2026-12-24. Done the same evening on 4,404 collections: 1,831 shown serials of the same 23, equal to the independent list serial by serial; the other 4,381 move nothing.
- [x] 2.2 Check the result, not only the moves. Verify: every known serial equals its read or manual anchor, no serial minted before the v1 cutoff moves, and the 23 collections hold no repeated serial the worker calculated. Done: 14 known serials wrong before and 0 after, 23 repeats before and 0 after, no pre-cutoff serial moves.

## 3. Production

- [x] 3.1 Give the owner the moves per collection and get their approval **before the worker is deployed**, since the new worker applies them at each collection's next mint or read. Done 2026-12-24: list and totals given, approved.
- [ ] 3.2 After the deploy, save the 23 collections' serials, then run `renumber-serials.ts --apply` on them. Verify: the serials read back as planned, a second dry run plans no change, and the online job no longer warns about the 59. 2026-12-24, worker `b467e7eb`: 1,831 written as planned, the second dry run plans 0, 0 of 243 reads contradicted, the 20:05 MYT run kept them. Archived with one part open, at the owner's request: the job rechecks the last 13 reads about 21:15 MYT, and only then can its log show that the warning is gone. The dry run, which takes the same step, reports no conflict.

## Workflow

- The owner approves the push, 3.1 and 3.2 one by one.
- `/openspec-archive-change online-swapped-serials` once 3.2 is done.
