# Proposal

## Why

`cosmo-reads-beside-manual-anchor` lets Cosmo reads correct a batch that holds a manual anchor. Two cases still wait for the owner, although the reads that would settle them are already stored:

1. **Other batches.** In a batch with no manual anchor, reads at two different counts are all left out as conflicts, and in a batch with a v1 serial no read ever counts. Yet a count (serial minus token id) can drop inside any batch, wherever a token takes no serial.
2. **A wrong manual anchor.** When a manual anchor and the reads cannot both be right, the anchor wins however many reads say otherwise. A mistyped report, or an inferred one like `cream02-nien-322a`'s, stays wrong until someone removes it.

A review of the first change also found two smaller faults. Where the count drops between two anchors, the switch falls exactly halfway even when the minted tokens show it cannot be there, which can give two objekts one serial (3 pairs once the first change is live). And a shift that was already applied is logged again by runs that write nothing.

Neither of the two cases is live. On production on 2026-12-23, of the batches of block-season A drops that hold reads, 622 hold reads only, 516 also hold v1 serials and 1 also holds a manual anchor. No reads-only batch has reads at different counts. Two v1 batches do, and theirs fit. Letting reads join the v1 batches would move 0 serials.

## What Changes

- The rule that decides whether anchors fit together applies to every batch: reads only, reads beside v1 serials, and reads beside manual anchors.
- V1 serials always keep their own numbers. Reads that do not fit with them are left out and reported, as today.
- When a manual anchor and the reads of its batch do not fit together, and at least two reads fit with each other and with the batch's v1 serials, the batch follows the reads. Each manual anchor that does not fit with them is **set aside**: not used, not deleted, and named in a warning.
- With a single read against a manual anchor, the anchor still wins until a second read agrees.
- Where the count drops between two anchors, the tokens without a serial are unminted ones, nearest halfway first. No two objekts share a serial there.
- A shift is logged only by a run that writes serials to its collection.
- The anchor script says when the anchor being added would be set aside.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `worker-offline-serials`: the fit rule covers every batch, and reads can outvote a manual anchor, and a drop falls on unminted tokens.

## Impact

- Routes: none. The change is in `apps/worker` only.
- Code: `lib/cosmo-anchors.ts` (the rule), `lib/serial-math.ts` (where a drop falls), `lib/merge-tally.ts` and `job/confirmed-serials.ts` (the report), `script/serial-anchor.ts`, `script/cosmo-objekt-plan.ts`, and `docs/offline-serials.md`.
- Data: 8 serials in 4 collections are expected to move, by 5 at most, all from where a drop falls. A comparison over every offline collection confirms it first.
- Needs `cosmo-reads-beside-manual-anchor` archived first, since this delta changes requirements that change adds.
- No migration and no new dependency.

## Non-goals

- The "~" mark on trade surfaces. A range whose reads show different counts keeps "~", since a serial between two of them is still a guess (see design.md).
- Deleting or editing a stored manual anchor. Only the operator script does that.
- Online collections, whose reads and anchors follow `worker-online-serials`.
- Changing the limit of 15 for one drop.
