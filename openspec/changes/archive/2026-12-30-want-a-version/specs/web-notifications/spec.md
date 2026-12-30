# Spec Delta

## ADDED Requirements

### Requirement: An exact want waits for the mark
Where a want asks for Original or RS and the copy is too new for its version to be known (see `web-want-versions` A copy too new to be marked), no alert SHALL be sent yet, in either direction, and the match SHALL wait as Left-out matches wait 24 hours says. Within 10 minutes of the version being known, it SHALL alert once if the version fits, and not at all if it does not. A match whose Can swap test needs such a copy SHALL be tested again at the same moment.

#### Scenario: The version fits
- **WHEN** mia wants JiWoo 107Z as RS, open to buying, and rin.trades lists a copy for sale 5 minutes after it was minted
- **THEN** mia has no alert at first, and has one, labelled For sale, within 10 minutes of the copy being marked as a reprint

#### Scenario: The version does not fit
- **WHEN** mia wants the Original instead
- **THEN** no alert is created for that copy, before or after

#### Scenario: Any
- **WHEN** mia wants it as Any
- **THEN** the alert comes within 10 minutes of the listing, and none follows when the copy is marked

#### Scenario: Someone wants what you have
- **WHEN** rin.trades's have list holds such a new copy, open to alerts, and mia adds a want of RS for it
- **THEN** rin.trades is alerted once, after the copy is marked as a reprint

#### Scenario: What the other side needs is new
- **WHEN** a match for mia waits on the Can swap test only because mia's own copy that rin.trades wants as RS is not marked yet
- **THEN** within 10 minutes of it being marked mia has the alert, labelled Can swap

#### Scenario: The marking stops for an hour
- **WHEN** marking is delayed by an hour while such a match waits
- **THEN** the alert comes within 10 minutes of the copy being marked, once

### Requirement: One alert per version
As an exception to the limit in Want-list alerts and Reverse-direction alerts, a want list that asks for Original and RS of a collection SHALL alert at most once for each version from a given source list. When both arrive in one run they SHALL be one match in the notification. A version already alerted while the want was Any SHALL not alert again after the owner chooses it.

#### Scenario: The second version later
- **WHEN** mia wants both versions, was alerted about rin.trades's #12, and rin.trades adds the reprint #1270 to the same list two days later
- **THEN** mia is alerted about it

#### Scenario: Another copy of the same version
- **WHEN** rin.trades then adds the reprint #1301
- **THEN** no alert is created for it

#### Scenario: Any, then RS
- **WHEN** mia was alerted about the reprint #1270 while the want was Any, sets it to RS, and rin.trades removes #1270 and adds it again
- **THEN** no new alert is created for it

## MODIFIED Requirements

### Requirement: Left-out matches wait 24 hours

A match left out only because the offering side cannot trade it yet, because it waits on the Can swap test, or because its copy is too new to be marked, SHALL wait 24 hours from the run that first left it out. The 24 hours SHALL run once: no later test, change or restart of the job SHALL extend them. No limit on how many matches wait SHALL drop one. An entry on a list that goes on Trade SHALL count as new at that moment.

#### Scenario: Many matches wait at once

- **WHEN** rin.trades's SeoYeon 204Z is left out for the user's want list "Binary hunt" because it waits on the Can swap test, 70,000 other entries are added to lists on Trade in the next 20 hours, and rin.trades then adds to their want list a collection the user holds on the linked have list "spares"
- **THEN** within 10 minutes the user has an alert for "Binary hunt" naming SeoYeon 204Z, labelled Can swap

#### Scenario: Waiting on both in turn

- **WHEN** an entry is first left out because its owner does not hold the objekt, the objekt arrives 20 hours later, the entry then waits on the Can swap test, and that test would first pass 25 hours after the entry was first left out
- **THEN** no alert is created for it

#### Scenario: A list put on Trade with old entries

- **WHEN** rin.trades puts on Trade a have list whose SeoYeon 204Z was added five days ago, it is left out for the user's want list "Binary hunt" because it waits on the Can swap test, and the test passes 10 hours later
- **THEN** the user has an alert for "Binary hunt" naming SeoYeon 204Z

#### Scenario: A want added before the list goes on Trade

- **WHEN** rin.trades, who holds SeoYeon 204Z, adds it to a sale list that is off Trade at 12:00, the user adds SeoYeon 204Z to "Binary hunt", open to buying, at 12:05, and rin.trades puts the list on Trade at 12:08
- **THEN** within 10 minutes of 12:08 the user has an alert for "Binary hunt" naming SeoYeon 204Z, labelled For sale

#### Scenario: Waiting for the mark, then for Can swap
- **WHEN** rin.trades's new JiWoo 107Z is left out at 12:00 for a want of RS because it is not marked yet, is marked as a reprint at 12:20, then waits on the Can swap test, and that test first passes at 13:00 the next day
- **THEN** no alert is created for it
