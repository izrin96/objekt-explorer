# Spec Delta

## ADDED Requirements

### Requirement: Sets in list entries
Each entry that `/api/v1` returns for a list SHALL carry an optional `set` when it is in one: its `id`, `size`, `price` (or null), `asks` (or null) and `missing`, the number of its objekts that can't be traded now. An entry in no set SHALL carry no `set`. `missing` SHALL describe the whole set, whatever `artist` filter is asked for. No other field SHALL change: `price` and `ratio` stay the entry's own.

#### Scenario: An entry in a set
- **WHEN** a client reads the entries of a sale list with a complete set of 4 at 9
- **THEN** each of the four carries `set` with `size` 4, `price` 9, `asks` null and `missing` 0

#### Scenario: Filtered by artist
- **WHEN** a set holds objekts of two artists and the client asks for one of them
- **THEN** the entries returned carry the same `size` and `missing` as without the filter

### Requirement: Sets on Trade sides
A side of a Trade feed post, and the first page of `GET /trade/lists/{listId}/items`, SHALL carry an optional `sets`: each with its `id`, `size`, `price` or `asks` when it has one, its objekts' slugs, and whether it is ringed. The feed SHALL carry only the first few, with `moreSets` and, as `setCopies`, the objekts in all of them. Objekts in a set SHALL not appear in `items`, and SHALL still count in `copyCount`. A broken set SHALL not appear, nor these fields on a side with no set.

#### Scenario: A side with a set
- **WHEN** a have list holds a set of 4 and 3 loose collections, one copy each
- **THEN** its items response holds 3 items, one set with 4 slugs, and `copyCount` 7

#### Scenario: Later pages
- **WHEN** the client asks for the second page of a side that has sets
- **THEN** the response holds no `sets`

#### Scenario: No sets
- **WHEN** a list has no set
- **THEN** the response has the same fields as before
