## ADDED Requirements

### Requirement: Receive at in the offer builder
For a sender with two or more linked profiles, the offer builder SHALL show "Receive at" at the head of You get: a choice among their linked profiles, each by its nickname or, with none, its shortened address, starting on their default profile. The recipient SHALL not see the choice before accept, and accepting SHALL add no step.

#### Scenario: Two profiles
- **WHEN** rin, with rin.main (default) and rin.alt linked, opens the offer builder for binary.bin
- **THEN** the head of You get reads "Receive at · rin.main", offering rin.main and rin.alt

#### Scenario: One profile
- **WHEN** a sender with one linked profile opens the offer builder
- **THEN** no Receive at shows

#### Scenario: Recipient sees no choice
- **WHEN** binary.bin opens rin's offer that chose rin.alt
- **THEN** the offer does not name rin.alt, and Accept opens no extra step

### Requirement: Receive at carried onto the trade
A choice other than the default SHALL be sent with the offer. On accept the trade SHALL start with it as the sender's receiving profile (see Receive at on the trade page, `web-verified-trades`) while that profile is still linked to them, and otherwise with no choice. A counter-offer SHALL carry its own sender's choice, not that of the offer it counters. An offer naming a profile not linked to its sender SHALL be refused.

#### Scenario: Carried onto the trade
- **WHEN** rin chooses rin.alt, sends the offer, and binary.bin accepts it
- **THEN** rin's trade page reads "Receive at · rin.alt", and binary.bin's next-step card reads "Send to rin.alt in Cosmo"

#### Scenario: Left on the default
- **WHEN** rin sends the offer without touching Receive at, and binary.bin accepts it
- **THEN** the trade starts with no choice, and binary.bin's card reads "Send to rin.main in Cosmo" and "or rin.alt"

#### Scenario: Counter-offer
- **WHEN** rin sent an offer with Receive at rin.alt, binary.bin counters it, and rin accepts the counter
- **THEN** rin's trade page starts on "Receive at · rin.main"

#### Scenario: Unlinked before accept
- **WHEN** rin sent an offer with Receive at rin.alt, then unlinked rin.alt before binary.bin accepted
- **THEN** the trade starts with no choice for rin

#### Scenario: Someone else's profile
- **WHEN** a request sends an offer whose receiving profile is an address linked to another account
- **THEN** it is refused and no offer is made
