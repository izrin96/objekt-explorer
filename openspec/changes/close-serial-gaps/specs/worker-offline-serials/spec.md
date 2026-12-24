# Spec Delta

## ADDED Requirements

### Requirement: An anchor gap with one possible place is closed
An anchor gap is the difference between the serial at which an anchored range starts and the serial that the ranges before it add up to. An anchor here is a v1 serial, a manual anchor or a confirmed serial in use. In a block season, the worker SHALL close a gap by correcting the reserved ranges when a range with no anchor lies directly before the anchored one, the gap is a whole number of 100-token blocks, and exactly one place explains it. Otherwise the ranges SHALL stay as they are.

#### Scenario: Two ranges could each be too long
- **WHEN** the ranges add up to 300 too much, and two of them each have 300 or more unminted tokens before their first minted token
- **THEN** no range changes and no serial before the anchor moves

#### Scenario: A gap that is not whole blocks
- **WHEN** an anchored range starts 5 above what the ranges before it add up to
- **THEN** no range changes

### Requirement: Ranges that add up to too much lose tokens from a start
When the ranges before an anchor add up to too much, a place is a range, from the first of the anchorless ranges to the anchored one, with at least the gap's number of tokens before its first minted token. That range SHALL lose exactly the gap from its start. For a range with no minted token, every token counts, and one that loses them all SHALL be dropped.

#### Scenario: The first range is too long
- **WHEN** `atom02-kimlip-301a` has the ranges 24482806 to 24484205 and five more with no anchor, its first minted token is 24484021, and a confirmed serial puts the seventh range's start 1,200 below what the first six add up to
- **THEN** the first range becomes 24484006 to 24484205, token 24484021 gets serial 16, and the seventh range keeps its serials

#### Scenario: A range where nothing has minted
- **WHEN** the ranges add up to 100 too much, one has room for it before its first minted token, and another 200-token range has no minted token
- **THEN** no range changes

#### Scenario: A cut block is claimed again
- **WHEN** a gap was closed by cutting tokens 1201 to 1300 from the start of a range, and a later rediscovery reserves them again as a block of their own
- **THEN** the same run drops that block, and no serial moves

### Requirement: Ranges that add up to too little claim missing blocks
When the ranges before an anchor add up to too little, a place is a stretch of unreserved tokens between them that whole blocks fill, with at most 15 tokens left over besides those minted in other collections. It SHALL be claimed only when its blocks add up to exactly the gap and none of the collection's own tokens has minted there.

#### Scenario: A block that was never claimed
- **WHEN** the ranges add up to 100 too little and only one stretch between them can hold a block, with room for exactly one
- **THEN** that block joins the collection's ranges, and the serials after it, up to the anchor, rise by 100

### Requirement: Every renumbering from stored ranges closes gaps
The worker SHALL look for a gap to close each time it renumbers an offline collection without rediscovering its ranges: when the populate job numbers a new mint, when it first uses a confirmed serial, and when an operator stores or removes a manual anchor. It SHALL NOT call the Cosmo API for this. It SHALL leave the ranges as they are while a grid sets the collection's ranges, or while one of the collection's tokens lies outside them.

#### Scenario: A read proves an earlier range wrong
- **WHEN** a new confirmed serial shows that an earlier range of a collection is 1,200 tokens too long, and no other place explains it
- **THEN** the populate run that first uses the read corrects the range and the serials of every objekt before it

#### Scenario: Nothing left to close
- **WHEN** the next populate run renumbers the same collection for a new mint
- **THEN** its ranges stay the same and only the new mint gets a serial

#### Scenario: A member of a fitted drop
- **WHEN** a gap could be closed in the ranges of a collection that belongs to a fitted drop or member run
- **THEN** no range changes, and the drop or run still fits

#### Scenario: Stale ranges
- **WHEN** a read shows a gap while a token of the collection still waits for a rediscovery
- **THEN** the read is used on the stored ranges, and the gap waits until every token lies in a range

#### Scenario: The ranges change under the anchor script
- **WHEN** the populate job changes the collection's ranges after the script planned its write
- **THEN** the script writes nothing and asks for a new run

#### Scenario: A mint in the tokens taken away
- **WHEN** a token of the collection later mints among those a closed gap took out of its range
- **THEN** the collection is rediscovered, as for any token outside its ranges

#### Scenario: Dry run of an anchor that closes a gap
- **WHEN** an operator adds an anchor that would close a gap, without `APPLY=1`
- **THEN** the script prints the range before and after, counts the serials that would move because of it, and writes nothing

### Requirement: Corrected ranges and their serials are written together
When a run closes a gap while renumbering from stored ranges, the corrected ranges and the serials that follow from them SHALL be written together, or neither.

#### Scenario: The write fails
- **WHEN** writing the serials fails after the range was corrected in the same run
- **THEN** the stored range is still the old one, and a later run tries again

### Requirement: A closed gap is reported
A run of the offline job that closes a gap while renumbering from stored ranges SHALL log the collection and the ranges before and after, so that an operator can put them back. The job's hourly line SHALL count the collections this happened to. A dry run SHALL NOT count one.

#### Scenario: One gap closed
- **WHEN** a populate run closes the gap of `cream02-s3-x-s23-601a`
- **THEN** the log names the collection and the range 23316108 to 23316307 becoming 23316208 to 23316307

## MODIFIED Requirements

### Requirement: Manual anchors pin their batch
A manual anchor is a reported `(tokenId, serial)` pair stored on the objekt's collection. Unless it is set aside, it SHALL number its reserved batch exactly as a pre-cutoff v1 serial does: an objekt there takes the nearest anchor's serial plus the tokenId distance to it, except where the count drops between two anchors, and a later batch with no anchor chains its serials from the anchored batch, continuing from that batch's last anchor in token order.

#### Scenario: One report corrects the whole batch
- **WHEN** a collection's only batch starts at token 29519229, its objekts were numbered from that start, and an anchor says token 29519351 is serial 38
- **THEN** token 29519351 gets serial 38, token 29519329 gets serial 16, and every other objekt in the batch moves by the same amount

#### Scenario: A later anchorless batch follows the anchored one
- **WHEN** a collection has two batches, only the first holds a manual anchor, and the second has no anchor
- **THEN** the second batch's first serial is one more than the first batch's last serial as pinned by the anchor

#### Scenario: The count drops inside the anchored batch
- **WHEN** a batch of tokens 29519320 to 29522719 is anchored at 38 on token 29519351 and at 2416 on token 29521735, and the next batch has no anchor
- **THEN** the next batch's first serial is 3401

#### Scenario: Anchors in other batches are unaffected
- **WHEN** a collection has three batches, a manual anchor sits in the second, and no gap can be closed before it
- **THEN** serials in the first batch are computed as they were before the anchor existed
