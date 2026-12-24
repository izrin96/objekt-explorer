# Tasks

## 1. The check

- [x] 1.1 Add `apps/worker/src/lib/serial-check.ts`: from plain rows (objekts at 0, reads with their shown serials, holders of repeats, manual anchors, the enabled kinds and the known repeats) it returns the findings and the report text. Tests cover every scenario of the spec that needs no database, including the known repeat beside a new one and the cap of five examples. Verify: `bun run lint`, `typecheck`, `test` and `build` pass for `worker`.
- [x] 1.2 Add `apps/worker/src/job/check-serials.ts` with the reads of design.md, the indexer's inside one `READ ONLY` transaction with a local `statement_timeout`; one `error` when something is found, one `info` when nothing is. Verify: lint, typecheck, test and build pass for `worker`, and `EXPLAIN` on production (read-only) shows the repeat read using `idx_objekt_collection_serial`.
- [x] 1.3 Schedule it in `apps/worker/src/index.ts`: `22 20 * * *` under its own lock tag, only where `indexerWrites` is on, and as the last start-up run. Verify: lint, typecheck, test and build pass for `worker`.
- [x] 1.4 Update `apps/worker/AGENTS.md`: a short "Serial check" section (what each finding means and which fix belongs to it, and that a settled known repeat leaves the list) and the logging exception for its daily line. In the same Logging paragraph, point the Sentry privacy rule at `@repo/lib/error-scrub`, since the section of `apps/web/AGENTS.md` it names no longer exists. Verify: `bun run check` passes.

## 2. Proof on production data, read-only

- [x] 2.1 Run the job function once by hand on read-only connections, with production's `COSMO_OBJEKT_WRITES`. Verify: it finds nothing, finishes within a minute or so, and its counts before exclusions match a separate `psql` count (474 repeats of Cosmo's own and 2 known on 2026-12-24).

  Done 2026-12-24: nothing wrong, 44 seconds, 30,062 reads compared. It sees the 476 repeats `psql` counted, and with the known list emptied it reports the 2 known ones only.
- [x] 2.2 Show that it would have caught the bugs of 2026-12-24: run the pure module on the saved lists from before the two fixes (`first-token-zero-before.csv` and `swapped-serials-before.csv` in `.claude/worktrees/prototypes/serial-checks/`). Verify: it reports the 10 objekts at #0 and the 23 repeats; write the numbers here.

  Done 2026-12-24: 10 objekts at #0 in 10 collections, and 23 repeats in 17 collections. The list saved after the fix gives 0 repeats.
- [x] 2.3 Pass a sample report through `scrubEvent`. Verify: collections, serials and tokens stay readable, and nothing in it names a person.

  Done 2026-12-24: the text comes through unchanged.

## 3. After the deploy

- [x] 3.1 The owner deploys the worker. Verify in its log: the start-up check ran and says nothing is wrong, and the next morning's 04:22 (Malaysia) run did too.

  Done 2026-12-25: the start-up run of 24 Dec 21:26 compared 30,064 of 30,064 reads and the 25 Dec 04:22 run 30,148 of 30,148 (Malaysia time), both with nothing wrong and no error in the log.

## Workflow follow-up

- Code review with a third reviewer who tries to build wrong serials that the check misses, and correct ones that it reports.
- `/openspec-archive-change daily-serial-check` after 3.1.
