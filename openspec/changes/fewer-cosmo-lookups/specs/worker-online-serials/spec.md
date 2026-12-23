# worker-online-serials Delta

## ADDED Requirements

### Requirement: A new online collection is checked against the indexer first
Before it numbers a new online collection, the worker checks whether the tokens before its first mint belong to it, and skips the collection when they do. For that check it SHALL use the indexer's record of a minted token, and SHALL ask the Cosmo metadata API only about unminted tokens before the nearest one minted by another collection.

#### Scenario: The token before is minted
- **WHEN** a new online collection's first mint is token 31261291 and another collection minted 31261290
- **THEN** the collection is numbered from its first mint, with no metadata call

#### Scenario: Reserved in advance
- **WHEN** the token before the first mint is unminted and Cosmo says it belongs to the same collection
- **THEN** the collection is skipped as pre-assigned, as before
