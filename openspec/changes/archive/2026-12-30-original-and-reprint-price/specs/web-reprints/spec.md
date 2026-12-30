# Spec Delta

## ADDED Requirements

### Requirement: Mark on an RS entry
On an unbound sale list, a tile whose entries are all marked as RS by the list's owner SHALL show the RS chip, for every visitor, and so SHALL its line in the select bar. A tile with an entry that is Original or has no version SHALL show no chip.

#### Scenario: Not combined
- **WHEN** a visitor opens "season one", which holds JiWoo 107Z as Original and as RS, with duplicates not combined
- **THEN** the RS entry's tile shows RS and the other tile shows no mark

#### Scenario: Combined
- **WHEN** the visitor combines duplicates
- **THEN** the one tile shows no RS on its picture, and its lines name each version

#### Scenario: Two RS copies combined
- **WHEN** the list holds two JiWoo 107Z, both RS, and duplicates are combined
- **THEN** the tile shows RS

## MODIFIED Requirements

### Requirement: No mark without a copy
A tile or entry that names a collection and no copy SHALL show no reprint mark, except an any-serial item in the offer picker (see Reprint chip in the picker with hidden serials) and an entry its owner marked as RS (see Mark on an RS entry). A sent offer's ask for any copy SHALL show none.

#### Scenario: Home and want lists
- **WHEN** a visitor sees JiWoo 107Z on the home page, on a want list, or on an unbound list whose owner has not marked it as RS
- **THEN** no RS shows

### Requirement: Reprint glow
The large card in the objekt drawer SHALL look as Cosmo shows a reprint when the copy it was opened from is one, or the entry is one its owner marked as RS: a thin rainbow rim with a soft glow, and a faint pastel sheen on the photo. The rim's colours SHALL turn slowly, and stay still with reduced motion. The card itself SHALL not tilt or move. The look SHALL show nowhere else.

#### Scenario: Opening a reprint
- **WHEN** a visitor opens the reprint JiWoo 107Z #1270 from a profile
- **THEN** the drawer's card has the rim, the sheen and the RS chip, and stays in place

#### Scenario: Opening an original
- **WHEN** a visitor opens JiWoo 107Z #12, or the collection from the home page
- **THEN** the drawer's card has none of them

#### Scenario: Opening an RS entry
- **WHEN** a visitor opens JiWoo 107Z, marked as RS, from the unbound sale list "season one"
- **THEN** the drawer's card has the rim, the sheen and the RS chip, and the drawer lists no copy of the owner's
