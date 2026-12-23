# Proposal

## Why

A manual anchor pins its whole block, so the worker leaves out every Cosmo read there that disagrees with it. That assumes one of the two is wrong. In Cream02 HaYeon 348A both are right: token 29519351 is #38, and four Cosmo reads from token 29521735 up sit 6 below what counting on from #38 gives. Six tokens in between take no HaYeon serial. The site shows at least 433 of the collection's serials 6 too high, and the reads that would correct them are already stored.

Known serials show how a count behaves inside a block. Of 5,102 stored A-drop blocks (Atom02 on) with two or more known serials (v1 or manual, read-only, 2026-12-23), the count drops 290 times between neighbouring known serials and never rises. The largest single drop is 9, and every drop fits in the tokens the collection has not minted between the two.

## What Changes

- Cosmo reads anchor a block beside its manual anchors when all of them fit together in token order: the count never rises, no single drop is over 15, and each drop fits in the unminted tokens between its two anchors.
- Each objekt counts from its nearest anchor, manual or read, as today. A manual anchor always keeps its own token's serial.
- When they do not fit together, the block keeps today's behaviour: the manual anchors alone pin it, and each disagreeing read is reported as a conflict.
- A read used at another count than the manual anchor is reported as a shift, apart from conflicts, so an operator can still spot a mistyped anchor.
- A later block with no anchor continues from the last anchor of the block before it, not the first. The two differ only where the count drops inside a block. No objekt sits in such a later block today.
- V1 serials still win: a block that holds one takes no Cosmo read.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worker-offline-serials`: Cosmo reads can join a manual anchor in its block, shifts are reported, and a later block continues from the last anchor.

## Impact

- Routes: none. The change is in `apps/worker` only; the site reads the rewritten serials as before.
- Code: `lib/cosmo-anchors.ts` (the merge), `lib/serial-math.ts` (chaining), `lib/merge-tally.ts` (reporting), `script/cosmo-objekt-plan.ts` (the report), and `docs/offline-serials.md`.
- Data: on production, 832 serials of `cream02-hayeon-348a` move by -6 as of 2026-12-23. A block with a manual anchor and a disagreeing read is needed for any move, and the four HaYeon reads are the only such conflicts found in Cream02, Summer26 and Atom02. The dry run covers every season before a deploy.
- No migration and no new dependency.

## Non-goals

- Finding the exact token where a count drops. Between two anchors the switch falls halfway, so serials there can be off by the size of the drop until a closer read arrives.
- Marking those in-between serials as estimates. The site treats every objekt in an anchored block as exact today, and still will.
- Blocks with no manual anchor whose reads disagree with each other. None of those reads anchor the block, as today.
- Online collections, which have their own anchor rules.
- Fitting a drop before every member has minted (`partial-drop-grid`).
