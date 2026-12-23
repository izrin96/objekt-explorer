# worker-offline-serials Delta

## ADDED Requirements

### Requirement: Confirmed serials join the manual anchors of their batch
When anchors are enabled, the confirmed serials in a batch that holds a manual anchor and no v1 serial SHALL anchor that batch beside its manual anchors, provided they all fit together. Each objekt in the batch SHALL take the nearest anchor's serial plus the token distance to it, and a token with a manual anchor SHALL keep that anchor's serial.

#### Scenario: Both the manual anchor and the reads are right
- **WHEN** `cream02-hayeon-348a` holds a manual anchor of 38 on token 29519351, and reads confirm 29521735 as 2416, 29521914 as 2595, 29522274 as 2955 and 29522536 as 3217
- **THEN** 29519351 keeps serial 38, 29521735 gets 2416, 29522536 gets 3217, and the run reports four shifts and no conflict

#### Scenario: The switch falls halfway between two anchors
- **WHEN** the nearest anchors around a token are 29519351 at 38 and 29521735 at 2416
- **THEN** token 29520543 and the tokens below it count from 29519351, and the tokens above it count from 29521735

#### Scenario: A closer read narrows the switch
- **WHEN** a later read confirms token 29520600 of the same batch as serial 1287, which is the count of the manual anchor
- **THEN** the tokens around 29520600 count from it, and the switch moves to halfway between 29520600 and 29521735

### Requirement: Anchors of one batch fit together only when the count drops plausibly
An anchor's count is its serial minus its token id. A batch's manual anchors and confirmed serials fit together when, between every two neighbours in token order, the count does not rise, drops by at most 15, and drops by no more than the number of tokens between them that the collection has not minted. They SHALL also leave no objekt without a serial that the manual anchors alone give one.

#### Scenario: A drop larger than any seen
- **WHEN** a batch holds a manual anchor of 380 on token 29519351, mistyped for 38, and reads confirm later tokens at a count 348 lower
- **THEN** the batch follows the manual anchor alone, and each read is reported as a conflict

#### Scenario: No room for the drop
- **WHEN** the collection has minted every token between a manual anchor and a read whose count is 1 lower
- **THEN** the batch follows the manual anchor alone, and the read is reported as a conflict

### Requirement: A batch that does not fit follows its manual anchors
When a batch's manual anchors and confirmed serials do not fit together, no confirmed serial SHALL anchor the batch, and each one that disagrees with the manual anchors' numbering SHALL be reported as a conflict.

#### Scenario: A read above the manual count
- **WHEN** a batch holds a manual anchor of 30 on token 1010 and a read confirms token 1050 as 71, where the manual anchor gives 70
- **THEN** the batch follows the manual anchor alone, and the run reports one conflict naming token 1050

#### Scenario: A read that would push an objekt below serial 1
- **WHEN** a manual anchor puts token 1010 at 1, and a read of token 1027 as serial 3 would leave the minted token 1019 below serial 1
- **THEN** the batch follows the manual anchor alone, and every read of the batch that disagrees with it is reported as a conflict

#### Scenario: A v1 serial in the batch
- **WHEN** a batch holds a v1 serial and a manual anchor, and a read there is 1 below their numbering
- **THEN** the read does not anchor the batch, and it is reported as a conflict

### Requirement: Shifts are reported apart from conflicts
A confirmed serial that anchors a batch at another count than its nearest manual anchor SHALL be reported to the operator as a shift, by count and token id, and SHALL NOT be reported as a conflict.

#### Scenario: A mistyped anchor that still fits
- **WHEN** a manual anchor is 4 too high, and a later read of its batch anchors the batch at a count 4 lower
- **THEN** the run reports one shift naming the read's token, so the operator can check the manual anchor

## MODIFIED Requirements

### Requirement: Manual anchors pin their batch
A manual anchor is a reported `(tokenId, serial)` pair stored on the objekt's collection. When the worker computes offline serials, it SHALL treat a manual anchor exactly as it treats a pre-cutoff v1 serial: inside the reserved batch that holds the anchor's token, an objekt's serial is the nearest anchor's serial plus the tokenId distance to it, and a later batch with no anchor chains its serials from the anchored batch, continuing from that batch's last anchor in token order.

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
- **WHEN** a collection has three batches and a manual anchor sits in the second
- **THEN** serials in the first batch are computed as they were before the anchor existed

### Requirement: Manual anchors and v1 serials win over confirmed serials
A confirmed serial SHALL NOT override a manual anchor or v1 serial on its token, nor a v1 serial in its batch. In a batch with a manual anchor, it SHALL count only when it fits together with that batch's manual anchors. A confirmed serial left out because it disagrees SHALL be reported to the operator by count and token id, and the code SHALL NOT resolve it.

#### Scenario: Disagreeing with a manual anchor
- **WHEN** token 51000250 holds a manual anchor of 249 and a read shows 251
- **THEN** the serials follow the manual anchor, and the run reports one conflict naming token 51000250

#### Scenario: Agreeing with a pinned batch
- **WHEN** a read shows token 51000250 as serial 250, its batch is pinned by a manual anchor, and that anchor gives 51000250 the serial 250
- **THEN** nothing changes and nothing is reported
