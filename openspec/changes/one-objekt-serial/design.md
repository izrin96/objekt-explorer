# Design

## Context

`collection.serial_anchors` holds `{ tokenId, serial, note, addedAt }` entries. Every offline path hands them to `withConfirmed` (`lib/merge-tally.ts`), which merges them with the Cosmo reads (`mergeAnchors`) and returns the anchors to number from. `mergeConfirmed` adds other collections' tokens, and every write goes through `computeOfflineSerialUpdates`, which takes both as `Numbering`.

`anchoredSerialIds` in `packages/api` reads the same column in SQL to decide which serials lose the "~".

## Goals / Non-Goals

**Goals:**

- Keep 29519351 at #38 while the rest of HaYeon's range counts from the Cosmo reads.
- Make it impossible for one writer to forget the entry, since alternating rewrites would move serials back and forth.

**Non-Goals:**

- A new table or a second column: the existing one already carries the note, the date and the script.

## Decisions

**A flag on the stored entry: `own: true`.** An entry without it behaves as today, so nothing stored changes meaning and no migration is needed. Removing the anchor instead would show 29519351 as #32, against what the owner confirmed.

**Split in `withConfirmed`, before the merge.** It is the one gate every offline path already passes. It takes `own` entries out of the anchors, and the reads of their tokens out of the reads, then returns the entries as `own` beside `anchors`. Gap closing, grids, the verifier's shield and the foreign-token read all use the returned `anchors`, so they need no change of their own.

**`Numbering` requires `own`.** `computeOfflineSerialUpdates` writes the entry's serial for its token and the plain result for the others. As with `foreign`, a caller that leaves it out fails the typecheck. A v1 serial still wins.

**A read of the same token never anchors.** A Cosmo read of 29519351 as 38 would fit beside the other reads with a drop of 6 and bring today's numbering back. If the read differs from the stored serial, the run reports a conflict and keeps the stored one.

**A separate script command, `only <tokenId> <serial> <note…>`.** `add` keeps its meaning. Either command replaces the entry on that token, and the dry run shows what was there. `list` prints each entry with the command that made it.

**"~" in `anchoredSerialIds`.** An `own` entry stops counting as an anchor of its range and makes its own token exact. HaYeon's range stays exact through its 4 reads, which agree on one count.

## Risks / Trade-offs

- **The reading may be wrong.** If the count really drops somewhere between #38 and #2416, up to 451 serials that are right today become 6 too low. → The data step waits for the owner's decision. Waiting for one Cosmo read or one holder's number between the two is the safer choice: on a plain count, 29520541 is #1222. Undo with `add 29519351 38`, which restores today's numbering.
- **An older worker ignores the flag** and numbers from the entry. → Deploy the worker before storing one, and store `add` again before rolling back past this change.
- **A web without the change** treats the entry as pinning its range. For HaYeon the answer is the same, since its reads pin the range.
