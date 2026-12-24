# worker-offline-serials Delta

## ADDED Requirements

### Requirement: Confirmed serials join the v1 serials of their batch
When anchors are enabled, the confirmed serials in a batch that holds a v1 serial SHALL anchor that batch beside its v1 serials and manual anchors, provided they all fit together. An objekt minted before the v1 cutoff SHALL keep its v1 serial.

#### Scenario: A count that drops after the last v1 serial
- **WHEN** a batch's last v1 serial is 100 on token 1100, a read confirms token 1150 as 149, and token 1120 is not minted by the collection
- **THEN** token 1150 gets 149, token 1149 gets 148, token 1100 keeps 100, and the run reports one shift naming token 1150

#### Scenario: A read above the v1 count
- **WHEN** a batch's v1 serial is 100 on token 1100 and a read confirms token 1150 as 151
- **THEN** the batch follows its v1 serials, and the run reports one conflict naming token 1150

### Requirement: Two confirmed serials outvote a manual anchor
When a batch's anchors do not all fit together, and at least two of its confirmed serials, on different tokens, fit with each other and with its v1 serials, the batch SHALL follow its v1 serials and confirmed serials. Each manual anchor, newest first, SHALL still count where it fits with them and with those already counted, and SHALL otherwise be set aside. A confirmed serial that agrees with a manual anchor on the same token counts as one of the two.

#### Scenario: A mistyped anchor and two reads
- **WHEN** a batch holds a manual anchor of 380 on token 29519351, mistyped for 38, and reads confirm 29521735 as 2416 and 29522536 as 3217
- **THEN** the batch is numbered from the two reads, and the anchor is set aside

#### Scenario: One read is not enough
- **WHEN** a batch holds a manual anchor of 30 on token 1010 and its only read confirms token 1050 as 71
- **THEN** the batch follows the manual anchor, and the run reports one conflict naming token 1050

#### Scenario: The second read arrives
- **WHEN** a later read confirms token 1060 of that batch as 81
- **THEN** the run that applies it numbers the batch from the two reads, and the anchor on token 1010 is set aside

#### Scenario: Two reads that do not fit each other
- **WHEN** a manual anchor puts token 1010 at 30, and reads confirm token 1050 as 71 and token 1060 as 85
- **THEN** the batch follows the manual anchor, and the run reports two conflicts

### Requirement: A manual anchor set aside is kept and reported
Setting a manual anchor aside SHALL NOT delete or change it. Each run that sets one aside SHALL warn the operator with its token id, its stored serial and the serial its token gets instead, naming at most 20 and counting the rest. The operator script SHALL say so when the anchor being added would be set aside.

#### Scenario: The warning
- **WHEN** a run sets aside the anchor of 380 on token 29519351
- **THEN** its warning names token 29519351, 380 and the serial the reads give, and the anchor is still in the collection's list

#### Scenario: A read is excluded later
- **WHEN** the operator excludes one of the only two reads that outvoted an anchor, and the collection is rewritten
- **THEN** the batch follows the manual anchor again

#### Scenario: Adding an anchor the reads contradict
- **WHEN** the operator dry-runs an anchor that would be set aside
- **THEN** the script says the batch's confirmed serials outvote it, and writes nothing

### Requirement: A drop falls on the unminted tokens nearest halfway
Where the count drops between two neighbouring anchors that fit together, the tokens that take no serial SHALL be as many as the drop, chosen among the tokens between them that the collection has not minted, nearest to halfway first and the lower one on a tie. An objekt's serial SHALL be the lower anchor's serial plus its token distance, less the chosen tokens below it. No two objekts between the anchors SHALL share a serial.

#### Scenario: Only one place is possible
- **WHEN** a batch holds #11 on token 1010 and #95 on token 1100, and the collection has minted every token between them except 1061 to 1066
- **THEN** token 1060 gets 61 and token 1067 gets 62, although halfway is 1055

#### Scenario: The anchors do not fit
- **WHEN** the count rises between two neighbouring v1 serials
- **THEN** an objekt between them takes the nearer one's serial plus the token distance to it, as before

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
- **WHEN** a collection has three batches and a manual anchor sits in the second
- **THEN** serials in the first batch are computed as they were before the anchor existed

### Requirement: Anchors of one batch fit together only when the count drops plausibly
An anchor's count is its serial minus its token id. Anchors of one batch fit together when, between every two neighbours in token order that are not both v1 serials, the count does not rise, drops by at most 15, and drops by no more than the number of tokens between them that the collection has not minted. They SHALL also leave no objekt without a serial that the batch would have without the confirmed serials.

#### Scenario: A drop larger than any seen
- **WHEN** a batch holds a manual anchor of 380 on token 29519351, mistyped for 38, and one read confirms a later token at a count 348 lower
- **THEN** the batch follows the manual anchor alone, and the read is reported as a conflict

#### Scenario: No room for the drop
- **WHEN** the collection has minted every token between a manual anchor and a read whose count is 1 lower
- **THEN** the batch follows the manual anchor alone, and the read is reported as a conflict

### Requirement: A batch that does not fit follows its manual anchors
When the anchors of a batch with a v1 serial or manual anchor do not fit together, and its confirmed serials do not outvote a manual anchor, no confirmed serial SHALL anchor the batch. Each one that disagrees with the numbering of the v1 serials and manual anchors SHALL be reported as a conflict, or as refused where they give its token no serial.

#### Scenario: A read above the manual count
- **WHEN** a batch holds a manual anchor of 30 on token 1010 and a read confirms token 1050 as 71, where the manual anchor gives 70
- **THEN** the batch follows the manual anchor alone, and the run reports one conflict naming token 1050

