# Spec Delta

## ADDED Requirements

### Requirement: Trade feed posts carry their name
Each post of `GET /trade/people` SHALL carry `name`: the name its owner gave it, one line of 1 to 60 characters, or null when it has none. It SHALL be documented in the OpenAPI document. Names are not unique; `number` stays the post's label. No other field of a post changes, and a side's `list.name` stays its list's name, the label for a side the post made for itself.

#### Scenario: A named post
- **WHEN** a client requests `GET /api/v1/trade/people`, and a person's post `#P-022` on Trade is named "Spare SeoYeons"
- **THEN** that post carries `"name": "Spare SeoYeons"` and `"number": 22`

#### Scenario: An unnamed post
- **WHEN** a person's post on Trade has no name
- **THEN** it carries `"name": null`

#### Scenario: A post that follows a list
- **WHEN** a person's Swap post named "Old binary" follows their have list "spares"
- **THEN** it carries `"name": "Old binary"`, and its have side's `list.name` reads `spares`
