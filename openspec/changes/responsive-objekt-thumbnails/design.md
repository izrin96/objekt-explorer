# Design

## Context

- `process-collection-images` (worker, every 10 minutes under `safeRun`) fetches Cosmo's 2x
  front image and resizes it to 900 px high (583×900, WebP q80). It uploads it as
  `collection-images/thumbnail/<slug>-<ts>.webp` and stores the URL in the indexer's
  `collection.processed_thumbnail_image`. `overrideCollection` (`@repo/lib/server/objekt`)
  turns that into `thumbnailImage`, which is all any consumer sees.
- All 16,652 production collections are processed (read-only count, 2026-11-10).
- `/api/v1/collections` carries every collection, about 10.9 MB raw and 575 KB gzip. The home
  page preloads it as its critical fetch, and the web serves it from memory.
- `media.objekt.top` is R2 behind Cloudflare. Objects are `immutable` and cached at the edge.
  Image Transformations is off.
- `ObjektArtwork` draws every card image with a plain `src`. `ObjektGrid` gets
  `columns: number | "viewport"`. `"viewport"` is 3 / 5 / 7 columns set by CSS at `md` and
  `lg`, so the server draws it too. Panel grids (`card-grid.tsx`) measure their width and use
  112 px cells.
- The home route's `head` preloads the first three lead thumbnails by `href`.

## Goals / Non-Goals

**Goals:** cut each card's download to the width it shows without changing any API shape or
growing the collection list, and keep every not-yet-backfilled row drawing as it does today.

**Non-Goals:** resizing front or back images. An automatic backfill inside the cron job.

## Decisions

### 1. Derive the small URLs from the stored one; add no column

New thumbnails are written as `thumbnail/<slug>-<ts>-583w.webp`, `-420w.webp` and `-300w.webp`.
`processed_thumbnail_image` keeps naming the 583w file. A pure module,
`@repo/lib/thumbnail-sizes.ts` (shared, no server imports), owns the rule:

- `thumbnailSizes(url)` returns `{ 300, 420, 583 }` URLs, or `null` when `url` doesn't end in
  `/collection-images/thumbnail/<name>-583w.webp`.
- `thumbnailKeys(key)` gives the sibling keys for the worker's deletes and the orphan
  sweeper.

The rule matches on the path only, not the host, so it is free of `S3_PUBLIC_URL` and
behaves the same in the browser.

**Alternative: a nullable `processed_thumbnail_small_image` column sent as a new API field.**
Rejected. Measured on the live collection list, one more URL per row adds 82 KiB gzip (+15%)
to the home page's critical fetch. It also needs a hand-written indexer migration, a schema
field that stays optional for open tabs and cached copies, and an `/api/v1` shape change.
Deriving costs nothing on the wire, and the `-583w` marker tells a backfilled row from an old
one, so a missing variant is never guessed.

### 2. Widths 300, 420 and 583

| Slot | CSS px | DPR | Needs | Gets |
| --- | --- | --- | --- | --- |
| Phone, 3 columns | ~130 | 2 | 260 | 300 |
| Phone, 3 columns | ~130 | 3 | 390 | 420 |
| Desktop, 7 columns, 1350 px | ~190 | 1 | 190 | 300 |
| Desktop, 7 columns, 1350 px | ~190 | 2 | 380 | 420 |
| Lighthouse's 275 px slot | 275 | 1 | 275 | 300 |
| Hover card `w-36` | 144 | 2 | 288 | 300 |

The 420 step is what serves three-times-density phones, the largest mobile audience. Without
it they would take 583. A 200 px step saves little over 300 and adds 16,652 more objects. At
q80 the three files are about 15, 27 and 54 KB.

### 3. `sizes` comes from the grid's column value, through context

`ObjektGrid` already receives `columns`. It provides a `sizes` string through a small context
that `ObjektArtwork` reads. A pure `cardSizes(columns)` (`features/objekt/card-sizes.ts`,
tested) builds it:

- `"viewport"` → `(min-width: 1024px) calc(100vw / 7), (min-width: 768px) calc(100vw / 5), calc(100vw / 3)`
- a number `n` → `calc(100vw / n)`

