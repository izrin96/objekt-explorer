# Spec Delta

## ADDED Requirements

### Requirement: Sets in list entries
Each entry that `/api/v1` returns for a list SHALL carry an optional `set` when it is in one: its `id`, `size`, `price` (or null), `asks` (or null) and `missing`, the number of its objekts that can't be traded now, and `gone` when this entry is one of those. An entry in no set SHALL carry no `set`. `missing` SHALL describe the whole set, whatever `artist` filter is asked for. No other field SHALL change: `price` and `ratio` stay the entry's own.

#### Scenario: An entry in a set
- **WHEN** a client reads the entries of a sale list with a complete set of 4 at 9
- **THEN** each of the four carries `set` with `size` 4, `price` 9, `asks` null and `missing` 0

#### Scenario: One that can't be traded
- **WHEN** Lynn 103Z of that set is still on the list but no longer in the owner's profile
- **THEN** all four carry `missing` 1, and only Lynn 103Z carries `gone`

#### Scenario: Filtered by artist
- **WHEN** a set holds objekts of two artists and the client asks for one of them
- **THEN** the entries returned carry the same `size` and `missing` as without the filter

### Requirement: Sets on Trade sides
A side of a Trade feed post, and the first page of `GET /trade/lists/{listId}/items`, SHALL carry an optional `sets`: each with its `id`, `size`, `price` or `asks`, `name`, its slugs, whether it is ringed and `matched`, how many of the first slugs match. The feed SHALL carry a few, with `moreSets` and, as `setCopies`, the objekts in all of them. Objekts in a set SHALL not appear in `items`, but count in `copyCount`. A broken set SHALL not appear, nor these fields on a side with no set.

#### Scenario: A side with a set
- **WHEN** a have list holds a set of 4 and 3 loose collections, one copy each
- **THEN** its items response holds 3 items, one set with 4 slugs, and `copyCount` 7

#### Scenario: What a set's name is made of
- **WHEN** a set holds Lynn A2 101Z to 104Z and Lynn A2 120Z
- **THEN** its `name` gives 1 member, the runs 101Z to 104Z and 120Z by their first and last slugs, and 0 objekts left over

#### Scenario: The number it wants
- **WHEN** a set of 4 on a have side has no number of its own, and one of its objekts has a ratio of 2
- **THEN** its `asks` is 5, and it carries no `asks` when no objekt has a ratio

#### Scenario: Which objekt matches
- **WHEN** a set of 30 holds one collection on the viewer's want list
- **THEN** that slug is the first of its `slugs`, and `matched` is 1

#### Scenario: Later pages
- **WHEN** the client asks for the second page of a side that has sets
- **THEN** the response holds no `sets`

#### Scenario: No sets
- **WHEN** a list has no set
- **THEN** the response has the same fields as before
