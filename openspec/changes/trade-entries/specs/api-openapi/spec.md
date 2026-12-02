# Spec Delta

## ADDED Requirements

### Requirement: Trade feed posts carry their number
Each post of `GET /trade/people` SHALL carry `number`, a positive integer, never null: its owner's running post number, shown as the label `#P-001`. It SHALL be unique among the owner's posts, never change while the post lasts, and never be given to another post of the same owner, also after the post is deleted. It SHALL be documented in the OpenAPI document. No other field of a post changes.

#### Scenario: A post's number
- **WHEN** a client requests `GET /api/v1/trade/people`, and a person's third post is on Trade
- **THEN** that post carries `"number": 3`

#### Scenario: A post made without lists
- **WHEN** a person posts from the composer, and that post is their seventh
- **THEN** it carries `"number": 7`, and each of its sides' `list.name` reads `#P-007`

### Requirement: A post's own lists stay out of list reads
`GET /profiles/{address}/lists` and `GET /lists/previews` SHALL leave out every list made for a post's side, and no list object of `/api/v1` SHALL say whether a list is one. `GET /lists/{slug}` and `GET /lists/{slug}/entries` SHALL still serve such a list by its slug, as its entries are public on Trade.

#### Scenario: Profile lists
- **WHEN** a client requests `GET /api/v1/profiles/{address}/lists` for a profile whose owner posted a Swap post from the composer bound to it
- **THEN** the response lists none of that post's lists

#### Scenario: By slug
- **WHEN** a client requests `GET /api/v1/lists/{slug}` with a side's `list.slug` from `GET /api/v1/trade/people`
- **THEN** the response is that list, named by its post's label