It uses `100vw`, not the 1536 px content cap. The Wide setting lifts the cap, and no media
query can see that, so the hint may overestimate on screens wider than 1536 px but never
underestimates (no blur). Server and client compute the same string from the same `columns`
value, which the store seeds the same way on both. Panel grids provide `112px` scaled by
their measured column width, falling back to `112px` before measurement. With no grid
context, `ObjektArtwork` sends `sizes="300px"`, which suits the single-card surfaces it serves.

`ObjektArtwork` is an existing component, and it gains the behaviour. No new image component.

### 4. Lead preloads mirror the image

The home `head` builds its preload links from the same `thumbnailSizes` and `cardSizes("viewport")`
as the cards it preloads, emitting `imageSrcSet` and `imageSizes`, and drops `href` when a
srcset exists (as React does for `preload` with `imageSrcSet`). The first apply step checks
that the local head helper passes those attributes through to the SSR'd `<link>`.

### 5. Small sites take the 300w file directly

The select bar, notification row lead, chat composer attachment, list rows and hover card
draw at 160 CSS px or less. They use `thumbnailSizes(url)?.[300] ?? url` rather than a
`srcset`, because their size never changes. The hover card's comment ("the row already
loaded it") is reworded: the grid may now hold the 420 file, and 300 is still sharp at
`w-36`. Open Graph and Live keep `thumbnailImage`.

### 6. Backfill is a script, never the cron

The job's selection query stays as it is. Adding "not in the new layout" to it would make the
first tick after deploy reprocess every row from Cosmo, with three fetches each and new front
and back keys for every collection. `script/backfill-thumbnail-sizes.ts` instead:

1. Reads rows whose `processed_thumbnail_image` is set and `thumbnailSizes` gives `null`.
2. Fetches that 583 px file from the media origin, uploads it unchanged as `-583w`, and
   encodes `-420w` and `-300w` from it, five rows at a time.
3. Runs `UPDATE … SET processed_thumbnail_image = new WHERE slug = $1 AND processed_thumbnail_image = old`.
   On zero rows (the job got there first) it deletes its three uploads.
4. After commit, deletes the old key.
5. Bumps `collection:modified-at` once if any row moved.

It is a dry run until `APPLY=1`, prints counts, and logs per-row failures without stopping.
Re-encoding from the 583 px WebP (not Cosmo's original) is a second lossy pass. At these
downscales it is not visible, and it avoids 16,652 Cosmo fetches.

### 7. The job writes all three and cleans all three

`processOne` encodes the three widths from the 2x buffer it already fetched, pushes every key
to `uploaded` (so a failure rolls all of them back), and stores the 583w URL. Its
superseded-object delete expands each old thumbnail key through `thumbnailKeys`, so an old
layout key deletes one object and a new one deletes three. `cleanup-orphaned-collection-images`
adds `thumbnailKeys` of every stored thumbnail to `activeKeys`.

## Risks / Trade-offs

- [A srcset candidate that 404s shows a broken image, with no fallback] → The row only names a
  `-583w` file after all three uploads succeed, both in the job and in the script. The sweeper
  learns the siblings in the same deploy, before any backfill runs.
- [The orphan sweeper from before this change deletes the siblings] → Ship the sweeper change
  with the job change, and run the backfill only after that deploy. The sweeper runs by hand.
- [Every thumbnail URL changes once] → One edge miss per collection, spread over the
  backfill's run. Clients holding the old URL keep working until the old object's delete. A
  cached collection list from before the run can still name a deleted file, so the run
  bumps `collection:modified-at` at the end, and the list's 304 check then refetches.
- [A tab built before the deploy] → It ignores the variants and draws the 583w URL through
  `src`, which exists.
- [`sizes` overestimates under Wide on very wide screens] → At worst a card gets the next size
  up. That is never worse than today.

## Migration Plan

1. Deploy the `@repo/lib` helper, the worker job, the sweeper and the web together. New
   collections get three files, and existing ones draw as before.
2. With the user's approval, run the backfill dry, then with `APPLY=1`, against production.
3. Verify on the live site: a phone-profile load fetches 300/420 files, and each lead card is
   fetched once.

Rollback: the web change alone can be reverted, and the `-583w` URLs still draw through `src`.
Reverting the worker leaves stored `-583w` URLs valid. Its old superseded delete would then
miss the two siblings of a reprocessed row, leaving orphans. Don't run the old sweeper after
a backfill: it would delete every sibling the web still asks for.
