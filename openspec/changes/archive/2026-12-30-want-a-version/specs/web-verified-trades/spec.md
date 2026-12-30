# Spec Delta

## ADDED Requirements

### Requirement: Which want a received objekt lowers
As an exception to Received objekts leave want lists, a copy received SHALL lower only a want it fits (see `web-want-versions` Every match follows the version): on each list the want of its exact version first, else the want of Any. A want of the other version SHALL stay. The copy that arrived SHALL decide, not the one the trade asked for. A copy too new to be marked SHALL lower only a want of Any.

#### Scenario: One of two versions
- **WHEN** "binary hunt" (switch on) wants JiWoo 107Z once as Original and twice as RS, and a leg sending the user the reprint #1270 is verified
- **THEN** it wants one Original and one RS

#### Scenario: The other version
- **WHEN** "binary hunt" wants JiWoo 107Z only as Original, and the reprint #1270 is delivered
- **THEN** "binary hunt" is unchanged

#### Scenario: A different copy accepted
- **WHEN** the trade asked for the original #12, the reprint #1270 was sent instead, and the user accepts it
- **THEN** a want of RS goes down by one, and a want of Original stays

#### Scenario: Too new to be marked
- **WHEN** the copy received is too new to be marked
- **THEN** a want of Any goes down by one, and a want of Original or RS stays

### Requirement: The version still on a want list
Still on a want list SHALL list only a want that fits the copy received. Its line SHALL name the version when the want asks for one, and the count SHALL be that version's. As an exception to that requirement, Remove SHALL take off that want alone, and leave a want of the other version. Remove what I get in trades SHALL lower as Which want a received objekt lowers says.

#### Scenario: The other version wanted
- **WHEN** the user received the reprint JiWoo 107Z #1270, and "keepers", whose switch is off, wants it only as Original
- **THEN** You get shows no line for it

#### Scenario: Remove one version
- **WHEN** "keepers" wants 1 Original and 2 RS of it, and the user activates Remove all 2 on the line that names RS
- **THEN** the RS leaves "keepers" and the Original stays

#### Scenario: Any
- **WHEN** "keepers" wants it as Any
- **THEN** the line reads as it does today
