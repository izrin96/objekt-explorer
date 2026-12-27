# Spec Delta

## MODIFIED Requirements

### Requirement: Received objekts leave want lists
When a trade leg is verified, by its transfer, by the receiver marking it received, or by an accepted different copy, the want count of the leg's collection (see `web-lists` Want count) SHALL go down by one on each of the receiver's want lists whose Remove objekts I get in a trade switch is on, where it was added by hand before the leg verified, and at zero the collection SHALL leave the list. Each verified leg SHALL lower it once, also when several verify at the same time. It SHALL happen with the verification, whether or not the trade then completes, and never when an offer is accepted. Entries on lists with the switch off, and entries a rule added, SHALL stay.

#### Scenario: Transfer verified
- **WHEN** the user's want list "binary hunt" has the switch on and holds Kim Lip 201A, and a leg sending the user Kim Lip 201A is verified
- **THEN** Kim Lip 201A is no longer on "binary hunt", and the partner no longer sees it as something the user wants

#### Scenario: Marked as received
- **WHEN** the user marks that leg as received
- **THEN** Kim Lip 201A leaves "binary hunt" as it does on a verified transfer

#### Scenario: Two want lists
- **WHEN** Kim Lip 201A is on "binary hunt" (switch on) and on "keepers" (switch off), and the leg is verified
- **THEN** it leaves "binary hunt" and stays on "keepers"

#### Scenario: Wanted through a rule
- **WHEN** "binary hunt" wants Kim Lip 201A only through a rule, and the leg is verified
- **THEN** no entry is removed by the trade, and the rule decides as it does today

#### Scenario: Added back after the trade
- **WHEN** Kim Lip 201A left "binary hunt" when its leg was verified, the user adds it to "binary hunt" again, and another leg of the same trade is then verified
- **THEN** Kim Lip 201A stays on "binary hunt"

#### Scenario: Switch turned on later
- **WHEN** the user received Kim Lip 201A while the switch on "keepers" was off, turns the switch on, and another leg of the same trade is then verified
- **THEN** Kim Lip 201A stays on "keepers"

#### Scenario: A copy accepted at expiry
- **WHEN** the trade expires unfinished and a different copy of Kim Lip 201A waiting on the user's leg is accepted automatically
- **THEN** Kim Lip 201A leaves "binary hunt", though the trade did not complete

#### Scenario: The trade does not complete
- **WHEN** the leg to the user is verified and the user's own leg is never sent, so the trade ends as failed
- **THEN** Kim Lip 201A stays off "binary hunt"

#### Scenario: Wanted three times
- **WHEN** "binary hunt" (switch on) wants Kim Lip 201A 3 times, and a leg sending the user one copy is verified
- **THEN** "binary hunt" wants it 2 times

#### Scenario: Two copies in one trade
- **WHEN** "binary hunt" wants Kim Lip 201A 3 times, and two legs of one trade, each sending the user a copy, are verified together
- **THEN** "binary hunt" wants it once

#### Scenario: Two trades at the same moment
- **WHEN** "binary hunt" wants Kim Lip 201A 3 times, and two trades each verify a copy to the user at the same moment
- **THEN** "binary hunt" wants it once

#### Scenario: More copies than wanted
- **WHEN** "binary hunt" wants Kim Lip 201A once, and two copies to the user are verified
- **THEN** it leaves "binary hunt", and nothing else changes

#### Scenario: Copies on the way
- **WHEN** "binary hunt" wants Kim Lip 201A 3 times, and the user accepts an offer giving two copies
- **THEN** it still wants 3 until a leg is verified

#### Scenario: By hand and through a rule
- **WHEN** "binary hunt" wants Kim Lip 201A once by hand and also through a rule, and the leg is verified
- **THEN** the hand-added one leaves, and the rule decides as it does today

### Requirement: Still on a want list
On the trade page, You get SHALL list each collection the viewer received in a verified leg that was, before the leg verified, and still is a hand-added entry on one of their want lists with the switch off: a line naming the objekt and the list, and its want count when above 1, with Remove, which reads "Remove all {count}" when the count is above 1, and Remove what I get in trades, with a line saying that it takes off this list what this trade delivered and does the same for later trades. Remove SHALL take the collection off, whatever its count. Remove what I get in trades SHALL turn the list's switch on and lower each collection the page lists for that list by the copies of it this trade has delivered to the viewer, taking it off at zero. While the switch stays on, repeating it SHALL lower nothing more. The message after each SHALL say whether the collection left the list or its count went down, and after Remove what I get in trades also that later trades will do this too. The partner SHALL never see the line.

#### Scenario: Offered after the trade
- **WHEN** the user received HaSeul 302Z in a verified leg, and it is on their want list "keepers", whose switch is off
- **THEN** You get says HaSeul 302Z is still on their want list "keepers" and offers Remove and Remove what I get in trades

#### Scenario: Remove
- **WHEN** the user activates Remove on that line
- **THEN** HaSeul 302Z leaves "keepers", the line goes, and the switch on "keepers" stays off

#### Scenario: Always remove
- **WHEN** the user activates Remove what I get in trades
- **THEN** HaSeul 302Z leaves "keepers" and the switch on "keepers" is on

#### Scenario: Always remove with two lines
- **WHEN** the user received HaSeul 302Z and HeeJin 301Z, both still on "keepers", and activates Remove what I get in trades on either line
- **THEN** both leave "keepers", both lines go, and the switch on "keepers" is on

#### Scenario: Added after the trade
- **WHEN** the user adds HaSeul 302Z to "keepers" a week after its leg was verified
- **THEN** the trade page shows no line for it

#### Scenario: Not yet verified
- **WHEN** the leg sending the user HaSeul 302Z is still waiting
- **THEN** You get shows no such line

#### Scenario: The partner's view
- **WHEN** the partner opens the same trade
- **THEN** their You give shows no such line

#### Scenario: Wanted three times
- **WHEN** the user received one HaSeul 302Z in a verified leg, and "keepers", whose switch is off, wants it 3 times
- **THEN** the line says HaSeul 302Z is still on "keepers", wanted 3 times, and offers Remove all 3

#### Scenario: Remove with a count
- **WHEN** the user activates Remove all 3 on that line
- **THEN** HaSeul 302Z leaves "keepers" completely, and the switch stays off

#### Scenario: Always remove with a count
- **WHEN** the user instead activates Remove what I get in trades
- **THEN** "keepers" wants HaSeul 302Z 2 times, its switch is on, the line goes, and the message says the count went down

#### Scenario: Two copies delivered, one added since
- **WHEN** a trade delivered two copies of HaSeul 302Z, "keepers" wanted it 3 times then, and the user has raised it to 4 since
- **THEN** the line says it is wanted 4 times

#### Scenario: A copy verified at the same moment
- **WHEN** the user activates Remove what I get in trades while another copy in the same trade is being verified
- **THEN** both copies lower the count

#### Scenario: Always remove sent twice
- **WHEN** the same Remove what I get in trades request reaches the server twice
- **THEN** "keepers" wants HaSeul 302Z 2 times
