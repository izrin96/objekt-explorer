# Spec Delta

## ADDED Requirements

### Requirement: Objekts that arrive together
Mints to one address in one transaction SHALL be rewards only when every one of them can be paired with a different spin under Spin reward pairing. When any of them cannot, the objekts were bought, and none of them SHALL be a reward.

#### Scenario: Bundle bought after a spin
- **WHEN** an address spins a Divine02 objekt and two minutes later receives four Divine02 objekts in one transaction
- **THEN** none of the four is the spin's reward, and each is listed as a mint

#### Scenario: Reward after the bundle
- **WHEN** an address spins a Divine02 objekt, receives four Divine02 objekts in one transaction at 59 seconds and a single Divine02 objekt at 85 seconds
- **THEN** the single objekt is the spin's reward

#### Scenario: Two rewards in one transaction
- **WHEN** an address spins two Divine02 objekts 22 seconds apart, and 13 seconds after the second receives two Divine02 objekts in one transaction
- **THEN** each of the two is the reward of one of the spins

#### Scenario: One transaction for several people
- **WHEN** one transaction mints one objekt each to 22 addresses, and one of those addresses has just spun an objekt of the same artist and season
- **THEN** the objekt that address received is its spin's reward

## MODIFIED Requirements

### Requirement: Spin reward pairing
A spin is a transfer to the Spin address. Mints (transfers from the null address) to a spinner SHALL be taken in time order, and each SHALL be the reward of the newest spin by that spinner that is at or before it, within 10 minutes of it, of the same artist and season as the mint, and not already paired. A mint SHALL be the reward of at most one spin. Newest first keeps a spin that broke from taking the reward of a spin after it; a spin sent before the previous reward landed may swap rewards with that spin.

#### Scenario: Single spin
- **WHEN** an address spins an objekt at 11:33:18 and receives a mint of the same artist and season at 11:33:33
- **THEN** that mint is the spin's reward

#### Scenario: A broke spin before the next one
- **WHEN** an address spins A at 10:40:01 and B at 10:40:04, both of one artist and season, then receives one mint of that artist and season at 10:40:10 and none after
- **THEN** the mint is B's reward, and A turns `broke` once it is older than 10 minutes

#### Scenario: Next spin sent before the reward lands
- **WHEN** an address spins A at 12:00:00 and B at 12:00:05, both of one artist and season, then receives mints of that artist and season at 12:00:20 and 12:00:31
- **THEN** B's reward is the 12:00:20 mint and A's reward is the 12:00:31 mint

#### Scenario: Chained spin
- **WHEN** an address spins A, receives reward R, then spins R
- **THEN** R is A's reward, and R's own spin is paired with the next qualifying mint after it

#### Scenario: Unrelated purchase
- **WHEN** an address spins a tripleS objekt and the next mint it receives is an ARTMS objekt
- **THEN** that mint is not the spin's reward

#### Scenario: Purchase from another season
- **WHEN** an address spins an Ever01 objekt that breaks, and four minutes later receives an Atom01 objekt of the same artist
- **THEN** that mint is not the spin's reward, and the spin turns `broke` once it is older than 10 minutes

#### Scenario: Two spins of different seasons
- **WHEN** an address spins a Divine01 objekt and then a Divine02 objekt, and receives a Divine01 objekt after both
- **THEN** it is the Divine01 spin's reward, although the Divine02 spin is newer
