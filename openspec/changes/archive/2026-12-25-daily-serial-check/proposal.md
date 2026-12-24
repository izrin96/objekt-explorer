# Proposal

## Why

Nothing looks for wrong serials on production. Ten online collections showed a first objekt at #0 from September until a hand audit on 2026-12-24, which left 2,184 serials one too low. The same audit found 14 Cosmo reads that disagreed with the serial we show and 23 repeated serials our own count had made. All of them are fixed now, so a check that starts today starts clean.

## What Changes

- Once a day, and once after every start, the worker checks the serials we show for three things that are always wrong:
  - an objekt still at #0 an hour after it was minted, if it was minted after the v1 cutoff;
  - a Cosmo read that disagrees with the serial we show;
  - a serial held twice in one collection, where our own count gave at least one of the two.
- When it finds any, it logs one error with the counts and a few examples, and Sentry receives it. A warning would stay in the worker's log, which every deploy wipes.
- When it finds none, it logs one line that says so.
- Two known repeats are left out until someone can say which holder is right: JiWoo 108A #3078 and HyeRin 105A #647.

It only reads. It never changes a serial and never calls Cosmo's API.

## Capabilities

### New Capabilities

- `worker-serial-check`: what the worker looks for in the serials we show, what it leaves out, and how it reports.

### Modified Capabilities

None.

## Impact

- Routes: none. No page or API answer changes.
- Code: `apps/worker` only (one job, one pure module with tests, the schedule in `index.ts`, `AGENTS.md`).
- Load: one read-only pass over the indexer and one read of the main database, under a minute in all (design.md has the timings).
- No migration, no new dependency, no new environment variable.

## Non-goals

- Fixing what it finds. Each kind has its own fix, and a write to production needs the owner's approval.
- Repeats Cosmo made itself: 474 today, all on objekts minted before the v1 cutoff.
- The 11 real #0 objekts of August 2022, which are older than the cutoff.
- Serials that are only estimates (about 323,000 physical ones). Nothing shows them right or wrong.
- A page in the staff console.
