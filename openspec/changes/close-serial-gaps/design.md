# Design

## Context

Three writers renumber an offline collection from its stored ranges: `processCollectionOffline` when no token lies outside them, `confirmSlug` for a due Cosmo read, and `script/serial-anchor.ts`. None of them corrects the ranges. `closeAnchorGaps` runs inside `fitRanges`, which only a rediscovery and `script/refine-serial-batches.ts` reach.

The verifier does not help either. It looks for foreign tokens inside a range and at its edges, and a range that starts too early in tokens nobody has minted shows neither.

## Goals / Non-Goals

**Goals:**

- A known serial corrects the ranges before it in the run that first uses it.
- No serial moves on a guess, and no Cosmo call is added.

**Non-Goals:**

- New rules for which gaps can be closed.
- Finding gaps on a schedule. A collection is checked when it is renumbered.

## Decisions

### One shared step that only closes gaps

`job/serial-batches.ts` gets `closeStoredGaps(collection, stored, rows, anchors)`. It returns null when nothing changes, else the new ranges and whether a grid fits:

1. Return null for a season in `preBlockSeasons`.
2. Run the existing `closeGaps`. It returns the array it was given when no gap closes, so return null then.
3. Run `applyGrids` on the result, since a fitted grid outranks the ranges under it.
4. Return null when that gives back the stored ranges.

Calling `fitRanges` every time was the alternative. It also claims reserved gaps, snaps lengths and refits grids, so a new mint could move ranges for reasons that have nothing to do with a known serial. It is also slow: the grid step took 10 to 30 seconds for one collection over a remote connection on 2026-12-24. In the new step it runs only after a gap closes. In that day's check of 1,573 collections, both ways gave the same ranges for the two that close.

Most collections cost nothing extra: `anchorGaps` works on rows already loaded. A query runs only for a whole-block gap with ranges that add up to too little, one per stretch between them.

### Ranges and serials in one transaction

`confirmSlug` marks its read as settled after the write, so a range stored without its serials would not be looked at again until the next mint. `storeRanges` therefore takes an optional transaction, as `rewriteSerials` does, and each writer passes the same one to both. In `confirmSlug` that is the transaction with the 5-second lock timeout. The gap is worked out before it opens, so no lock is held during the grid step.

`processCollectionOffline` keeps its two separate writes after a rediscovery. Only the new path is written together.

### Anchors are merged again after the ranges change

`withConfirmed` decides per range, so the merge is repeated on the corrected ranges, as `processCollectionOffline` already does after a rediscovery. The tally records the second merge only.

### One known serial is enough

A single read can correct ranges that hold hundreds of objekts. That is the existing rule, and a wrong read is unlikely to pass it: its error would have to be a whole number of blocks with exactly one place to put it, and a read counts only when the chain confirms the holder.

### The report

`offlineLog.info` prints the collection, the gap and each range that changed, before and after. `offlineBeat` counts "gaps closed". The existing "shown serial(s) moved" warning still follows when serials move. `SerialPlan` gets the changed ranges, so `renumber-serials.ts` prints them in a dry run.

## Risks / Trade-offs

- **An anchor that is later removed or excluded leaves the corrected range behind.** Nothing puts it back, since the ranges no longer record what they were. The log line holds the old range, and a mint in the removed tokens causes a rediscovery.
- **Shown serials move without an operator's approval**, by up to thousands in one run. The worker already does this after a rediscovery. The rules allow only a move that a known serial proves, and the warning names the collection.
- **A collection with no new mint and no new read is not checked.** Its gap stays until one arrives. `refine-serial-batches.ts` with its slug applies it by hand.
- **A gap can close later than the read that proves it**, when a mint removes the second possible place. The populate job then closes it in the run that numbers that mint.

## Migration Plan

Deploy the worker; no migration. To undo it, deploy the previous version. Ranges already corrected stay corrected.
