## ADDED Requirements

### Requirement: Trade feed posts carry their offer rule
Each post of `GET /trade/people` SHALL carry `openToOffers`, a boolean, never null: true when the post holds "Open to other offers" on its Want and takes any give; false when it takes only offers that give what is on its want side, or no objekts at all when it has no want list (see `web-trade-offers` Recipients who take only what they want). It SHALL be documented in the OpenAPI document. No other field of a post changes.

#### Scenario: Open post
- **WHEN** a client requests `GET /api/v1/trade/people`, and a person's post holds "Open to other offers"
- **THEN** that post carries `"openToOffers": true`

#### Scenario: Closed post
- **WHEN** a person's post does not hold "Open to other offers"
- **THEN** that post carries `"openToOffers": false`
