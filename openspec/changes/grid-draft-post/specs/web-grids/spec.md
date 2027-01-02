# web-grids Delta

## ADDED Requirements

### Requirement: Draft a post from a grid
An open grid with at least one spare copy and at least one number to ask for, after what is on the way, SHALL offer Draft a post beside Add missing to want list. Without either, it SHALL not show. Pressing it SHALL make a post not yet posted, from that one grid as it stands, and open the post composer on it (see Post composer in `web-trade-browse`). Nothing SHALL be on Trade before the owner posts it.

#### Scenario: Spares for missing numbers
- **WHEN** one grid is planned, the numbers 101 to 108 count 3, 1, 2, 0, 1, 4, 0 and 1, none locked, and the owner presses Draft a post
- **THEN** the composer opens on Swap with two 101Z, one 103Z and three 106Z on Has and 104Z and 107Z on Wants, and nothing is on Trade

#### Scenario: Only missing numbers
- **WHEN** a grid misses 104 and has no spare
- **THEN** it offers Add missing to want list and no Draft a post

#### Scenario: Nothing missing
- **WHEN** the owner lowers Grids to plan until no number is missing
- **THEN** Draft a post does not show, whatever is spare

#### Scenario: All on the way
- **WHEN** a grid has spares, and everything missing is on the way
- **THEN** Draft a post does not show

### Requirement: The post a grid drafts
The draft SHALL be a Swap post with a Has and a Wants side, its Has bound to the profile the tab is open on. It SHALL have no name, description or ratio. The owner SHALL be able to change anything in the composer first, and posting or Cancel SHALL return to the grid.

#### Scenario: Second linked profile
- **WHEN** rin.trades presses it on the tab of "rin.box"
- **THEN** Has is bound to "rin.box" and holds copies of that profile only

#### Scenario: Back to the grid
- **WHEN** the owner posts, or presses Cancel in the composer
- **THEN** they are back on the Grids tab as they left it, with the same grid open

### Requirement: Which copies a draft offers
For each number, Has SHALL hold exactly as many copies as the grid says are spare, taken from the copies that count for it and never a locked one. Copies marked RS SHALL go first, then known originals, then copies too new to have a mark; within each, the highest serial first. While Leave RS out is on, only known originals SHALL be taken.

#### Scenario: Highest serials
- **WHEN** one grid is planned and the profile holds 101Z #12, #340 and #7, all originals
- **THEN** Has holds #340 and #12

#### Scenario: RS first
- **WHEN** one grid is planned and the profile holds an original 107Z #900 and an RS 107Z #4
- **THEN** Has holds #4

#### Scenario: RS left out
- **WHEN** Leave RS out is on, one grid is planned, and the profile holds original 107Z #900 and #30 and an RS #4
- **THEN** Has holds #900 only

#### Scenario: Too new to have a mark
- **WHEN** one grid is planned, and the profile holds an original Cream01 107Z #30 and a 107Z #2000 minted 5 minutes ago
- **THEN** Has holds #30

#### Scenario: Locked
- **WHEN** one grid is planned and the profile holds 101Z #7, #12 and #340, with #340 locked
- **THEN** Has holds #12 and #7

### Requirement: Any-copy promises stay off a draft
Where a trade in progress promises any copy of an objekt, as many copies of that objekt as it promises SHALL stay off Has.

#### Scenario: Any copy is promised
- **WHEN** one grid is planned, the profile holds 103Z #10, #20 and #30, and a trade in progress promises any copy of 103Z
- **THEN** Has holds #30 only

#### Scenario: Promised online, held as physical too
- **WHEN** one grid is planned, the profile holds 103Z #900 and #800 and 103A #20 and #10, and a trade in progress promises any copy of 103Z
- **THEN** Has holds 103Z #900 and 103A #20, and 103Z #800 stays for that trade

### Requirement: Wants of a draft from a grid
Wants SHALL hold what Add missing to want list would ask for: each missing number as its online objekt, with the count still needed after what is on the way, as Original while Leave RS out is on and the objekt can be a reprint, else as Any.

