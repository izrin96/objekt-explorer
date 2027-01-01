# objekt-thumbnails Specification

## Purpose

The widths every objekt thumbnail exists in, how the small files are found from the one stored URL, and which file a surface downloads, so that a card never fetches far more pixels than it shows.

## Requirements

### Requirement: Every stored thumbnail has three smaller files

For each collection with a processed thumbnail, the worker SHALL store the same picture as WebP at 160, 320 and 420 px wide beside it, in the same shape. All files SHALL exist before the collection names the thumbnail. An attempt that fails SHALL leave the collection as it was and remove the files it uploaded. When a thumbnail is replaced, its smaller files SHALL be removed with it.

#### Scenario: New collection

- **WHEN** a collection's images are processed for the first time
- **THEN** its thumbnail and the 160, 320 and 420 px files all answer 200 as `image/webp`

#### Scenario: Replaced front image

- **WHEN** a collection's front image changes and it is processed again
- **THEN** the collection names the new thumbnail, whose three smaller files exist, and the old thumbnail and its three smaller files are removed

#### Scenario: One upload fails

- **WHEN** one of the files can't be uploaded
- **THEN** the collection keeps the thumbnail it had, and the next run tries again

### Requirement: Smaller files are found by name, never stored or sent

The name of a smaller file SHALL follow from the thumbnail's URL by one shared rule. The stored URL SHALL stay the 583 px file. The collection list, `/api/v1` and every other answer SHALL keep their fields. A URL that is not a processed thumbnail, such as Cosmo's, SHALL have no smaller files, and its picture SHALL be drawn from that URL alone.

#### Scenario: Not processed yet

- **WHEN** a new collection still has Cosmo's thumbnail
- **THEN** its card shows that picture and asks for no smaller file

#### Scenario: API unchanged

- **WHEN** `/api/v1/collections` is read after the change
- **THEN** each collection has the same fields, and `thumbnailImage` is the same URL as before

### Requirement: A thumbnail downloads the size it is drawn at

Wherever the site draws an objekt thumbnail, the browser SHALL be offered all four files and the width the picture is drawn at, whatever the grid, the person's column count, the Wide setting or the tile. A browser that can't use the drawn width SHALL be told the card width of the default grid. The server and the browser's first render SHALL say the same.

#### Scenario: Phone at default columns

- **WHEN** `/` opens on a 390 px wide phone
- **THEN** each card downloads the 320 px file at density 2, and the 420 px file at density 3

#### Scenario: Desktop at default columns

- **WHEN** `/` opens in a 1350 px wide window at density 1
- **THEN** each card downloads the 320 px file

#### Scenario: Own column count

- **WHEN** someone with 2 columns opens `/` on a 390 px wide phone at density 3, in a browser that uses the drawn width
- **THEN** each card in the grid downloads the 583 px file

#### Scenario: Small tile

- **WHEN** a 40 px wide tile is drawn on `/trade`, on a set or on a rule
- **THEN** it downloads the 160 px file, in a browser that uses the drawn width

#### Scenario: Older browser

- **WHEN** a browser without support for the drawn width opens `/` at the default columns
- **THEN** each card downloads the same file as in a newer browser

### Requirement: The first cards are fetched early and once

The home page's document SHALL ask for its first three cards ahead of the page, with the same files and width as the cards themselves. At the default columns, neither the early request nor the change from the placeholder grid to the real one SHALL download a second size.

#### Scenario: Home page load

- **WHEN** `/` opens at the default columns
- **THEN** one size of each of the first three thumbnails is downloaded, the one its card shows

### Requirement: Share images keep the full thumbnail

A share image SHALL be drawn from the 583 px file.

#### Scenario: Share image of an objekt

- **WHEN** the share image of an objekt is made
- **THEN** its artwork comes from the collection's thumbnail URL, not from a smaller file

### Requirement: Missing smaller files can be made and counted

A maintenance script SHALL make the smaller files that are missing, from the collection's own 583 px file and not from Cosmo. It SHALL only report until told to apply. It SHALL change no collection, and replace and delete no file, so that it can stop at any point and be run again.

#### Scenario: Report

- **WHEN** the script runs without being told to apply
- **THEN** it prints how many smaller files are missing at each width, and uploads nothing

#### Scenario: Stopped halfway

- **WHEN** the script is stopped and run again
- **THEN** it makes only the files that are still missing

#### Scenario: Nothing missing

- **WHEN** every stored thumbnail has its three smaller files
- **THEN** the script reports 0

### Requirement: Smaller files are never swept as orphans

The orphan sweeper SHALL count the three smaller files of every stored thumbnail as in use, and those of a thumbnail no collection names as orphans.

#### Scenario: Sweep

- **WHEN** the sweeper runs
- **THEN** it lists no smaller file of a stored thumbnail
