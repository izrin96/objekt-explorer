# Spec Delta

## ADDED Requirements

### Requirement: Version on the Trade feed
`GET /trade/people` SHALL take an optional `version`, `original` or `reprint`, that narrows the feed as `web-trade-browse` Version filter on Trade says. Without it the response SHALL be as before, and any other value SHALL be rejected with 400. The document SHALL describe it, and say that an objekt whose version is not known is left out. No response field SHALL change.

#### Scenario: Reprints for sale
- **WHEN** a client requests `GET /api/v1/trade/people?type=wts&version=reprint`
- **THEN** each post returned has `narrowed` true, and each item outside a set on a sale side has `reprint` true

#### Scenario: Older client
- **WHEN** a client requests `GET /api/v1/trade/people?type=wts`
- **THEN** the response holds the same posts and fields as before

#### Scenario: Unknown value
- **WHEN** a client requests `GET /api/v1/trade/people?version=first`
- **THEN** the response is 400
