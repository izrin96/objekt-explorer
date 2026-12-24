# Spec Delta

## ADDED Requirements

### Requirement: Holders in a shared cache

A 200 response of `GET /api/v1/collections/{collectionSlug}/holders` to a request without a cookie SHALL allow a shared cache to keep it and to answer from it without asking the site. A browser SHALL be told to confirm its copy before each use. The response SHALL NOT set a cookie or vary by `Cookie`. The API reference SHALL say how old the figures can be.

#### Scenario: Answered by the CDN

- **WHEN** the CDN holds a page and a client without cookies requests the same page before the collection's refresh time
- **THEN** the CDN answers with the page it holds, and the request does not reach the site

#### Scenario: After the refresh time

- **WHEN** a holder receives another copy more than a minute before the collection's refresh time, and a client requests the page after that time
- **THEN** the page counts that copy

### Requirement: One refresh time per collection

Every collection SHALL have a refresh time once every 90 minutes, and a shared cache SHALL be told to keep each of its holders pages until the next one. All pages of a collection then expire together, and different collections expire at different times.

#### Scenario: Two pages of one collection

- **WHEN** a client without cookies requests a collection's first page, and its second page 40 minutes later, with no refresh time in between
- **THEN** both responses tell a shared cache to keep them until the same moment, no more than 90 minutes after the first request

#### Scenario: Two collections

- **WHEN** a client without cookies requests the first page of many collections in the same minute
- **THEN** the moments at which a shared cache lets go of them are spread over the 90 minutes

### Requirement: Holders answers that are not stored

A response of `GET /api/v1/collections/{collectionSlug}/holders` SHALL tell every cache not to store it when the request carries a cookie or when its status is not 200. A request with a cookie SHALL be answered by the site, not from a shared copy.

#### Scenario: Signed-in caller

- **WHEN** the CDN holds a collection's first page, and a signed-in caller whose linked address holds copies of it requests that page with their session cookie
- **THEN** they get their own rows marked as theirs, and no shared cache stores that answer

#### Scenario: Signed-out caller after a signed-in one

- **WHEN** a signed-in caller requests a page the CDN does not hold, and a client without cookies then requests the same page
- **THEN** the client's answer marks no row as the viewer's

#### Scenario: Invalid input

- **WHEN** a client requests a holders page with `limit=500` twice
- **THEN** both get 400 from the site, each marked not to be stored
