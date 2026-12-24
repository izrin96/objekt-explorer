# worker-online-serials Specification

## Purpose
How the worker numbers online objekts minted after Cosmo's v1 metadata cutoff, from mint order, from the serials connected accounts' Cosmo reads confirm, and from serials an operator records from a report.

## Requirements

### Requirement: Online serials follow mint order where nothing anchors them
An online objekt minted after the v1 cutoff, in a collection that is not pre-assigned, SHALL take the serial after the collection's highest pre-cutoff serial, counting its post-cutoff tokens in token id order, wherever no confirmed serial or manual anchor anchors it. Serials of objekts minted before the cutoff SHALL NOT change.

#### Scenario: A collection with no reads
- **WHEN** an online collection's highest pre-cutoff serial is 400 and its post-cutoff tokens are 61000010, 61000025 and 61000031, and no confirmed serial names the collection
- **THEN** they hold serials 401, 402 and 403

#### Scenario: Online anchors not enabled
- **WHEN** online anchors are not enabled and reads confirm serials in the collection
- **THEN** its serials follow mint order and its manual anchors alone, and the reads are kept for when anchors are enabled

### Requirement: Confirmed serials anchor online collections
With online anchors enabled, an online token with a confirmed serial SHALL hold that serial. A later token SHALL hold the serial of the nearest anchored token before it plus the number of post-cutoff tokens between them in token id order. Tokens before the first anchored token SHALL keep mint order. An anchored token whose serial a swap explains SHALL hold it without moving the count.

#### Scenario: Cosmo is ahead of mint order
- **WHEN** Atom02 HeeJin 101Z numbers token 27735402 as 1663 from mint order and rin.t's read shows it as 1990
- **THEN** 27735402 holds 1990, the next post-cutoff token of the collection holds 1991, and tokens before 27735402 keep their serials

#### Scenario: Two anchors with different shifts
- **WHEN** reads confirm token 61000100 as 120 and token 61000200 as 230, and 61000150 is the 20th post-cutoff token after 61000100
- **THEN** 61000150 holds 140 and 61000200 holds 230

#### Scenario: A read that matches mint order
- **WHEN** a read shows the serial mint order already gives
- **THEN** no serial moves

### Requirement: Manual anchors anchor online collections
An operator SHALL be able to record a reported `(tokenId, serial)` pair as a manual anchor on an online collection, with a note on its source. It SHALL number the collection as a confirmed serial does, whether or not online anchors are enabled, SHALL outrank a confirmed serial on its token, and adding one SHALL rewrite the collection at once. When confirmed serials run backwards against a manual anchor and a swap does not explain it, they SHALL be left out and reported as conflicts, and the manual anchor SHALL still anchor.

#### Scenario: A collector reports their serial
- **WHEN** a collector reports that Cosmo shows token 31268371 of Cream02 YuBin 354Z as 37, the site shows 40, and the operator adds a manual anchor of 37 with the note "reported by yooys on Discord", and no later serial of the collection is known
- **THEN** 31268371 holds 37, the next post-cutoff token holds 38, and tokens before 31268371 keep their serials

#### Scenario: A read disagrees with a manual anchor
- **WHEN** token 61000100 holds a manual anchor of 120 and a read confirms token 61000200 as 110
- **THEN** 61000100 holds 120, the read anchors nothing, and the run reports one conflict naming 61000200

### Requirement: Online serials may repeat
Counting on from an anchor SHALL NOT be shortened or shifted to avoid a serial another token of the collection already holds. Two tokens of one collection MAY hold the same serial.

#### Scenario: Cosmo minted one serial twice
- **WHEN** reads confirm token 61000100 as 120 and token 61000105 as 124, and four post-cutoff tokens lie from 61000101 to 61000104, and no later serial of the collection is known
- **THEN** 61000101 to 61000104 hold 121 to 124, and 61000104 and 61000105 both hold 124

### Requirement: Online confirmed serials that run backwards are left out
When a collection holds two confirmed serials where the higher token id has the lower serial, and a swap does not explain them, none of that collection's confirmed serials SHALL anchor it, and each SHALL be reported to the operator as a conflict by count and token id.

#### Scenario: A read lower than an earlier one
- **WHEN** reads confirm token 61000100 as 120 and token 61000200, minted an hour later, as 110 in one online collection
- **THEN** the collection's serials follow mint order, and the run reports two conflicts naming 61000100 and 61000200

### Requirement: A new online confirmed serial rewrites its collection
With online anchors enabled, a new or changed confirmed serial of an online collection SHALL rewrite that collection's post-cutoff serials within 10 minutes of being recorded, whether or not the collection holds an unnumbered objekt. When one sync brings more than 100 such collections, each further 100 MAY take 5 more minutes. Online reads SHALL NOT delay offline confirmed serials.

#### Scenario: An old collection gets its first read
- **WHEN** rin.t connects and its read confirms a serial in Atom02 HeeJin 101Z, which minted nothing in the last week
- **THEN** within 10 minutes the collection's serials follow the read

### Requirement: Only trusted reads become online confirmed serials
A read of an online objekt SHALL count as a confirmed serial only when the chain confirmed its holder when it was recorded and the objekt has not been received since, the token sits in the collection the read names, and the token was minted after the v1 cutoff. A read whose token was not yet indexed SHALL NOT count on Cosmo's word alone.

#### Scenario: A pre-cutoff online objekt
- **WHEN** a read shows a different serial for an online objekt minted before the v1 cutoff
- **THEN** its serial is unchanged and the difference is counted for the operator

#### Scenario: A token in another collection
- **WHEN** a read names token 61000100 for a collection the site files it under another one
- **THEN** the read anchors nothing

