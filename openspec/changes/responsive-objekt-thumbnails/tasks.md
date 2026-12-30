# Tasks

## 1. Shared size rule

- [ ] 1.1 Add `packages/lib/src/thumbnail-sizes.ts` with `thumbnailSizes(url)` and `thumbnailKeys(key)` (design §1), exported like the package's other shared modules. Add `thumbnail-sizes.test.ts` covering:
  - a `-583w` URL on any host
  - an old-layout URL, a Cosmo URL and `""`, each giving `null`
  - a slug containing `-583w`-like text earlier in the name
  - an old key expanding to itself and a new key to three
  
  Verify: `bun test` passes in `packages/lib`, and lint, typecheck and build pass for `@repo/lib`.

## 2. Worker writes and cleans three widths

- [ ] 2.1 In `job/process-collection-images.ts`, name the thumbnail keys with `-583w`, `-420w` and `-300w`, and encode the three from the 2x buffer (900 px high, then width 420 and 300 keeping aspect, q80). Push every key to `uploaded`, store the 583w URL, and expand superseded thumbnail keys through `thumbnailKeys`. Verify:
  - lint, typecheck and build pass for `worker`
  - a local run against the read-only indexer stops at the first write, so the job can't be run end to end locally. Instead, unit-test the pure key naming if it lives in `src/lib/`, and record the upload path as "read-only verified".
- [ ] 2.2 In `script/cleanup-orphaned-collection-images.ts`, add `thumbnailKeys` of each stored thumbnail to `activeKeys`. Verify: lint, typecheck and build pass for `worker`, and reading the script shows a `-583w` row protects its two siblings.
- [ ] 2.3 Add `script/backfill-thumbnail-sizes.ts` per design §6: a dry run unless `APPLY=1`, five rows at a time, compare-and-set update, deleting its own uploads on a lost race, deleting the old key after commit, and one `collection:modified-at` bump. Verify:
  - lint, typecheck and build pass for `worker`
  - a dry run against production with `PGOPTIONS='-c default_transaction_read_only=on'` prints the count of rows to move (about 16,652) and writes nothing. Running it needs the user's approval.

## 3. Web serves the sizes

- [ ] 3.1 Add `features/objekt/card-sizes.ts` (`cardSizes(columns)`, design §3) beside `card-sizes.test.ts` covering `"viewport"`, 1, 3 and 12 columns. Verify: `bun test` passes and lint and typecheck pass for `web`.
- [ ] 3.2 Provide the `sizes` string from `ObjektGrid` and the panel grids in `card-grid.tsx` through a context. Make `ObjektArtwork` render `srcSet` and `sizes` when `thumbnailSizes` gives sizes for a thumbnail image, defaulting to `300px` with no context, and keep `src` as the 583w URL. Verify:
  - lint, typecheck and build pass for `web`
  - on the dev server, the SSR HTML of `/` has the same `sizes` as the hydrated DOM, with no hydration warning in the console
- [ ] 3.3 Make the home route's lead preloads carry `imageSrcSet` and `imageSizes` from the same helpers. First confirm the head helper emits both attributes into the SSR `<link>`. Verify:
  - lint, typecheck and build pass for `web`
  - `curl` of `/` on the dev server shows the attributes
- [ ] 3.4 Point the small sites at the 300w file (`thumbnailSizes(url)?.[300] ?? url`): select bar, notification row lead, chat composer attachment, list rows and hover card. Reword the hover card's comment. Leave `live/$id` and share images on `thumbnailImage`. Verify: lint, typecheck and build pass for `web`.

## 4. Verify end to end

- [ ] 4.1 Build the web locally, run it with production's read-only data, and load `/` in the automation Chrome (browser-use, own tab, isolated context, slow 4G and CPU ×4) at 390×844 DPR 2, 390×844 DPR 3 and 1350×940 DPR 1. Until the backfill runs, every card should still load the 583 px file through `src`. Record this as the pre-backfill check. Repeat once on production after the user approves and runs the backfill. Verify:
  - each card's `currentSrc` is the width design §2 predicts
  - each lead thumbnail appears once in resource timing

## 5. Docs

- [ ] 5.1 Update `apps/worker/AGENTS.md` with a "Collection images" section covering:
  - the three widths and the `-583w` naming
  - the sibling rule the sweeper and the job's deletes follow
  - the backfill script, which is a dry run until `APPLY=1`
  - never adding "not in the new layout" to the job's selection
  
  Update `apps/web/AGENTS.md` (UI kit or Look) with how `ObjektArtwork` picks `sizes` from its grid and how small sites use the 300w file. Root and `packages/lib` conventions are unchanged, so state that. Verify: both files read correctly, and `bun run lint` and `bun run typecheck` pass at the root.

## Workflow follow-up

- With the user's approval: run the backfill dry against production, then with `APPLY=1`, then repeat task 4.1 on objekt.top.
- Archive with `/opsx:archive` once shipped and verified.