#### Scenario: A read that would push an objekt below serial 1
- **WHEN** a manual anchor puts token 1010 at 30, and reads confirm token 1050 as 20 and token 1060 as 30, which would leave the minted token 1000 below serial 1
- **THEN** the batch follows the manual anchor alone, and both reads are reported as conflicts

#### Scenario: A v1 serial in the batch
- **WHEN** a batch holds a v1 serial and a manual anchor, and its only read is 1 above their numbering
- **THEN** the read does not anchor the batch, and it is reported as a conflict

### Requirement: Shifts are reported apart from conflicts
A confirmed serial that anchors a batch at another serial than the batch's v1 serials and manual anchors alone give its token SHALL be reported to the operator as a shift, by count and token id, in each run that writes serials to its collection. It SHALL NOT be reported as a conflict. A run that writes nothing to the collection SHALL NOT report its shifts, except in debug output.

#### Scenario: A mistyped anchor that still fits
- **WHEN** a manual anchor is 4 too high, and a later read of its batch anchors the batch at a count 4 lower
- **THEN** the run reports one shift naming the read's token, so the operator can check the manual anchor

#### Scenario: A known shift with nothing to write
- **WHEN** a run checks `cream02-hayeon-348a`, whose reads are already applied, and writes no serial
- **THEN** its log shows no shift line above debug

### Requirement: Manual anchors and v1 serials win over confirmed serials
A confirmed serial SHALL NOT override a v1 serial. It SHALL count in a batch with a v1 serial or manual anchor only when it fits together with them, or when the batch's confirmed serials outvote the manual anchor. A confirmed serial left out because it disagrees SHALL be reported to the operator by count and token id, and the code SHALL NOT resolve it.

#### Scenario: Disagreeing with a manual anchor
- **WHEN** token 51000250 holds a manual anchor of 249 and its batch's only read shows it as 251
- **THEN** the serials follow the manual anchor, and the run reports one conflict naming token 51000250

#### Scenario: Agreeing with a pinned batch
- **WHEN** a read shows token 51000250 as serial 250, its batch is pinned by a manual anchor, and that anchor gives 51000250 the serial 250
- **THEN** nothing changes and nothing is reported

### Requirement: Confirmed serials that disagree with each other are left out
Within one batch that no manual anchor or v1 serial pins, confirmed serials SHALL anchor it only while they fit together. Two agree when their serials differ by exactly as much as their token ids; two that disagree can still fit together. When they do not all fit, none of that batch's confirmed serials SHALL anchor it, and each SHALL be reported to the operator as a conflict, or as refused when only an objekt left below serial 1 stops them.

#### Scenario: Two reads of one batch disagree
- **WHEN** anchors are enabled, a batch has no manual anchor or v1 serial, and reads confirm token 51000250 as serial 251 and token 51000260 as serial 262
- **THEN** no serial in that batch moves for them, and the run reports two conflicts naming 51000250 and 51000260

#### Scenario: Two reads of one batch agree
- **WHEN** reads confirm token 51000250 as serial 251 and token 51000260 as serial 261 in a batch nothing else pins
- **THEN** both anchor the batch

#### Scenario: Two reads at different counts that fit
- **WHEN** reads confirm token 51000250 as serial 251 and token 51000350 as serial 349 in a batch nothing else pins, and the collection has not minted 2 of the tokens between them
- **THEN** both anchor the batch, and the 2 tokens without a serial are the unminted ones nearest halfway between them

### Requirement: Confirmed serials join the manual anchors of their batch
When anchors are enabled, the confirmed serials in a batch that holds a manual anchor and no v1 serial SHALL anchor that batch beside its manual anchors, provided they all fit together. Each objekt in the batch SHALL be numbered from its neighbouring anchors, and a token with a manual anchor that is not set aside SHALL keep that anchor's serial.

#### Scenario: Both the manual anchor and the reads are right
- **WHEN** `cream02-hayeon-348a` holds a manual anchor of 38 on token 29519351, and reads confirm 29521735 as 2416, 29521914 as 2595, 29522274 as 2955 and 29522536 as 3217
- **THEN** 29519351 keeps serial 38, 29521735 gets 2416, 29522536 gets 3217, and the run reports four shifts and no conflict

#### Scenario: The switch falls halfway between two anchors
- **WHEN** the nearest anchors around a token are 29519351 at 38 and 29521735 at 2416
- **THEN** the 6 tokens nearest 29520543 that the collection has not minted take no serial, the objekts below them count from 29519351, and the objekts above them count from 29521735

#### Scenario: A closer read narrows the switch
- **WHEN** a later read confirms token 29520600 of the same batch as serial 1287, which is the count of the manual anchor
- **THEN** the objekts around 29520600 count from it, and the 6 tokens without a serial are now the ones nearest halfway between 29520600 and 29521735

### Requirement: V1 serials stay authoritative
A pre-cutoff objekt's v1 serial SHALL never be overwritten by a computation that includes manual anchors, and a manual anchor SHALL NOT be accepted for a pre-cutoff objekt.

#### Scenario: Anchor and v1 serial in the same batch
- **WHEN** a batch holds a v1-serialed objekt and a manual anchor
- **THEN** the v1 objekt keeps its serial, and each post-cutoff objekt is numbered from its neighbouring anchors, which is the nearer one's count unless the count drops between them

#### Scenario: Anchoring a pre-cutoff objekt is refused
- **WHEN** an operator tries to anchor a token minted before the v1 cutoff
- **THEN** no anchor is stored, and the operator is told the objekt's v1 serial is already authoritative
