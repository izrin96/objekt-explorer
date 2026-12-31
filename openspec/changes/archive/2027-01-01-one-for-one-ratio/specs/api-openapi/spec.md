# Spec Delta

## MODIFIED Requirements

### Requirement: Trade feed posts carry their ratio
Each post of `GET /trade/people` and `GET /trade/person` SHALL carry `ratio`: `{ give, get }`, how many of the owner's objekts go for how many of the other's, each 1 to 99, as the owner typed them, or null when the post has none (see `web-trade-browse` One ratio for a post). A post from before that keeps a ratio on both sides SHALL carry null. It SHALL be documented in the OpenAPI document.

#### Scenario: A post with a ratio
- **WHEN** a client requests `GET /api/v1/trade/people` and a Swap post trades any 6 for 2
- **THEN** that post carries `"ratio": { "give": 6, "get": 2 }`

#### Scenario: One for one
- **WHEN** the owner set the post to any 1 for 1
- **THEN** it carries `"ratio": { "give": 1, "get": 1 }`

#### Scenario: None
- **WHEN** a post has no ratio, or is a Sell or Buy post
- **THEN** it carries `"ratio": null`
