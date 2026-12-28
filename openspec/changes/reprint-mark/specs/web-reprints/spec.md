# web-reprints

## ADDED Requirements

### Requirement: Reprint chip
Wherever the site shows a single copy, it SHALL mark a reprint with an RS chip that reads Reprint to assistive technology. An original or undecided copy SHALL show nothing.

#### Scenario: On a bound sale list
- **WHEN** a visitor opens sale list "spares", which holds JiWoo 107Z #12 and the reprint #1270
- **THEN** #1270 shows RS above its price and #12 does not

#### Scenario: In an offer
- **WHEN** rin.trades offers the reprint JiWoo 107Z #1270
- **THEN** both sides see RS on it in the builder, the offer, the chat card and the trade page

#### Scenario: Hidden serials
- **WHEN** a bound list hides serials and holds a reprint
- **THEN** its tile shows RS and still no serial

#### Scenario: Market listings
- **WHEN** a viewer opens the Market tab of JiWoo 107Z, listed as an original and as a reprint
- **THEN** the reprint's row shows RS

### Requirement: Reprint chip on a stack
A tile that stands for several copies SHALL show RS only when all of them are reprints. Where opening it lists its copies, each copy that is one SHALL show the chip. Where the drawer lists none, as for a list that hides serials, its card SHALL be marked only when all of them are. A set SHALL show RS only when every objekt in it is a reprint, and mark each of them where it shows them one by one.

#### Scenario: A mixed stack
- **WHEN** duplicates are combined and a tile stands for one original and two reprints
- **THEN** the tile shows no RS, and its drawer marks the two

#### Scenario: A mixed stack with hidden serials
- **WHEN** a list hides serials and the tile for one original and two reprints is opened
- **THEN** the drawer's card has no RS, rim or stars

#### Scenario: A set with both versions
- **WHEN** a set on Trade holds JiWoo 107Z #12 and the reprint #1270
- **THEN** the set shows no RS, and opening it marks one of its two JiWoo 107Z

### Requirement: No mark without a copy
A tile or entry that names a collection and no copy SHALL show no reprint mark.

#### Scenario: Home and want lists
- **WHEN** a visitor sees JiWoo 107Z on the home page, on a want list or on an unbound list
- **THEN** no RS shows

### Requirement: Reprint glow
The large card in the objekt drawer SHALL look as Cosmo shows a reprint when the copy it was opened from is one: a thin rainbow rim with a soft glow, and a faint pastel sheen on the photo. The rim's colours SHALL turn slowly, and stay still with reduced motion. The card itself SHALL not tilt or move. The look SHALL show nowhere else.

#### Scenario: Opening a reprint
- **WHEN** a visitor opens the reprint JiWoo 107Z #1270 from a profile
- **THEN** the drawer's card has the rim, the sheen and the RS chip, and stays in place

#### Scenario: Opening an original
- **WHEN** a visitor opens JiWoo 107Z #12, or the collection from the home page
- **THEN** the drawer's card has none of them

### Requirement: Reprint sparkles
A card with the reprint glow SHALL also have small glowing stars and dust on its photo and a few stars just around it. The stars SHALL twinkle while the card is open. With reduced motion they SHALL only rest in place. They SHALL never take a click, cover the front's serial or RS chip, or be announced.

#### Scenario: Reduced motion
- **WHEN** the visitor's system asks for reduced motion
- **THEN** the stars show and do not twinkle, and the rim's colours do not turn

#### Scenario: Flipping the card
- **WHEN** the visitor clicks the card where a star sits
- **THEN** the card flips as it does without stars

#### Scenario: Grids
- **WHEN** the same reprint shows on a profile's grid, in a list or in an offer
- **THEN** it has the RS chip and no stars or rim

### Requirement: Reprint in the public API
An objekt read as a single copy through `/api/v1` SHALL carry `reprint: true` when it is a reprint, and no such field otherwise.

#### Scenario: Owned objekts
- **WHEN** a client reads the objekts of an address that holds the reprint #1270 and the original #12
- **THEN** #1270 carries `reprint: true` and #12 has no `reprint` field
