# web-lists

## ADDED Requirements

### Requirement: Add another price
On their own sale list that is not bound to a Cosmo profile, while not comparing, the owner SHALL find Add another price in an objekt's menu. It SHALL add the same collection as one more entry, with the price or quote-your-own-price and the optional note entered. Entries already there SHALL keep theirs. It SHALL need a price above 0 or quote-your-own-price to save. No other list, and no visitor, SHALL have it.

#### Scenario: A second price
- **WHEN** unbound sale list "season one" holds SeoYeon 104Z at 12 with the note "Original", and the owner picks Add another price, enters 5 and the note "Reprint" and saves
- **THEN** the list holds SeoYeon 104Z twice, at 12 with "Original" and at 5 with "Reprint"

#### Scenario: From a combined card
- **WHEN** duplicates are combined and the owner uses Add another price on a card that stands for two entries
- **THEN** one entry is added, and the two keep their prices and notes

#### Scenario: No price entered
- **WHEN** the owner opens Add another price and enters only a note
- **THEN** it can't be saved, and nothing is added

#### Scenario: Cancel
- **WHEN** the owner enters a price and cancels
- **THEN** nothing is added

#### Scenario: Bound sale list
- **WHEN** the owner opens an objekt's menu on a sale list bound to a profile
- **THEN** Set price is there and Add another price is not

#### Scenario: A visitor
- **WHEN** a visitor opens an objekt's menu on "season one"
- **THEN** Add another price is not there

### Requirement: Price on a combined card
On a sale list with duplicates combined, a card that stands for several entries SHALL show their lowest and highest price as a range, or one price when they are equal. The viewer's converted amounts SHALL follow the same rule. Entries without a price SHALL be left out of the range.

#### Scenario: Two prices
- **WHEN** "season one", in USD, holds SeoYeon 104Z at 12 and at 5, and a viewer combines duplicates
- **THEN** its card shows $5.00–$12.00

#### Scenario: Same price
- **WHEN** a list holds two entries of a collection, both at 5
- **THEN** the combined card shows $5.00

#### Scenario: One without a price
- **WHEN** a list holds two entries of a collection, one at 5 and one with no price
- **THEN** the combined card shows $5.00

#### Scenario: No price, one quote-your-own-price
- **WHEN** a list holds two entries of a collection, one with quote-your-own-price and one with nothing set
- **THEN** the combined card reads quote-your-own-price

#### Scenario: Bound list
- **WHEN** a bound sale list holds #12 at 20 and #41 at 8 of one collection and a viewer combines duplicates
- **THEN** the card shows $8.00–$20.00

#### Scenario: Not combined
- **WHEN** a viewer opens "season one" with duplicates not combined
- **THEN** SeoYeon 104Z has two cards, each with its own price and note

### Requirement: Note on a combined card
On a sale list with duplicates combined, a card that stands for several entries SHALL show a note only when all of them have the same one.

#### Scenario: Different notes
- **WHEN** a card stands for one entry noted "Original" and one noted "Reprint"
- **THEN** it shows no note

#### Scenario: Same note
- **WHEN** both entries are noted "Reprint"
- **THEN** it shows "Reprint"

### Requirement: Set price over different prices
When the entries Set price is about to change differ in price, quote-your-own-price or note, it SHALL say so, and that saving gives them all the same ones. It SHALL not block saving. With duplicates combined, Set price on a ticked card SHALL change every entry the card stands for, as it does from the card's menu.

#### Scenario: Combined card with two prices
- **WHEN** duplicates are combined and the owner opens Set price on the card of SeoYeon 104Z, at 12 and at 5
- **THEN** the dialog says that they differ and that saving gives them all the same price and note

#### Scenario: Ticked combined card
- **WHEN** duplicates are combined, the owner ticks only the card of SeoYeon 104Z, at 12 and at 5, and opens Set price from the select bar
- **THEN** the dialog counts 2 objekts and says that they differ, and saving 8 sets both to 8

#### Scenario: Same values
- **WHEN** the owner opens Set price on two entries that are both at 5 with no note
- **THEN** no such line shows
