# Tasks

## 1. The rule (apps/worker/src/lib)

- [x] 1.1 In `cosmo-anchors.ts`, replace the three paths of `mergeAnchors` with one decision per batch, and return `setAside`, per design ("One decision per batch", "Two v1 serials are never tested against each other"). `anchors` leaves out the ones set aside. Tests in `cosmo-anchors.test.ts` for every new or changed scenario in the spec delta, plus: a read on a manual anchor's token that agrees counts towards the two; of two manual anchors, only the one that does not fit is set aside; HaYeon 348A keeps #38 with four shifts; reads that would push an objekt below serial 1 are refused with today's reason; 5,000 v1 serials and 5,000 later tokens merge in under 200 ms. Existing tests change only where a requirement did. Verify: `bun test src/lib/cosmo-anchors.test.ts`, then lint, typecheck and build for `worker`.

- [x] 1.2 In `serial-math.ts`, place a drop between two fitting anchors on the unminted tokens nearest halfway, per design ("A drop falls on unminted tokens"). Tests in `serial-math.test.ts`: the 1010 and 1100 example; a tie takes the lower token; two v1 serials whose count rises keep the nearest-anchor rule; on random batches no two objekts between fitting anchors share a serial and every anchor keeps its own; 12,000 mints with 3,000 anchors number in under 100 ms. Verify: `bun test src/lib/serial-math.test.ts`; lint, typecheck and build for `worker`.

## 2. The report (apps/worker/src)

- [x] 2.1 Carry `setAside` through `lib/merge-tally.ts` (warning and detail lines) and count it as needing the owner in `reportMerges`. Reword the shift lines so they also fit v1 serials. Let each writer mark the collections it wrote, and list and count shifts for those only, the rest at `debug`. Verify: `bun test src/lib/merge-tally.test.ts` covers a set-aside anchor alone and beside conflicts, and a shift with and without a write; lint, typecheck and build for `worker`.
- [x] 2.2 Print set-aside anchors in `script/cosmo-objekt-plan.ts`, and have `script/serial-anchor.ts` say when the anchor being added would be set aside. Verify: a read-only dry run of `serial-anchor.ts` with a deliberately wrong serial, in a batch with two reads, prints it and writes nothing; lint, typecheck and build for `worker`.
- [x] 2.3 Update `apps/worker/docs/offline-serials.md`: how `mergeAnchors` decides, what set aside means and how to clear it, why `pinnedByConfirmed` still asks for one count, and where a drop falls. Verify: no line there still says a v1 serial keeps every read out or that the owner must resolve every conflict; lint, typecheck and build for `worker`.

## 3. Production

- [x] 3.1 After `cosmo-reads-beside-manual-anchor` is archived, compare old and new code on one read-only production snapshot for every offline collection with ranges, `COSMO_OBJEKT_WRITES` as the worker has it. Verify: the serials that move, the anchors set aside and the change in conflicts and shifts are listed for the owner, with only the moves of design.md ("A drop falls on unminted tokens") expected; explain any other result before the deploy. Lint, typecheck and build for `worker` pass on the branch.
  Early run, 2026-12-23, before the archive, every offline collection with ranges: 8 serials move in 4 collections (`atom02-jiyeon-301a` 3, `atom02-nien-301a` 2, `atom02-lynn-301a` 1, `cream02-hayeon-348a` 2), no conflict, no anchor set aside, 4 shifts before and after. Repeat it after the archive.
  Repeated 2026-12-24 with `cream02-hayeon-348a` applied on production: 3,020 collections, 2,469,391 objekts, the same 8 serials in the same 4 collections, no conflict, no anchor set aside, 4 shifts before and after. HaYeon's two are 29520541 (1228 to 1224) and 29520543 (1230 to 1225); repeated serials go from 14 to 11, none of the 11 new.
- [x] 3.2 After the owner deploys the worker, read its log for the first hour. Verify: no set-aside warning and no "shown serial(s) moved" line that 3.1 did not list.
  Worker `13af304a`, started 2026-12-24 04:26 UTC, read to 05:28 UTC: 0 restarts, no set-aside warning, no "shown serial(s) moved" line and no error. The 8 serials of 3.1 had not moved yet: none of their 4 collections had a mint or a new read in that hour.

## 4. Documentation

- [x] 4.1 Check `apps/worker/AGENTS.md` and `packages/api/AGENTS.md`: the rules live in `docs/offline-serials.md` (2.3), so state that neither changed, or update the line that did. Verify: `bun run check` passes.

## Workflow follow-up

- Archive `cosmo-reads-beside-manual-anchor` before starting 3.1, and `/openspec-archive-change cosmo-reads-fit-any-batch` once 3.2 is done.
