# Spec Delta

## ADDED Requirements

### Requirement: Trade feed posts carry their ratio
Each post of `GET /trade/people` and `GET /trade/person` SHALL carry `ratio`: `{ give, get }`, how many of the owner's objekts go for how many of the other's, each 1 to 99, as the owner typed them, or null when the post has none (see `web-trade-browse` One ratio for a post). A post from before that keeps a ratio on both sides SHALL carry null. It SHALL be documented in the OpenAPI document.

#### Scenario: A post with a ratio
- **WHEN** a client requests `GET /api/v1/trade/people` and a Swap post trades any 6 for 2
- **THEN** that post carries `"ratio": { "give": 6, "get": 2 }`

#### Scenario: None
- **WHEN** a post has no ratio, or is a Sell or Buy post
- **THEN** it carries `"ratio": null`

### Requirement: Trade feed posts say which objekts differ
Each such post SHALL also carry `ownRatios`: `count`, how many of its tiles have their own ratio, and with a count of 1, `only`: the tile's `listId`, its `slug` or `ruleId`, its `ratio`, and its `serial` when it is one copy on a list that shows serials and the serial is known for sure. A serial SHALL never appear for a list that hides them.

#### Scenario: Exactly one
- **WHEN** the only own ratio of a post is 10, on Lynn 312Z #1
- **THEN** `ownRatios` has `count` 1 and `only` with that slug, `ratio` 10 and `serial` 1

#### Scenario: Several
- **WHEN** three tiles have their own ratio
- **THEN** `count` is 3 and there is no `only`

#### Scenario: Hidden serials
- **WHEN** the one objekt is on a list that hides its serials
- **THEN** `only` has no `serial`

### Requirement: Ratio of a Trade item
An item or rule tile of a Trade feed post, and of `GET /trade/lists/{listId}/items`, SHALL carry `ratio` for its own ratio, 1 to 99. For one that follows its post's ratio the field SHALL be absent, since the post carries that once. For one that follows a "Ratio for all" its list goes by, it SHALL be that number, as before.

#### Scenario: Follows the post
- **WHEN** a post trades any 3 for 1, Lynn 312Z has its own ratio 10 and SeoYeon 204Z has none
- **THEN** Lynn's item carries `ratio` 10 and SeoYeon's carries none

#### Scenario: A post from before
- **WHEN** a post keeps 1:2 on its have list and 2:1 on its want list
- **THEN** every item carries `ratio` 2, as before

### Requirement: A list's ratio and its post's
`GET /lists/{slug}` SHALL carry `ratio`, the list's "Ratio for all" while the list goes by it, else null, and an optional `postRatio`, `{ give, get }`, while it goes by its post's (see `web-lists` The ratio a list goes by). An entry's `ratio` stays its own.

#### Scenario: List in a post with a ratio
- **WHEN** "spares", with "Ratio for all" 2, is on Trade in a post at any 3 for 1
- **THEN** the response carries `ratio` null and `postRatio` `{ give: 3, get: 1 }`

#### Scenario: List in no post
- **WHEN** "spares" is on Trade in no post
- **THEN** the response carries `ratio` 2 and no `postRatio`
