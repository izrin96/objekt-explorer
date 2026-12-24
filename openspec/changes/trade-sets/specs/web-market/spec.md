# Spec Delta

## ADDED Requirements

### Requirement: Sets stay out of Market
An objekt that is in a set on a sale list SHALL be no listing there, whether or not the set is missing an objekt. It SHALL count in no figure: the grid's count, floor and QYOP mark, the listing table, the Market tab, the `/api/v1` stats and history, and the daily price record. A set's price SHALL set no floor and no median.

#### Scenario: Only in a set
- **WHEN** the only sale entry for Lynn 101Z is in a set of 4 at $9.00
- **THEN** Market shows Lynn 101Z with no listing and no price

#### Scenario: Ungrouped
- **WHEN** the seller ungroups that set, and Lynn 101Z has its own price of $3.00
- **THEN** Market shows one listing at $3.00

#### Scenario: Daily record
- **WHEN** an hourly recording runs while a seller has SeoYeon 204Z loose at $6.00 and another copy of it in a set
- **THEN** that day's record counts one listing, with a floor of $6.00

## MODIFIED Requirements

### Requirement: One listing per copy per seller
When one seller lists the same copy in more than one discoverable sale list, every Market figure (grid count and floor, listing table, the drawer's Market tab, the `/api/v1` stats and history, the daily price history) SHALL count only that seller's cheapest listing: priced before QYOP, QYOP before unpriced, then the lowest USD price, then the newest. A copy in a set is not compared (see Sets stay out of Market). Hide-serial listings and different sellers' listings of one copy SHALL each count.

#### Scenario: One copy in two lists
- **WHEN** a seller lists Nakyoung d207 #12 in two sale lists, at 5 USD and at 7 USD, and nobody else lists Nakyoung d207
- **THEN** Market shows 1 listing for Nakyoung d207, its floor is 5 USD, and the listing table shows only the 5 USD listing

#### Scenario: Priced beats QYOP
- **WHEN** a seller lists one copy as QYOP in one sale list and at 10 USD in another
- **THEN** Market shows the 10 USD listing and counts one listing

#### Scenario: Same price
- **WHEN** a seller lists one copy at 5 USD in two sale lists
- **THEN** Market shows the newer listing and counts one listing

#### Scenario: Hidden serial
- **WHEN** a seller lists one copy at 7 USD in a sale list and at 5 USD in a sale list that hides serials
- **THEN** Market counts and shows both listings, so neither reveals which copy the hidden one is

#### Scenario: Unshown list
- **WHEN** a seller lists one copy at 3 USD in a sale list that is not discoverable and at 6 USD in a discoverable one
- **THEN** Market shows the 6 USD listing

#### Scenario: Different sellers
- **WHEN** two sellers each list the same copy in a sale list
- **THEN** Market counts two listings and shows both

#### Scenario: History
- **WHEN** a recording runs while a seller lists one copy in three sale lists that show serials
- **THEN** that day's record counts the copy as one listing, and its median uses only that seller's cheapest listing of it

#### Scenario: Cheaper copy inside a set
- **WHEN** a seller has Nakyoung d207 #12 in a set on one sale list, with its own stored price of 3 USD, and loose at 7 USD on another
- **THEN** Market shows the 7 USD listing and counts one listing
