# Spec Delta

## MODIFIED Requirements

### Requirement: No mark without a copy
A tile or entry that names a collection and no copy SHALL show no reprint mark, except an any-serial item in the offer picker (see Reprint chip in the picker with hidden serials) and an entry its owner marked as RS (see Mark on an RS entry, and `web-want-versions` Version label on a want tile). A Market tile SHALL name RS beside the price of the reprints for sale, never on its picture (see `web-market` Floor per version). A sent offer's ask for any copy SHALL show none.

#### Scenario: Home and want lists
- **WHEN** a visitor sees JiWoo 107Z on the home page, or on a want list or an unbound list whose owner has not marked it as RS
- **THEN** no RS shows

#### Scenario: A want of RS
- **WHEN** a visitor opens a want list that wants JiWoo 107Z as RS
- **THEN** its tile shows RS

#### Scenario: A Market tile
- **WHEN** a visitor opens `/market` while a reprint of JiWoo 107Z is for sale
- **THEN** its tile has RS beside a price, and no RS chip, rim or stars on the picture
