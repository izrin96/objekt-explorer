# Spec Delta

## ADDED Requirements

### Requirement: A post's want list off Trade does not list an offer
An offer SHALL not be listed (see Requests) by giving an objekt whose collection is only on the recipient's post's own want list while that side is off Trade, a post not yet posted included (see `web-lists` A post's own lists). For such a list this overrides Requests' "gives an objekt whose collection is on one of the recipient's want lists".

#### Scenario: Offer giving what an off-Trade post wants
- **WHEN** a user's first message to kaede.k is an offer that asks for nothing and gives HyeRin 301Z #12, a collection only on the Wants of kaede.k's `#P-017`, which is off Trade
- **THEN** the conversation appears under Requests for kaede.k, not in her Inbox
