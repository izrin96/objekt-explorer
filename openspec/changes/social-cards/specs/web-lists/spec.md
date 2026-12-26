# web-lists Specification

## ADDED Requirements

### Requirement: A list whose owner no longer holds its profile
A list whose owner no longer holds the profile it is filed under SHALL be shown as filed under none.
Its page SHALL name its owner's account and not the profile, and its profile-scoped address SHALL
redirect to `/list/<slug>`.
Trade's posts, chat cards and the public API SHALL return such a list with no profile, and a
want-list alert SHALL NOT name its owner by that profile. The owner's own Lists page SHALL show no
profile on its row, and its On Trade mark SHALL open the owner's own post.

#### Scenario: Unlinked profile
- **WHEN** rin.trades unlinks the profile rin.t, kaede.k links it, and a visitor opens rin.trades's old list at `/@rin.t/list/spares`
- **THEN** the URL becomes the list's plain address, and the page names rin.trades and not rin.t

#### Scenario: Public API
- **WHEN** a client requests `GET /api/v1/lists/{slug}` for that list
- **THEN** its `profile`, `profileAddress` and `profileSlug` are null
