# Design

## Context

`mergeAnchors` (`lib/cosmo-anchors.ts`) is the one place where Cosmo reads become anchors; every offline path reaches it through `withConfirmed`. For a batch that holds a manual anchor or a v1 serial it computes the pinned numbering, drops the reads that agree and reports the rest as conflicts. `computeOfflineSerials` (`lib/serial-math.ts`) already numbers each objekt from its nearest anchor, so it can carry two counts in one batch once the merge hands it both anchors.

See proposal.md (Why) for the case and the measurements.

## Goals / Non-Goals

**Goals:**

- Decide in `mergeAnchors` alone, so the populate job, the verifier, the grid writes and the scripts cannot differ.
- Leave the result identical for a batch with no manual anchor, and for one with a v1 serial.

**Non-Goals:**

- No new stored state: reads stay in `cosmo_objekt`, and nothing is copied into `serial_anchors`.

## Decisions

### A batch is accepted or refused as a whole

For a batch with a manual anchor and no v1 serial, sort its manual anchors and the reads whose objekt is in the rows by token, and walk the neighbours once. Any rise, a drop over the limit, a drop with no room, or an objekt left without the serial the manual anchors give it refuses every read of that batch. Reads on a token that already has a manual anchor are handled before this, as today.

Alternative: accept the reads that fit and refuse the rest. Rejected: when one of them breaks the order, nothing says which one is wrong.

All reads of an accepted batch become anchors, including those that agree with the manual count, since an agreeing read moves the switch closer to where the drop is.

### The limit is `MAX_UNMINTED_SEPARATORS`

`serial-math.ts` already allows up to 15 unminted foreign tokens when it claims blocks. The drop here is the same thing, counted from the other side, so the merge exports and reuses that constant. It applies to each drop between neighbours, where the largest seen is 9. A limit on the block's total would refuse real blocks: the largest total is 18. A mistyped anchor that is too high by more than 15 is refused by the limit; one that is too low makes the count rise and is refused by the order.

Alternative: only the order rule. Rejected: a manual 380 typed for 38 would pass it.

### Shifts are a third list beside conflicts and refusals

`mergeAnchors` returns `shifts` (`tokenId`, `objektNo`, `pinnedSerial`). `mergeTally` records them, and `tallyWarning` and `tallyDetails` print them in their own part. The populate job reports on every run in which the collection is rewritten, as it does for conflicts today, but a run with shifts alone logs at `info`, since a correct shift is permanent.

### Chaining from the last anchor

`computeOfflineSerials` and `anchorGaps` both take a batch's end from its first anchor. Both change to the last one. They must change together, since `closeAnchorGaps` compares the two. With one count in the batch, the first and last anchor give the same end, so nothing else moves. Measured gaps also get truer: Atom02 Lynn 301A's gap of 199 reads as a whole 200, so its next rediscovery may claim the two missing blocks. The eight anchorless ranges before it hold no objekt.

### The API's exact-serial query stays as it is

`anchoredSerialIds` asks whether a range is pinned. A range with a manual anchor already is, so what counts as pinned does not change.

## Risks / Trade-offs

- [Serials between two anchors of different counts are a guess: for HaYeon, 837 mints, of which 399 move by -6] → They are a guess today as well, and each read in between narrows it. The proposal lists this as a non-goal.
- [Two objekts can show the same serial near the switch: 2 serials for HaYeon] → Accepted. It goes away when a read places the switch.
- [A manual anchor too high by 15 or less passes as a real drop] → Only the tokens nearest to it stay wrong, where today the whole batch does, and the shift is reported.
- [A read that is wrong could move part of a manually anchored batch] → Only eligible reads count, where the chain confirmed the holder, and `serial_eligible = false` still excludes one.

## Migration Plan

1. Run `renumber-serials.ts --all-offline --stored-ranges` dry from `main` and from the branch, read-only on production with the worker's `COSMO_OBJEKT_WRITES`, and compare. Only collections with a manual anchor and a disagreeing read may differ.
2. Deploy the worker. The reads are already marked as checked, so a collection changes at its next rewrite, which for HaYeon 348A is its next mint.
3. With the owner's approval, apply `cream02-hayeon-348a` with `renumber-serials.ts --apply` rather than wait for that mint.

Rollback: revert the worker and rerun `renumber-serials.ts --apply` for the collection. Manual anchors are never changed, so the old numbering comes back exactly.
