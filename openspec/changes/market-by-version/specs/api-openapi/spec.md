# Spec Delta

## ADDED Requirements

### Requirement: Market figures per version
A row of `GET /api/v1/market` and the answer of `GET /api/v1/market/{collectionSlug}/stats` SHALL carry an optional `versions` with `original` and `reprint`, each holding the figures of that version alone, when a listing counted there is not known to be an original. Without it every listing is an original. Every other field SHALL keep its name, type and meaning, over both versions together.

#### Scenario: Both for sale
- **WHEN** JiWoo 107Z has 12 originals for sale from 5 USD and 5 reprints from 2 USD, and a client reads `/api/v1/market`
- **THEN** its row has `count` 17 and `minPrice` 2 as before, and `versions` with 12 and 5 for `original`, and 5 and 2 for `reprint`

#### Scenario: Only originals
- **WHEN** no reprint of a collection is for sale and none of its listings is too new to be marked
- **THEN** its row and its stats have no `versions`

#### Scenario: Too new to be marked
- **WHEN** a collection's listings are one original and one copy too new to be marked
- **THEN** `count` is 2, `versions.original.count` is 1 and `versions.reprint.count` is 0

### Requirement: Market reads of one version
`GET /api/v1/market/{collectionSlug}/listings` and `/history` SHALL take an optional `version` of `original` or `reprint`, and refuse another value with 400. Without it they SHALL answer as before, over both versions. With it, listings SHALL page through that version's listings alone, and history SHALL give that version's records in the same shape, with the days left out because both were recorded together.

#### Scenario: Reprints for sale
- **WHEN** a client requests JiWoo 107Z's listings with `version=reprint&limit=2` and 5 reprints are for sale
- **THEN** the answer holds 2 listings, each with `reprint: true`, and `hasMore` is true

#### Scenario: Unknown value
- **WHEN** a client requests `version=first`
- **THEN** the response is 400

#### Scenario: Original's history
- **WHEN** a client requests JiWoo 107Z's history with `version=original&range=all`, and records per version began on 14 January 2027
- **THEN** `points` has no day from 27 December to 13 January, and the answer names those two dates

#### Scenario: A client from before
- **WHEN** a client requests the history without `version`
- **THEN** it holds every point it held before, with the same fields and values
