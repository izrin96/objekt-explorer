# Design

## Context

See proposal.md for why. What the code, the data and the browsers do today. **Measured** was tried or counted, on 2026-12-30 and 31 UTC; **read** is in the code; **assumed** is neither.

| Fact | Sure |
| --- | --- |
| The image job writes one thumbnail per collection, `collection-images/thumbnail/<slug>-<ms>.webp`, at most 900 px high, WebP quality 80. It uploads every file before the row names one. | Read, `job/process-collection-images.ts` |
| That job is the only writer of `processed_thumbnail_image`. | Read |
| All 17,939 collections name a file on `media.objekt.top` with that name pattern. | Measured, public list |
| In a sample of 44 the files are 583 (9) or 582 (35) px wide, 900 high, and 52 KB on average. | Measured |
| `thumbnailImage` is that URL, or Cosmo's when the row has none yet. Nothing else reads it but the web, the share images and the callers of `/api/v1`. | Read |
| The web's list of collections is 11.95 MB, 650 KB as gzip and 471 KB as Brotli. One more URL per row adds 85 KB (13%) or 74 KB (16%). | Measured, by rebuilding it from the public list |
| Files are `immutable` for a year and cached at the edge. | Measured |
| React already sends a preload link for an eager image with high priority, with its `srcSet` and `sizes`. So the home page sends two links for each of its three first cards: React's and the route's own. | Measured on the live HTML; read in react-dom 19.3.1 |
| A push to `main` builds the web image, and any restart of the web can start it. The worker and the web are deployed apart, by hand. | Read, the owner's notes |
| A worker build has only `dist/index.js`, so scripts run from a checkout. | Read, `Dockerfile` |

### How wide thumbnails are drawn

| Where | 390 px screen | 1350 px screen | Sure |
| --- | --- | --- | --- |
| Grids at the default 3, 5 or 7 columns (home, profile, list, Market) | 112 | 175 | Measured on the live home page |
| The same with 2 or 5 columns on the phone, 4 or 12 on the desktop | 169 / 65 | 316 / 102 | Measured |
| The same on a 2560 px screen, without and with Wide | | 203 / 348 | Measured |
| Tiles on a post, set tiles (`set-face.tsx`), rule tiles (`rule-face.tsx`) | 40 | 40 | Measured on `/trade`; the last two read |
| Grids in a sheet or dialog (`useCardColumns`) | about 105 to 120 | about 105 to 145 | Read: at least 3 columns, one per 112 px |
| Tiles in a popover (6 columns) | about 37 | about 37 | Read |
| Composer preview and the offer builder's grids | 56 to 85 | 56 to 85 | Read |
| Offers and trades: card, list row, next step, chosen objekt | 24, 32 to 36, 44, 96 | same | Read |
| Chat: conversation, attachment, objekt message | 28, 28, 80 | same | Read |
| Notifications, list rows, select bar, activity name, staff table | 28, 28, 18, 18, 48 | 28, 36, 18, 18, 48 | Read |
| Hover card, switched off in the code | 132 | 132 | Read |

Today each of them downloads the 583 px file.

### What a browser does with `sizes="auto"`

Tried on a throwaway page: the home grid's CSS, sent by React 19.3.1, hydrated, then replaced by a client-rendered grid, with a server that logs every request.

| Browser | Result |
| --- | --- |
| Chrome 159 | Uses the drawn width, before the file loads. Checked at 13 screens from 360 to 2560 px and density 1 to 3 |
| WebKit 27.2, Playwright's build | The same, at 390 px density 2 and 3 and 1350 px density 1 and 2 |
| Firefox 150 | The same, at 1350 px density 1 and 2. Its window does not go under 500 px |
| WebKit of Safari 18.6, no `auto` | Skips `auto` and uses the next entry. Skips an entry with `min()` too, so the string has none |

- All of them take the smallest file that is at least the drawn width times the density.
- An eager image ignores `auto`.
- When a client-rendered image has a fallback that picks another file than `auto` does, Firefox sometimes downloads both: 26 of 37 images in one run, none in the next. With a fallback that matches the grid it did so in none of 11 runs.
- WebKit asks twice for a preloaded first card. It does that with today's plain `src` as well.

Not tried: the Safari app itself, a real phone, Chrome before 126 and Firefox before 150. MDN's data has `auto` from Chrome 126, Firefox 150 and Safari 27. That the older two also skip `auto` is assumed from the HTML standard.

## Goals / Non-Goals

**Goals:** a card downloads the next file up from the pixels it shows, on every surface, with no width passed around in the code; every step can stop or be undone without a broken picture.

**Non-Goals:** the exact smallest number of bytes.

## Decisions

### 1. The small files are named after the stored one, and always exist

`packages/lib/src/thumbnail-sizes.ts`, pure, holds the rule for the worker and the web:

- `THUMBNAIL_WIDTHS = [160, 320, 420]`
- `thumbnailFile(urlOrKey, width)`: `….webp` becomes `…-<width>w.webp`. It takes a URL or a storage key.
- `thumbnailSrcSet(url)`: the three files and the stored one as `583w`, or `undefined` when the path is not `/collection-images/thumbnail/<name>.webp`. A Cosmo URL gives none, so a new collection draws as today until the job has run. It looks at the path, not the host.

