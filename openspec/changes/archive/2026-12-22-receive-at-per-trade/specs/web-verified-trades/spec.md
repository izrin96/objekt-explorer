## MODIFIED Requirements

### Requirement: Next-step banner
Under the breadcrumb (and the indexer strip, when shown), the trade page SHALL show one status card with a tone, the status chip, a title, one line of body, a deadline, the action its state names, and the stepper. The card SHALL be the only place on the page that states the ended reason, and Accept and Decline for a different copy or a cancel request. Its tone SHALL be indigo for your turn and their turn, amber for a different copy, a stuck objekt or a cancel request, green when completed, red when failed, and grey when cancelled. The page SHALL fill at most one button as primary: Open chat is filled only when the card has no primary action. Trades are sent in the Cosmo app, to a nickname. On your turn the card SHALL say where to send: "Send to", the nickname of the partner's default profile and "in Cosmo", then "or" and the nickname of each of their other linked profiles, since a transfer to any of them verifies the leg. When the partner chose a profile to receive at (see Receive at on the trade page), the card SHALL name only that profile, and a transfer to any of their linked profiles SHALL still verify the leg. A profile with no nickname SHALL show its shortened address. The card SHALL not offer to copy an address.

#### Scenario: Ended reason once
- **WHEN** the user opens a trade cancelled because an objekt left the wallet
- **THEN** the grey card reads "Trade cancelled" with the reason, and no other line on the page repeats it

#### Scenario: Indexer behind once
- **WHEN** the indexer is behind and two legs are waiting
- **THEN** the notice shows once, in the strip above the card, and neither the card nor any leg repeats when transfers were last seen

#### Scenario: One primary
- **WHEN** the user opens a trade where it is their turn
- **THEN** the card has no filled button, and Open chat is the only filled button on the page

#### Scenario: Partner with two profiles
- **WHEN** it is the user's turn, and binary.bin also has the linked profile binary_b
- **THEN** the card reads "Send to binary.bin in Cosmo" and "or binary_b", with no button to copy anything

#### Scenario: Partner chose where to receive
- **WHEN** it is the user's turn, and binary.bin, who also has the linked profile binary_b, chose to receive at binary_b
- **THEN** the card reads "Send to binary_b in Cosmo", with no "or" line

#### Scenario: Make a new offer
- **WHEN** the user opens a cancelled trade
- **THEN** the card offers Make a new offer, which opens the offer builder for the same partner

## ADDED Requirements

### Requirement: Receive at on the trade page
A party of an in-progress trade SHALL see "Receive at" at the head of You get when they get at least one objekt in it and had two or more profiles linked when the trade was accepted. It SHALL offer those profiles, each by its nickname or, with none, its shortened address, and SHALL start on the profile the party chose in their offer (see Receive at in the offer builder), else on their default profile.

#### Scenario: Two profiles
- **WHEN** rin, with rin.main (default) and rin.alt linked, opens a trade in progress where they get two objekts
- **THEN** the head of You get reads "Receive at · rin.main", offering rin.main and rin.alt

#### Scenario: Chosen in the offer
- **WHEN** rin sent the offer with Receive at rin.alt, and binary.bin accepted it
- **THEN** rin's trade page reads "Receive at · rin.alt"

### Requirement: When Receive at is not shown
A profile linked after the trade was accepted SHALL not be offered under Receive at. A party with one such profile, a party who gets nothing in the trade, and a trade that has ended SHALL show no Receive at.

#### Scenario: One profile
- **WHEN** a party with one linked profile opens a trade in progress
- **THEN** no Receive at shows

#### Scenario: Gets nothing
- **WHEN** rin, with two linked profiles, opens a trade in progress where they get no objekt
- **THEN** no Receive at shows

#### Scenario: Linked after accept
- **WHEN** rin links rin.third after the trade was accepted
- **THEN** Receive at offers only rin.main and rin.alt

#### Scenario: Trade ended
- **WHEN** rin opens a completed trade
- **THEN** no Receive at shows

### Requirement: Choosing where to receive
Choosing a profile under Receive at SHALL save at once and SHALL be the profile the partner's next-step card names (see Next-step banner), on the partner's next refresh of the trade. Until the party chooses, the partner's card SHALL read as with no choice. A party SHALL be able to change the choice until the trade ends, and a change SHALL send no notification and add no timeline row.

#### Scenario: Choose another profile
- **WHEN** rin chooses rin.alt under Receive at
- **THEN** it saves at once, binary.bin's card reads "Send to rin.alt in Cosmo" on its next refresh, and no notification or timeline row is added

#### Scenario: Not chosen yet
- **WHEN** rin has not touched Receive at
- **THEN** binary.bin's card reads "Send to rin.main in Cosmo" and "or rin.alt"

### Requirement: What Receive at leaves unchanged
A transfer to any of the party's linked profiles SHALL still verify a leg, whatever they chose under Receive at. A request naming a profile the party did not have linked when the trade was accepted, or for a trade that has ended, SHALL be refused and change nothing.

#### Scenario: Sent to the default anyway
- **WHEN** binary.bin sends the objekt to rin.main after rin chose rin.alt
- **THEN** the leg verifies as it does today

#### Scenario: Profile not offered
- **WHEN** a request sets rin's receiving profile to an address rin did not have linked when the trade was accepted
- **THEN** it is refused and rin's choice is unchanged
