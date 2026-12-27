# Spec Delta

## ADDED Requirements

### Requirement: Sets on a post card
A post card in chat SHALL say how many sets the post shows, as "1 set" or "3 sets", when it shows any. Its price range SHALL cover loose objekts only. A set missing an objekt SHALL not count, and its objekts SHALL not show.

#### Scenario: A post with sets
- **WHEN** a sale post with 3 sets of 4 and two loose objekts at $5.00 and $8.00 is sent as a card
- **THEN** the card reads "3 sets" beside "$5.00–$8.00"

#### Scenario: Only sets
- **WHEN** every objekt of the post is in a set
- **THEN** the card shows no price range

### Requirement: Objekt card of an objekt in a set
An objekt card from a sale list shows that list's price (see Messages and objekt cards). As an exception, a card for an objekt that is only in a set on that list SHALL show no price, since it can't be bought alone.

#### Scenario: In a set
- **WHEN** someone sends Lynn 101Z from "spares", where it is in a set of 4
- **THEN** the card names the objekt and the list, and shows no price
