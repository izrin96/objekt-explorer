# Proposal

## Why

Where the count drops between two known serials, the worker skips as many tokens as the drop, choosing the ones its collection has not minted, nearest halfway first. It does not look at who minted the others. A token another collection minted takes no serial for certain; one nobody has minted may still take one.

On 2026-12-24 this put two right serials one too low on production and kept a third wrong: `atom02-nien-301a` token 8528392 shows 21399 and is 21400 (8528393 belongs to another collection), and `atom02-lynn-301a` tokens 8858275 and 8858276 show 498 and 499 and are 499 and 500 (8858277 belongs to another collection).

A read-only check of 1,981 drops across every offline collection the same day found that other collections' tokens explain 1,960 of them exactly. They hold 296,696 calculated serials, and only those three are wrong.

## What Changes

- A drop falls first on the tokens another collection minted, then on tokens nobody minted, nearest halfway first in each group.
- The worker reads those tokens from the indexer before it numbers a collection, only for ranges whose known serials disagree on the count and that hold a calculated serial between them.
- Every write of offline serials takes those tokens with the anchors, so no path can number without them.
- No Cosmo call is added.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worker-offline-serials`: which tokens take no serial where the count drops.

## Impact

- Routes: none. The change is in `apps/worker` only.
- Code: `lib/serial-math.ts`, `lib/cosmo-anchors.ts`, `lib/merge-tally.ts`, `job/serial-batches.ts` and its callers, three scripts, and `docs/offline-serials.md`.
- Data: with today's rows, 3 serials of 2 collections move by +1, each at its collection's next mint or read, or when a script is run.
- No migration and no new dependency.

## Non-goals

- Drops that other collections' tokens do not explain. 21 have some left (908 calculated serials, 837 of them in `cream02-hayeon-348a`); those stay a guess until a closer read.
- Renumbering a collection when another one mints a token inside its range. It counts at the next mint or read.