### Requirement: Reads recorded before this change count
Reads of post-cutoff online objekts recorded before this change SHALL be judged under these rules once, without waiting for the account's next sync.

#### Scenario: A read from yesterday
- **WHEN** rin.t's read of token 27735402 was recorded the day before deploy and judged not eligible as online
- **THEN** after the one-off judgement it is a confirmed serial and anchors Atom02 HeeJin 101Z

### Requirement: Online confirmed serials outlive accounts and indexer rebuilds
Online confirmed serials and the serials computed from them SHALL stay when the account that supplied them disconnects, its session ends, or its user is banned, anonymized or deleted. After an indexer rebuild the online serial job SHALL anchor on them again with no step of its own.

#### Scenario: The account disconnects
- **WHEN** token 27735402's confirmed serial of 1990 came from rin.t and rin.trades disconnects rin.t
- **THEN** 27735402 keeps 1990

### Requirement: Operator previews online moves
The read-only plan report SHALL show, per online collection, the serials its confirmed serials would move and by how much, and its conflicts.

#### Scenario: Preview before enabling
- **WHEN** the operator runs the report on a read-only connection
- **THEN** it lists Atom02 HeeJin 101Z with the serials that would move up by 327, and writes nothing

### Requirement: Online anchors have their own switch
The operator SHALL enable online anchors separately from offline anchors, and they SHALL ship off. Turning offline anchors on or off SHALL NOT change any online serial.

#### Scenario: Offline anchors on, online anchors off
- **WHEN** offline anchors are enabled, online anchors are not, and a read confirms token 27735402 as 1990
- **THEN** 27735402 keeps its mint-order serial, and offline batches are anchored as before

### Requirement: A swap inside one second does not move the count
Known serials of one second that are off the count SHALL count as a swap when they differ, all lie among the serials the count gives that second's post-cutoff tokens, and either they run backwards in token id order, among themselves or against a known serial on the count that lies between them, or a later known serial shows that the count returned. A swap SHALL NOT move the serials of tokens minted in other seconds.

#### Scenario: Two objekts exchanged
- **WHEN** the count gives `cream02-yubin-375z` tokens 31268051 and 31268052, minted in one second, 67 and 68, and reads confirm them as 68 and 67
- **THEN** they hold 68 and 67, the next token holds 69, and the run reports no conflict

#### Scenario: One read in the second, and a later read on the count
- **WHEN** the count gives `cream02-jiwoo-332z` tokens 28599834 and 28599835, minted in one second, 3 and 4, a read confirms 28599835 as 3, and a read of a later second is on the count
- **THEN** 28599835 holds 3, 28599834 holds 4, and the tokens after them keep the count

#### Scenario: Another second's token between the two
- **WHEN** the count gives three tokens 1, 2 and 3, the first and third minted in one second and the second in another, and reads confirm the second as 2 and the third as 1
- **THEN** they hold 3, 2 and 1, and the run reports no conflict

#### Scenario: No later serial is known
- **WHEN** the count gives the last known token of a collection 190, a read confirms it as 191, and no other serial of its second or a later one is known
- **THEN** it holds 191 and later tokens count on from 191, as before

#### Scenario: A later read confirms the step
- **WHEN** a read is 1 above the count inside its second, and the next read, of a later second, is also 1 above the count
- **THEN** both hold their serials and the tokens after the first count on from it

### Requirement: A step can come right before a swap
When a second's known serials run backwards and do not lie among the serials the count gives it, the count SHALL first move by a step at which they do, the one a later known serial confirms or else the smallest, if one leaves the second above the collection's highest pre-cutoff serial. The step SHALL move only tokens of that second that no known token of another second comes after, and the tokens after the second's first known one.

#### Scenario: A step before a second out of order
- **WHEN** a token has serial 1, four later tokens of one second would hold 2 to 5, reads confirm the first two of them as 14 and 13, and a read of a later second confirms the seventh token as 17
- **THEN** the four hold 14, 13, 12 and 15, the sixth token holds 16, and the first keeps 1

### Requirement: A swap stays on one count
When the count moves between two tokens of one second, a swap in that second SHALL cover only its tokens on the swap's own count, and the others SHALL keep the serials the count gives them.

#### Scenario: A step inside a second
- **WHEN** the first and third of four tokens were minted in one second, and reads confirm the second, third and fourth as 13, 14 and 15
- **THEN** the first token keeps 1

### Requirement: The count returns at a later known serial
Among the known tokens of other seconds that come after a second's last known token in token id order, one on the count SHALL show that the count returned. A later second whose known serials are off the count and lie among the serials the count gives it SHALL be passed over, and one whose known serials do not SHALL show that the count moved.

#### Scenario: Two swaps in a row
- **WHEN** a read in one second is 1 below the count, a read in the next second with a read is also 1 below it, both lie among their second's serials, and the read after them is on the count
- **THEN** neither moves the count

### Requirement: The rest of a swapped second takes the serials left over
The tokens of a swapped second with no known serial SHALL take the serials the count gives that second, less its known ones, in token id order.

#### Scenario: Four objekts in one second
- **WHEN** the count gives four tokens of one second 37, 38, 39 and 40, a manual anchor holds the last one at 37, and a later read is on the count
- **THEN** the first three hold 38, 39 and 40, and no serial repeats

### Requirement: Manual anchors that cannot hold are not accepted
A manual anchor on an online collection SHALL NOT be accepted for a pre-cutoff token, a serial below 1, or a serial that runs backwards against the collection's other manual anchors.

#### Scenario: A pre-cutoff token
- **WHEN** an operator adds a manual anchor on a token minted before the v1 cutoff
- **THEN** the script refuses it and writes nothing
