# Tasks

## 1. Pairing rule

- [x] 1.1 In `packages/lib/src/spin-pairing.ts`, add `season` to the events and `tx` to the mints, match artist and season, and take each transaction's mints to one address whole or not at all. Verify: `spin-pairing.test.ts` has a test for every new or changed scenario in `specs/web-spin-results/spec.md`, the tests that exist still pass, and lint, typecheck and build pass for `@repo/lib`.
- [x] 1.2 Correct the Spin section of `docs/objekts.md`: a reward has the season of the objekt spun, and several mints to one address in one transaction are bought unless each has a spin of its own. Verify: both lines give the measured counts and dates from the proposal and the design.

## 2. Server read

- [x] 2.1 In `packages/api/src/services/activity/spin-rewards.ts`, read the season and the hash in the existing statement and pass them on. Verify: lint, typecheck and build pass for `@repo/api` and the web app.
- [x] 2.2 Time the old and new read on production, read-only, for the first `/activity` page and for the profile with the most spins. Verify: `EXPLAIN (ANALYZE)` of both, run in turns, shows the same indexes and no clear slowdown, and the numbers are written under this task.
  - 2026-12-27 18:24 UTC, 300 rows a page, median of 8 runs each, old then new: `/activity` 3.0 and 4.8 ms, `/activity` on Spin 6.3 and 10.5 ms, the profile with the most spins 5.4 and 4.4 ms. Same indexes. Pages read: 1,655 and 1,655; 4,592 and 4,312; 3,915 and 3,915. The 2 to 4 ms more on `/activity` is accepted: the pages read did not grow.
- [x] 2.3 Run old and new pairing over the same four days of production rows, read-only. Verify: no pair crosses seasons, the two double rewards in the design keep their spins, and every other changed pair is listed and explained.
  - 2026-12-23 to 26: 55,313 spins, 50,078 pairs before and 50,061 after, none across seasons. 25 changed: 13 had taken another season and 12 a bundle; 8 of them now show a reward that came later, 17 show Broke. Both double rewards keep their spins (the other one is on 2026-12-21 or 22, read separately).

## 3. Live feed

- [x] 3.1 In `apps/web/src/features/activity/live-spins.ts`, pass `objekt.season` and `transfer.hash`. Verify: `live-spins.test.ts` covers a purchase from another season, a bundle after a pending spin, two rewards in one transaction, and a transaction that arrives in parts, and lint, typecheck and build pass for the web app.

## 4. Whole change

- [x] 4.1 Change the `reprint-mark` plan (its proposal, design section 3, spec and tasks) to use this pairing with no rule of its own. Verify: no line there says any season counts or that a transaction's objekts are never a result, and `openspec validate reprint-mark --strict` passes.
  - Its `tasks.md` held neither rule and needed no edit.
- [x] 4.2 Open `/activity` and a profile's Activity history tab, signed out, with Spin, Mint and All. Verify: a spin that wrongly held a reward shows the right one or Broke, and the objekt it held is listed as a mint.
- [x] 4.3 Run `bun run check`, and update the `AGENTS.md` of each touched package if a convention or trap changed, or state here that none did.
  - None did. The trap about joining `collection` is a comment at the query.

## Workflow follow-up

- Deploy the web, then look at one spin from the sale's first hours that crossed seasons.
- Archive the change once it is live.
