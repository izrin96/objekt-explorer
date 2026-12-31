# Proposal

## Why

Every objekt thumbnail is one file, 583 px wide and 900 high, whatever its size on screen. A card on the home page is 112 px wide on a phone and 175 px on a 1350 px desktop; a tile on Trade is 40 px. So the first screen of the home page downloads 0.7 MB of cards on a phone and 2.3 MB on that desktop, and one screen of `/trade` on desktop 4.1 MB, most of it pixels nobody sees (measured 2026-12-30, design.md).

## What Changes

- The worker also writes each thumbnail 160, 320 and 420 px wide, beside the file it writes today and named after it: `<name>.webp` gets `<name>-160w.webp`, `<name>-320w.webp` and `<name>-420w.webp`.
- The stored URL does not change. No row, API field or migration changes, and no file that exists today is moved or deleted.
- Cards and tiles offer the browser all four files. A lazy one says `sizes="auto"`, so the browser picks by the width the picture really has: any grid, any column count, the Wide setting, a 40 px tile. Older browsers get one written width.
- The home page's first cards say their width in words, since `auto` works only on lazy images. The route's own preload links go: React already sends the same ones.
- A script makes the three files for the 17,939 collections that exist. It runs after the worker's part is live and before the web's part is merged, and it also proves that no file is missing.
- The image job's clean-up and the orphan sweeper learn the three names.

What it saves, in cards on the first screen:

| Page | Today | After |
| --- | --- | --- |
| Home, phone 390 px, density 2 | 728 KB | 252 KB |
| Home, phone 390 px, density 3 | 728 KB | 405 KB |
| Home, desktop 1350 px, density 1 | 2,301 KB | 775 KB |
| Trade, desktop 1350 px, density 1 | 4,064 KB | 493 KB |

It covers `/`, `/trade` and every other route that draws an objekt thumbnail: profiles, lists, Market, offers, chat, notifications, Activity and the staff collection table.

## Capabilities

### New Capabilities

- `objekt-thumbnails`: the widths each thumbnail exists in, how the small ones are found from the stored URL, and which one a surface downloads.

### Modified Capabilities

None.

## Non-goals

- The front and back images (the drawer, the flip) stay one size.
- Share images keep drawing from the 583 px file. `/live` shows Cosmo's own pictures, not thumbnails.
- No resizing at the CDN, no AVIF, no change of quality.
- The delete of a replaced thumbnail right after its row changes stays as it is.

## Impact

- `packages/lib`: one new pure module with a test.
- `apps/worker`: the image job, the sweeper, `lib/s3.ts` and one new script.
- `apps/web`: one new helper, `objekt-artwork.tsx`, five places that draw a thumbnail themselves, four grids and the home route's `head`.
- Storage: 53,817 new files, about 0.95 GB.
- It ships in two merges with the script between them. The script writes to production storage and needs the owner's yes at that moment. It writes to no database.
