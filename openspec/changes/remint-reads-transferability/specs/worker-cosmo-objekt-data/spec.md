# Spec Delta

## ADDED Requirements

### Requirement: The chain check sets what the indexer would
The chain check script SHALL leave an objekt as it is when the chain being indexed has not minted its token, since the contract answers "not transferable" for a token it does not have. It SHALL leave an objekt not transferable when the chain reads transferable and the token's latest transferability change on that chain, at or before the block the script reads at, says not transferable. Both SHALL be counted in the report, and a token whose existence could not be read SHALL count as skipped.

#### Scenario: Account Cosmo has not moved
- **WHEN** token 31200001 is transferable in the database, its owner's objekts are not yet minted on the chain being indexed, and the script reads it not transferable there
- **THEN** the script leaves 31200001 transferable and counts it as not minted on chain

#### Scenario: Closed just before its mint
- **WHEN** token 51200001 is not transferable in the database, the chain reads it transferable, and its latest change on that chain, sent before its mint, says not transferable
- **THEN** the script leaves 51200001 not transferable and counts it as kept closed

#### Scenario: Closed on a minted token
- **WHEN** token 51200002 is transferable in the database, minted on the chain being indexed, and reads not transferable there
- **THEN** the script sets it not transferable

## MODIFIED Requirements

### Requirement: The chain check never reverts a Cosmo-confirmed value
The chain check script SHALL NOT change an objekt's transferability away from its Cosmo-confirmed value when Cosmo's read marks the objekt used for a grid, whatever the value's age and whether or not the objekt moved since, unless an on-chain transferability change at a block above the height that value was judged against exists. In that case the chain's value SHALL be applied and the confirmed value marked superseded. A Cosmo-confirmed value of an objekt Cosmo does not mark used for a grid SHALL NOT hold: the script SHALL apply the chain's value to it as to an objekt with no confirmed value. After an indexer rebuild, the stored reads SHALL be able to apply their corrections again under the same rules.

#### Scenario: Chain check after a correction
- **WHEN** token 41200001 was made not transferable from a Cosmo read that marks it used for a grid, and the operator applies the chain check script, which reads it transferable on chain
- **THEN** the script leaves 41200001 not transferable and counts it as held by Cosmo

#### Scenario: A newer on-chain change
- **WHEN** token 41200001 is confirmed not transferable and an on-chain change above that confirmation's chain height makes it transferable
- **THEN** the script sets it transferable and marks the confirmed value superseded

#### Scenario: Welcome objekt confirmed not transferable
- **WHEN** token 41200002, a welcome objekt not used for a grid, is confirmed not transferable because Cosmo and the site agreed, and the chain check script reads it transferable on chain
- **THEN** the script sets it transferable, as the indexer does when it reads the chain at a mint or a re-mint