The stored URL says nothing about whether the small files exist, so the release order guarantees it: worker, script, check, then web. After that the job keeps it true, since it uploads all files before the row names one.

*Not chosen: a new name, `-583w`, that marks a finished row* (the plan of 2026-11-10). It let the web ship first. But it wrote each of the 17,939 rows, uploaded the 583 px file again under a new name, missed the edge cache once for each, and deleted the old files. That delete is not safe: an open tab keeps the list it loaded until it is reloaded (`staleTime: Infinity`), and callers of `/api/v1` keep URLs as long as they like. Here no URL changes, so no cache matters: not the list in memory, in the browser or at the CDN, not Redis.

*Not chosen: a second URL in the API.* It costs every visitor 74 to 85 KB on the home page's first request.

### 2. Three widths: 160, 320 and 420

Average of the 44 sampled files, encoded again at quality 80:

| Width | 160 | 240 | 300 | 320 | 360 | 420 | 583 (today) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| KB | 6.5 | 11.9 | 16.7 | 18.4 | 22.2 | 28.2 | 51.8 |

- **160** serves tiles. On `/trade` at 1350 px it turns 4,677 KB into 559 KB; with 320 as the smallest it would be 1,615 KB.
- **320** serves grids on most Android phones, phones and tablets of density 2 and desktops of density 1. Not 300: common Android phones need 306 to 311 px (360 px at density 3, 393 at 2.75, 412 at 2.625) and would take 420.
- **420** serves iPhones of density 3 (335 to 383 px) and desktops of density 2 (350 to 407 px). Without it both keep the 583 px file and save nothing.
- **583** is left for few columns on a dense screen.

*Not chosen: two widths.* Each of the three halves the download of a large group, and one more costs a number in a list and 17,939 small files.

*How it was sampled:* the public list, all 22 pairs of artist and season, two collections from each at a quarter and three quarters of the way through. Then the 124 files that the live pages below had loaded.

| Live page, signed out | Files loaded | Today | After | First screen today | After |
| --- | --- | --- | --- | --- | --- |
| Home, 390 px, density 2 | 15 | 1,546 KB | 521 KB | 728 KB | 252 KB |
| Home, 390 px, density 3 | 15 | 1,546 KB | 848 KB | 728 KB | 405 KB |
| Home, 1350 px, density 1 | 28 | 3,069 KB | 1,030 KB | 2,301 KB | 775 KB |
| Home, 1512 px, density 2 | 21 | 2,301 KB | 1,261 KB | 1,418 KB | 779 KB |
| Trade, 390 px, density 2 | 25 | 1,149 KB | 151 KB | 534 KB | 56 KB |
| Trade, 1350 px, density 1 | 96 | 4,677 KB | 559 KB | 4,064 KB | 493 KB |

"After" is computed: the drawn widths are measured, the files encoded from those same pictures, and the choice is the one the browsers made on the test page. The newest cards are heavier than the sample: 110 KB each on the desktop's first screen today.

### 3. `sizes="auto"`, and one written fallback for every surface

A new helper, `features/objekt/thumbnail-props.ts`, gives an `<img>` its `src`, `srcSet`, `sizes` and `loading` for a thumbnail URL. Its fallback is the card width of the default grid:

```
(min-width: 1536px) 204px, (min-width: 1024px) calc(100vw / 7 - 16px),
(min-width: 768px) calc(20vw - 16px), calc(33.3vw - 18px)
```

It is within 3 px of the measured width at every screen tried. Lazy images get `auto, ` before it. With no `srcSet` there is no `sizes` either.

The fallback is the grid's and not a safe large one because of Firefox (Context). An older browser then downloads:

| Older browser | Gets | Against today |
| --- | --- | --- |
| Default columns, or more | The right file | As above |
| A small tile | The file of a grid card, 320 or 420 | About half |
| Fewer columns than the default on a dense screen, or Wide on a very wide one | At most 420 px, where 583 was drawn | Softer: 1.2 times enlarged with 2 columns on an iPhone, 1.5 times with 4 on a dense 1350 px laptop |

The last row ends when that person updates the browser. *Not chosen: the context that passes a grid's column count to the card* (the plan of 2026-11-10). It would fix only that row, and it knew nothing of set tiles, rule tiles and the staff table.

Every thumbnail has its width before it loads: a card fills a box with a fixed ratio, and the bare ones have a CSS width or a height with a ratio. The browsers' own rule for `auto` (`contain: size`) changes none of them (measured in Chrome and WebKit).

### 4. The first cards are eager, with the written width

`SkeletonGrid` marks the first three cards `priority`. They stay eager with high priority and get the fallback string without `auto`. React sends a preload with the same `srcSet` and `sizes`, so each is asked for once, and the grid that replaces the skeleton picks the same file.

