## Purpose

The thumbnail sizes kept for every collection, how a consumer finds each size from the one
stored thumbnail URL, and which size each web surface downloads, so a card never fetches far
more pixels than it shows.

## ADDED Requirements

### Requirement: Each processed thumbnail exists at three widths

When the worker processes a collection's images, it SHALL store the thumbnail as WebP at
300, 420 and 583 px wide, each with the source's aspect ratio, before the collection row
points at any of them. The row's thumbnail URL SHALL name the 583 px file, and the two
smaller files SHALL sit at URLs derived from it. A processing attempt that fails SHALL
leave no file that the row does not reach, directly or by derivation.

#### Scenario: New collection

- **WHEN** a collection is processed for the first time
- **THEN** its thumbnail URL names a 583 px wide file, and the 300 px and 420 px URLs derived from it both answer 200 with `image/webp`

#### Scenario: Reprocessed collection

- **WHEN** a collection's front image changes and it is processed again
- **THEN** the row names the new 583 px file, and the previous thumbnail's three files are deleted after the row update commits

### Requirement: Sizes are derived, never stored or sent

The smaller sizes SHALL be derived from the thumbnail URL by one shared rule. The rule SHALL
give sizes only for a URL in the three-width layout under the media origin. Any other URL (a
thumbnail stored before the layout, a Cosmo URL, an empty string) SHALL give none, and its
consumer SHALL use that URL alone. The collection list, `/api/v1` and every other API output
SHALL carry the thumbnail URL as they do today, with no new field.

#### Scenario: Row not yet backfilled

- **WHEN** a collection's thumbnail URL is in the layout from before this change
- **THEN** its card draws that URL alone, with no `srcset`, exactly as before

#### Scenario: API shape unchanged

- **WHEN** `/api/v1/collections` is read after the change ships
- **THEN** each collection has the same fields as before, and `thumbnailImage` names the 583 px file for a processed collection

### Requirement: Cards ask for the size they draw

An objekt card with a three-width thumbnail SHALL offer all three widths to the browser with a
`sizes` hint matching the width its grid gives it: a third, a fifth or a seventh of the
viewport at the default columns, and the viewport divided by the user's count after they
pick one. A grid whose cells are sized by measurement (a sheet or dialog grid) SHALL hint its
own cell width. The server and the client's first render SHALL produce the same `sizes`.

#### Scenario: Phone at default columns

- **WHEN** a 390 px wide phone at device pixel ratio 2 opens `/`
- **THEN** each grid card downloads the 300 px file, not the 583 px one

#### Scenario: Desktop at default columns

- **WHEN** a 1350 px wide window at device pixel ratio 1 opens `/`
- **THEN** each grid card downloads the 300 px file

#### Scenario: High-density phone

- **WHEN** a 390 px wide phone at device pixel ratio 3 opens `/`
- **THEN** each grid card downloads the 420 px file

### Requirement: Lead images are fetched once

When the home page preloads its first cards' thumbnails, each preload SHALL carry the same
candidate list and `sizes` as the card's image, so the browser downloads one file per lead
card.

#### Scenario: Throttled home load

- **WHEN** `/` loads on a throttled phone profile
- **THEN** each preloaded lead thumbnail is requested exactly once, and at the width the card's image selects

### Requirement: Small thumbnails use the smallest size

A thumbnail drawn at 160 CSS px wide or less (the selection bar, notification and chat
thumbnails, list rows, the objekt hover card) SHALL use the 300 px file when the thumbnail
has one, and the stored URL otherwise.

#### Scenario: Hover card

- **WHEN** the objekt hover card opens on a backfilled collection
- **THEN** it draws the 300 px file

### Requirement: Existing collections can be backfilled without Cosmo

A maintenance script SHALL move every collection whose thumbnail is not in the three-width
layout into it, reading the current processed thumbnail from the media origin rather than
from Cosmo. It SHALL be a dry run that reports the rows it would change until run with
`APPLY=1`.

#### Scenario: Dry run

- **WHEN** the script runs without `APPLY=1`
- **THEN** it prints how many collections it would move and uploads, writes and deletes nothing

### Requirement: The backfill never breaks a stored thumbnail

With `APPLY=1`, each row SHALL change only after all three files exist, and its old thumbnail
file SHALL be deleted only after the row update commits. A row whose thumbnail changed
between the read and the write SHALL be left as the other writer set it. The run SHALL bump
the collection list's modified time once at the end.

#### Scenario: Concurrent reprocess

- **WHEN** the image job reprocesses a collection while the script is moving it
- **THEN** the row keeps the job's URL, and the script deletes the files it uploaded for that row

### Requirement: Sibling files are never swept as orphans

The orphan sweeper SHALL count the derived 300 px and 420 px files of every stored thumbnail
as in use.

#### Scenario: Sweep after backfill

- **WHEN** the orphan sweeper runs after the backfill
- **THEN** it reports no 300 px or 420 px file of a stored thumbnail as orphaned
