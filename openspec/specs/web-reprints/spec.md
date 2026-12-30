# web-reprints Specification

## Purpose
Shows which copies of an objekt are from Cosmo's Reprint Series, with an RS chip wherever a single copy appears, a still rainbow rim on every card with the chip, stars on hover, a turning rim, glow and stars on the drawer's large card, and a field in the public API.

## Requirements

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

### Requirement: Reprint chip in the picker with hidden serials
In the offer picker, a set on a list that hides serials SHALL be marked as any other set. An any-serial item SHALL show RS only when every copy it can take is a reprint. Beside a set on the same list, it SHALL count every copy the list holds of the collection, reserved ones and the set's own too, so that the mark never tells which of them is in a trade. The chip SHALL come with no serial.

#### Scenario: Any serial, all reprints
- **WHEN** "quiet sale" hides serials and lists two JiWoo 107Z, both reprints, and a buyer opens You get
- **THEN** the tile shows RS and reads "Any serial · 2 available"

#### Scenario: Any serial, both versions
- **WHEN** one of those two is an original
- **THEN** the tile shows no RS

#### Scenario: A set of reprints
- **WHEN** every objekt of a set on "quiet sale" is a reprint
- **THEN** the set shows RS in the picker and under You get, with no serial

#### Scenario: A set with both versions
- **WHEN** a set on "quiet sale" holds an original and a reprint of JiWoo 107Z
- **THEN** the set shows no RS, and its objekts read "JiWoo 107Z · any serial" and "JiWoo 107Z (Reprint) · any serial" where they are named one by one, in the picker and under You get

#### Scenario: Loose reprints beside a set's original
- **WHEN** "quiet sale" holds an original of JiWoo 107Z in a set and two loose reprints of it, and the set's copy is then reserved
- **THEN** the any-serial tile shows no RS, before and after

### Requirement: No mark without a copy
A tile or entry that names a collection and no copy SHALL show no reprint mark, except an any-serial item in the offer picker (see Reprint chip in the picker with hidden serials). A sent offer's ask for any copy SHALL show none.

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
- **THEN** the card flips as it does without stars, and its rim, glow and stars turn with it

#### Scenario: Grids
- **WHEN** the same reprint shows on a profile's grid, in a list or in an offer
- **THEN** it has the RS chip and no stars or rim

### Requirement: Reprint in the public API
An objekt read as a single copy through `/api/v1` SHALL carry `reprint: true` when it is a reprint, and no such field otherwise.

#### Scenario: Owned objekts
- **WHEN** a client reads the objekts of an address that holds the reprint #1270 and the original #12
- **THEN** #1270 carries `reprint: true` and #12 has no `reprint` field
