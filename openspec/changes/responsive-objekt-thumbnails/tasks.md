# Tasks

Each task ends with lint, typecheck and build passing for the packages it touches (`packages/lib` has no build). No `git stash`. Nothing here writes to production: those steps are in design.md, Migration Plan, and need the owner's yes at that moment.

Tasks 1 and 2 are the first merge, 3 and 4 the second. Between them the script runs on production.

## 1. The rule and the worker

- [x] 1.1 Add `packages/lib/src/thumbnail-sizes.ts` with `THUMBNAIL_WIDTHS`, `thumbnailFile` and `thumbnailSrcSet` (design §1). Verify: `bun test` in `packages/lib` covers a stored URL on any host, a storage key, a Cosmo URL, a URL in `front/`, `""` and `undefined`, and a slug with `-160w` in it.

  Result: 11 tests pass, one for each case named.
- [x] 1.2 In `job/process-collection-images.ts`, encode and upload the three widths from the 2x image, add their keys to `uploaded`, and delete them with a replaced thumbnail (design §6). Verify: run the job through `src/index.ts`, the other jobs mocked, on a throwaway indexer database with one row, a throwaway local Redis and S3 server, and source pictures served locally.
  - The row names the plain file, and all four files exist.
  - After a change of `front_image`, only the four new files are left.
  - With the upload of one width made to fail, the row is unchanged and none of the new files is left.
  - Result, 2026-12-31, on a throwaway S3 server (RustFS), database and Redis database: all three hold. In the failed run the 320 px upload was refused while the front image took 1.5 s more; that late file was removed too.
- [x] 1.3 In `script/cleanup-orphaned-collection-images.ts`, add the three names of each stored thumbnail to `activeKeys`, through a pure function in `lib/orphan-cleanup.ts`. Verify: its test shows that the three are kept, and that the three of a thumbnail no row names are swept.

  Result: the test passes. The sweeper itself, run on the throwaway server with 2,130 files (more than one page), listed and deleted the 2,104 that no row names, a thumbnail with its three among them, and kept the other 26.

## 2. The script

- [x] 2.1 Add `script/backfill-thumbnail-sizes.ts` and its pure part in `lib/` (design §7). Move the listing loop of the sweeper to `lib/s3.ts`, so both use one. Verify: the test covers nothing missing, one width missing, a Cosmo URL and an empty row. On the throwaway database and S3 server of 1.2 with five rows:
  - Without `APPLY` it prints 15 missing and uploads nothing.
  - Stopped halfway and run again, it uploads only the rest, then prints 0 and exits 0.
  - A row whose file is gone is logged, the others are done, and it exits 1.
  - Result, on the same server: all three hold. Killed after 6 of 9 uploads, it made the other 3 on the next run. It sent no delete and uploaded no file that was already there. `LIMIT=2` stopped after 2 collections.
- [x] 2.2 Add "Collection images" to `apps/worker/AGENTS.md`: every stored thumbnail has its three small files, uploaded before the row changes; run the script without `APPLY` to check; the worker is rolled back only after the web. Verify: `bun run check` passes at the root.

  Result: `bun run check` passes at the root.

## 3. The web

The browser checks need the small files on `media.objekt.top`, so they wait until the script prints 0. Before that a card on a dev server shows a broken picture.

- [ ] 3.1 Add `features/objekt/thumbnail-props.ts` with the string of design §3. Verify: `bun test` covers a lazy and a first card, a Cosmo URL (no `srcSet`, no `sizes`) and `undefined`.
- [ ] 3.2 Use it in `ObjektArtwork` and the five places of design §5. Verify on the dev server in the automation Chrome, own context: `currentSrc` of the images on `/`, `/trade`, a list with sets and rules, the notification panel and a chat matches the table below.

  | Drawn | 390 px, density 2 | 390 px, density 3 | 1350 px, density 1 |
  | --- | --- | --- | --- |
  | Grid card | 320 | 420 | 320 |
  | Tile up to 48 px | 160 | 160 | 160 |

- [ ] 3.3 Delete the home route's own image preload links, and `priority` from the home, profile, list and Market grids and the hover card (design §4). Verify at the three screens above:
  - `curl` of `/` shows exactly three image preloads, each with `imageSrcSet` and `imageSizes`.
  - Resource timing has one file for each first card.
  - The console has no hydration warning.
- [ ] 3.4 Check own settings: 2 and 5 columns on the phone, 4 and 12 on the desktop, Wide at 2560 px. Verify: each card's file is the smallest at least as wide as the card times the density.

## 4. Docs and share images

- [ ] 4.1 Add to `apps/web/AGENTS.md`: a thumbnail is drawn with `thumbnailProps`; an eager one can't use `auto`; no `min()` in `sizes`, since Safari 18 skips it. State that no other `AGENTS.md` changes. Verify: `bun run check` passes at the root, and `apps/web/src/lib/server/og/load-card.ts` has no diff.
