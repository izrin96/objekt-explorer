# web-cosmo-session

## ADDED Requirements

### Requirement: The consent text names reprints
Before any sign-in, the Collection data section SHALL say that the site keeps, for each objekt, whether Cosmo marks it as a reprint, and that everyone sees that mark. It SHALL tell the owner of an account connected before this that reconnecting adds it, and SHALL not require it.

#### Scenario: Before connecting
- **WHEN** a signed-in user with no connected account opens `/account/collection-data`
- **THEN** what the site reads and what others see both name the reprint mark

#### Scenario: Connected before
- **WHEN** rin.trades, who connected rin.t before this change, opens the section
- **THEN** it says that reconnecting rin.t also shares its reprint marks, and rin.t stays connected as it was
