## Why

Every objekt card downloads one 583×900 thumbnail (about 54 KB) whatever its size on screen. A
three-column phone grid draws cards about 130 CSS px wide and a seven-column desktop grid about
175 to 275, so most cards fetch two to four times the pixels they show. Lighthouse flags it
("This image file is larger than it needs to be"), and on the home page the oversized lead
thumbnails sit on the LCP path.

## What Changes

- The worker writes each collection's thumbnail at three widths, 300, 420 and 583 px, under a
  key layout that names the width (`thumbnail/<slug>-<ts>-583w.webp` and its two siblings).
  `processed_thumbnail_image` keeps pointing at the 583 px file, so the API, `/api/v1` and
  every consumer that reads the field see one URL as before.
- One pure helper in `@repo/lib` recognises that layout and returns the sibling URLs. Old
  layout URLs and Cosmo URLs give none, so a row not yet backfilled draws as it does today.
- `ObjektArtwork` serves `srcSet` and a `sizes` derived from the grid's column count. The
  home page's lead-image preloads carry the same `imageSrcSet` and `imageSizes`, so the
  browser fetches each lead card once.
- Small displays (the select bar, notification and chat thumbnails, list rows, the hover
  card) take the 300 px file directly.
- A dry-run-by-default script backfills the 16,652 existing collections from their current
  processed thumbnail (no Cosmo fetch), moving each row to the new layout.
- The orphan sweeper and the job's superseded-object cleanup learn the sibling keys.

No database migration, no API or schema change, and no new field in the collection list:
adding a second URL there would grow the home page's critical `/api/v1/collections` fetch by
about 82 KiB compressed (15%).

## Capabilities

### New Capabilities

- `objekt-thumbnails`: the thumbnail sizes the worker produces for each collection, how a
  consumer finds them from the stored URL, and which size each web surface asks for.

### Modified Capabilities

None. The objekt browser's grid, columns and drawer behave as specified; only the bytes behind
each card change.

## Non-goals

- The front and back images (the drawer, the flip, share images) stay one size.
- No Cloudflare Image Transformations or other on-the-fly resizing.
- No AVIF, no change to WebP quality, no change to the 583 px source size.
- Open Graph images (`live/$id`, Trade share previews) keep the 583 px URL.
- The render-blocking stylesheet and font chains Lighthouse also reports are out of scope.

Routes covered: `/` (the home grid and its lead preloads) and every route that draws an objekt
card or thumbnail through `ObjektArtwork` or the small-thumbnail sites: profiles
(`/@{nickname}`), lists, Trade, chat, notifications, Live and Activity.

## Impact

- `apps/worker`: `job/process-collection-images.ts`, a new `script/backfill-thumbnail-sizes.ts`,
  `script/cleanup-orphaned-collection-images.ts`, `lib/s3.ts` helpers.
- `packages/lib`: a new pure `thumbnail-sizes.ts` with its test.
- `apps/web`: `features/objekt/objekt-artwork.tsx`, `objekt-grid.tsx`, `card-grid.tsx`, the home
  route's `head`, and the small-thumbnail sites.
- R2: about 33,000 new objects (two per collection, roughly 45 KB together) and one new URL per
  collection, so each thumbnail misses the edge cache once after the backfill.
- Running the backfill writes to production storage and the indexer database, and needs the
  user's approval at that point.