- The home route's own preload links are deleted. Left as they are, they would fetch the 583 px files as well.
- `priority` goes from the grids that only draw in the browser: home, profile, list, Market, and the hover card. An eager image can't use `auto`, so there it would be wrong for anyone with their own column count. The cost is one frame: a picture already in the cache was ready in the second frame instead of the first (measured in Chrome). Row one of the home grid keeps its high priority.
- Someone with another column count downloads up to three cards twice when their width needs another file. The server can't know their count.

### 5. Every thumbnail goes through the helper

`ObjektArtwork` uses it for `image="thumbnail"`, which covers all cards, set tiles, rule tiles and the staff table. Five places draw their own `<img>` and use it too: `select-bar.tsx`, the name button in `objekt-hover-card.tsx`, `list-rows.tsx` (two), `composer-attachment.tsx` and `row-lead.tsx`. The last two become lazy.

`load-card.ts` (share images) and `/api/v1` keep `thumbnailImage`, which is still the 583 px file.

### 6. The job writes and cleans four files

`processOne` encodes the three widths from the 2x image it already has, uploads them with the rest and adds their keys to `uploaded`, so a failure removes them too. When it deletes a replaced thumbnail, it deletes the three names after it as well; deleting a key that does not exist is no error in S3 (assumed for R2), and `deleteQuietly` only logs one. The clean-up after a failure waits until every upload has ended, or one still running would land after it; a key joins `uploaded` before its upload, since one that times out may have been stored. `processBackOnly` does not touch the thumbnail and stays as it is.

The encodes take about 7 ms each (measured on a Mac).

### 7. One script makes the missing files and proves that none is missing

`script/backfill-thumbnail-sizes.ts` lists `collection-images/thumbnail/`, reads every stored URL and works out which small files are missing. That is a pure function in `lib/`, with a test.

- Without `APPLY=1` it prints the count for each width and stops. That is also the check before the web is merged: it must print 0. It lists the bucket and never asks for a file's URL, since the CDN may keep a 404 for some minutes (assumed).
- With `APPLY=1` it reads each collection's 583 px file from the media URL, encodes what is missing and uploads it, five collections at a time. `LIMIT=100` stops after 100 collections and prints the time they took.
- One that fails is logged and left for the next run. The exit code is 1 while any is missing.
- It refuses, with exit code 1, when no row names a stored thumbnail or when one is on another host than `S3_PUBLIC_URL`: a 0 would then prove nothing.
- It reads the rows before it lists the bucket. The other way round, a thumbnail the job stored in between would look incomplete, and its files would be uploaded again.

It can stop anywhere and be run again: it changes no row, replaces no file and deletes nothing, and until the web is merged nobody asks for the small files. If the job replaces a thumbnail while the script works on it, the script leaves up to three files that no row names, and the sweeper removes them.

The small files are made from a file that was already compressed once. Side by side with new ones they may differ slightly; that this can't be seen is assumed. Reading Cosmo's original instead would be 17,939 downloads from Cosmo.

### 8. The sweeper keeps the small files

`cleanup-orphaned-collection-images.ts` adds the three names of every stored thumbnail to `activeKeys`. An older copy of that script would delete all of them, so nobody runs it from a checkout without the first merge.

## Risks / Trade-offs

- [A small file is missing: the browser shows a broken picture and does not try another] → The web is merged only after the script prints 0, and the job uploads before the row changes. The script can be run at any time to check.
- [An older worker writes to the same table] → Its rows have no small files. Staging's worker was found not running on the server on 2026-12-31, so no older worker writes today. One that is started must have this change first.
- [A restart of the web starts the new build too early] → That is why the web is a merge of its own.
- [Rotating a phone of density 3 changes the column count, and the cards are empty until their larger file arrives: 0.6 to 1.1 s on a simulated 4G, about 0.05 s unthrottled] → Accepted by the owner on 2026-12-31. Each card waits once, and a cold load of the home page shows its first cards in 1.7 to 2.2 s instead of 4.2 to 7.8 s at 1.6 Mbps. If it bothers people, draw the loaded file behind the new one.
- [An open tab from before the release] → It asks for the 583 px file, which is still there.

## Migration Plan

Each step marked **yes** needs the owner's yes at that moment.

1. **Yes:** merge tasks 1 and 2, push, deploy the worker.
2. Run the script without `APPLY`. It should print about 17,900 collections and three missing files for each.
3. **Yes, writes to production storage:** `APPLY=1 LIMIT=100`. Read the time, open one small file, then run it without the limit.
4. Run it without `APPLY` until it prints 0.
5. **Yes:** merge task 3, push, deploy the web.

**Rollback.** The web alone goes back at any time, and the 583 px files are all there. The worker goes back only after the web has. The small files can stay.

## After the deploy

- `/` at 390 px, density 2 and 3, and at 1350 px: the cards load `-320w`, `-420w` and `-320w`, each of the first three once.
- `/trade`: the tiles load `-160w` at density 1 and 2.
- The first collection that Cosmo adds: its row's URL and the three names after it answer 200.
- A share image of an objekt still draws.
- The sweeper's dry run names no file ending in `-160w`, `-320w` or `-420w` of a stored thumbnail.