#### Scenario: One on the way
- **WHEN** two grids are planned, 104 and 107 each need 2, and one 104Z is on the way
- **THEN** Wants asks for 104Z once and 107Z twice

#### Scenario: RS left out
- **WHEN** Leave RS out is on and 107Z of Cream01 is missing
- **THEN** Wants asks for an Original 107Z

### Requirement: Draft a post again
Each press that succeeds SHALL make a new post not yet posted, and SHALL never change an earlier one. One left without posting SHALL wait in Your posts under Not on Trade, with Continue and Delete post, as any other (see Not on Trade in Your posts in `web-trade-browse`). From the press until the composer shows, the button SHALL show it is busy and take no second press.

#### Scenario: Double press
- **WHEN** the owner presses the button twice in quick succession
- **THEN** one draft is made

#### Scenario: Pressed again later
- **WHEN** the owner presses Cancel in the composer, and a day later presses Draft a post on the same grid
- **THEN** the composer opens on a second draft with what the grid counts now, and Your posts lists the first one unchanged

#### Scenario: Left the tab meanwhile
- **WHEN** the owner goes to the Collection tab while the draft is being made
- **THEN** the composer does not open over that tab, and the draft waits in Your posts

### Requirement: A draft that can't be made
When any step of making the draft fails or is refused, the composer SHALL not open, what was made of the draft SHALL be removed, and a message SHALL say that the post couldn't be drafted and, where known, why. Pressing the button again SHALL start afresh. If removing it fails as well, what was made SHALL wait in Your posts, where Delete post removes it.

#### Scenario: Fails halfway
- **WHEN** Has is filled and making Wants fails
- **THEN** a message says the post couldn't be drafted, the Grids tab stays as it was, and Your posts lists no new draft

#### Scenario: Too many lists this hour
- **WHEN** the owner has used up the hour's limit for making lists
- **THEN** the message says there were too many requests, and no draft is left

#### Scenario: Connection lost halfway
- **WHEN** the connection is lost after Has was made and does not come back
- **THEN** the message shows, and Your posts later lists what was made, with Delete post

### Requirement: Spares that left the profile meanwhile
A spare that the profile no longer holds, or that can no longer be transferred, when the button is pressed SHALL be left out of Has. The composer SHALL open with the rest, and a message SHALL say how many were left out. When none is left, no draft SHALL be made and the message SHALL say so. In both cases the tab's counts SHALL be read again.

#### Scenario: One sold
- **WHEN** the grid shows 6 spares, one of which was sent away since the tab read the copies, and the owner presses the button
- **THEN** the composer opens with 5 on Has, and a message says 1 was left out

#### Scenario: Used in a grid in Cosmo
- **WHEN** the only spare was used in a grid in Cosmo since the tab read the copies
- **THEN** no composer opens, the message says 1 was left out, Your posts lists no new draft, and the grid's counts follow

### Requirement: Draft a post under a trade block
An owner under a trade block SHALL be able to draft a post. The composer SHALL warn of the block as it does for any post (see Trade block in the composer in `web-trade-browse`).

#### Scenario: Blocked owner
- **WHEN** an owner with a trade block presses Draft a post
- **THEN** the composer opens on the draft, with the warning at its top

### Requirement: Draft a post by keyboard and on a phone
Draft a post SHALL follow Add missing to want list in reading and focus order. After a failure, focus SHALL be on the button, or on the grid's row when none of the spares was left. Messages SHALL be announced to a screen reader. Where both buttons don't fit side by side, the second SHALL go under the first, each whole, with no sideways scroll of the page at 320 px in any language.

#### Scenario: Keyboard after a failure
- **WHEN** a keyboard user presses Enter on Draft a post and making it fails
- **THEN** the message is announced, and Enter tries again

#### Scenario: Small phone
- **WHEN** the owner opens a grid at 320 px in Japanese
- **THEN** both buttons show in full, one under the other, and neither takes the other's tap
