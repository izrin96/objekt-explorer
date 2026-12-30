# Spec Delta

## ADDED Requirements

### Requirement: Reprint rim on a card
A card that shows the RS chip SHALL also have a thin rainbow rim just inside its edge, at every size. The rim SHALL stand still. A card, stack or set without the chip SHALL have no rim. A set that shows RS SHALL have the rim on each objekt it draws. The rim SHALL not hide the chip, a match outline, the focus ring or a card's selected ring. The border of a ticked picker tile covers the rim while it is ticked.

#### Scenario: A grid
- **WHEN** a visitor opens a profile that holds JiWoo 107Z #12 and the reprint #1270
- **THEN** #1270 has the RS chip and a still rim, and #12 has neither

#### Scenario: A matched tile on Trade
- **WHEN** a reprint is one of the matches on a post
- **THEN** its tile has the match outline around it and the rim inside

#### Scenario: A want for RS
- **WHEN** a want list wants JiWoo 107Z as RS
- **THEN** its tile has the RS chip and the rim

#### Scenario: A mixed stack
- **WHEN** duplicates are combined and a tile stands for one original and two reprints
- **THEN** the tile has no chip and no rim

#### Scenario: A set
- **WHEN** one set holds only reprints and another holds an original and a reprint
- **THEN** each objekt drawn for the first has the rim, and none of the second's has

### Requirement: Stars on a card
A card with the rim that is at least 100 px wide SHALL show 16 small stars on its photo while a mouse is over it, or while it or the tile it fills has visible keyboard focus. They SHALL twinkle, and fade in and out within a quarter of a second. They SHALL keep clear of the RS chip, the pin and lock tab, the band with the serial and the corner controls. They SHALL never take a click or be announced.

#### Scenario: Hover
- **WHEN** a visitor moves the mouse onto a reprint in a grid, then off it
- **THEN** the stars fade in and twinkle, then fade out

#### Scenario: Clicking on a star
- **WHEN** the visitor clicks the card where a star sits
- **THEN** the card opens as it does without stars

#### Scenario: Keyboard
- **WHEN** a visitor reaches a reprint with the Tab key, in a grid or a picker
- **THEN** it has the focus ring and the stars until the focus moves on

#### Scenario: Touch
- **WHEN** a visitor taps a reprint on a phone
- **THEN** the card shows no stars, and the drawer opens with its own look

#### Scenario: A small tile
- **WHEN** the mouse is over a reprint's 40 px tile on Trade
- **THEN** it has the rim and no stars

#### Scenario: Reduced motion
- **WHEN** the visitor's system asks for reduced motion and the mouse is over a reprint
- **THEN** the stars show at full size and do not move

## MODIFIED Requirements

### Requirement: Reprint glow
The large card in the objekt drawer SHALL look as Cosmo shows a reprint when the copy it was opened from is one, or the entry is one its owner marked as RS: a thin rainbow rim with a soft glow, and a faint pastel sheen on the photo. The rim's colours SHALL turn slowly, and stay still with reduced motion. The card itself SHALL not tilt or move. The turning rim, the glow and the sheen SHALL show nowhere else.

#### Scenario: Opening a reprint
- **WHEN** a visitor opens the reprint JiWoo 107Z #1270 from a profile
- **THEN** the drawer's card has the rim, the sheen and the RS chip, and stays in place

#### Scenario: Opening an original
- **WHEN** a visitor opens JiWoo 107Z #12, or the collection from the home page
- **THEN** the drawer's card has none of them

#### Scenario: Opening an RS entry
- **WHEN** a visitor opens JiWoo 107Z, marked as RS, from the unbound sale list "season one"
- **THEN** the drawer's card has the rim, the sheen and the RS chip, and the drawer lists no copy of the owner's

### Requirement: Reprint sparkles
A card with the reprint glow SHALL also have small glowing stars and dust on its photo and a few stars just around it. The stars SHALL twinkle while the card is open. With reduced motion they SHALL only rest in place. They SHALL never take a click, cover the front's serial or RS chip, or be announced.

#### Scenario: Reduced motion
- **WHEN** the visitor's system asks for reduced motion
- **THEN** the stars show and do not twinkle, and the rim's colours do not turn

#### Scenario: Flipping the card
- **WHEN** the visitor clicks the card where a star sits
- **THEN** the card flips as it does without stars, and its rim, glow and stars turn with it

#### Scenario: Grids
- **WHEN** the same reprint shows on a profile's grid, in a list or in an offer, with no pointer or focus on it
- **THEN** it has the RS chip and the still rim, and no stars, dust, glow or sheen
