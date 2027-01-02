# Tasks

"Checks pass" means `bun run check` and the `web` build. Each numbered task is one commit. Sign in and look with `LOCAL_TEST1`, on a local database, never production. To see a slow list, put a delay in the `trade.people` handler locally and don't commit it.

## 1. For you opens at once

- [x] 1.1 The server no longer waits for the list on For you (`browse-loader.ts`), the first draw treats it as not there yet (`browse-view.tsx`), and a streamed failure keeps its reason and isn't retried (`router.tsx`); add the streaming trap to `docs/trade.md`. Verify with a 5-second delay: a reload shows tabs, filters and grey rows with a first byte far under 5 seconds, a filter can be pressed meanwhile, and `trade.people` runs once. With the list already cached: no hydration error in the console. With `?slug=`: the collection chip has no error either. With the handler refusing as the rate limit does, and with it throwing: the error shows at once, the first with its own words, and Retry works. Browse's HTML still holds rows. Checks pass.
  Done: on the dev server with a 5-second feed, first byte at 73 ms, grey rows at 147 ms, usable at 2.1 s, feed read once. No hydration error with a feed that arrives first, with `?slug=` or `?member=`. A refusal reads "Too many requests. Please wait a moment."; a failure shows its error, at once when it comes after hydration and after the page's own retries when before; Retry brings the rows. Can swap pressed during the wait keeps the grey rows, then shows its own list.

## 2. The controls keep still

- [x] 2.1 The Can swap number is read once the list for the current choice is there, in a place held for two digits (`matching-controls.tsx`, `browse-view.tsx`); say why it waits in `docs/trade.md`. Verify: with a cold cache the count starts after the list ends; the list's first row keeps its position when the number arrives, at 1280 and 390 px in en, ko and ja, with no filter and with one; another list in Compare with holds the place again; a failed count shows no number. Checks pass.
  Done: the count starts only after the list ends. At 1280 and 390 px in en, ko and ja, with no filter and with a member, the list keeps its position when the number 53 arrives (12 of 12 loads) and when it is 0 (11 of 11 that loaded; one load on the dev server never ended, and none of 54 on the built server did). A failed count shows no number and moves nothing (en, with a member, both widths).
- [x] 2.2 Reset filter is left out of the filter row on Browse and For you while there is nothing to reset, and focus moves to the row's first control when a press takes it away (`browse-filters.tsx`). Verify: one line at 1280 px in en on For you with a two-digit count; `?match=mutual&list=` shows no Reset; Enter on Reset moves focus, at 390 and 1280 px; the sheet's Reset and the one on Objekts and Activity are unchanged. Checks pass.
  Done: at 1280 px the row is one line with a count of 53 in en and ko, two in ja with or without the count (its labels are longer). No Reset on Browse, For you or `?match=mutual&list=spares`; a member brings it last, at 1280 px on a second line. Enter on it focuses Artist at 1280 px and Filters at 390 px. The sheet's Reset stays, greyed, as do Objekts' and Activity's.

## 3. A change says it is loading

- [x] 3.1 While old rows stand in for a new list: `inert`, a spinner over their top, and `PendingStatus` outside the busy region (`browse-feed.tsx`, `browse-view.tsx`). Verify with a 3-second delay on both tabs, for Can swap, a facet, Post type and Compare with: the rows don't move, Make offer on a dim row does nothing, Tab skips the rows, the accessibility tree holds the status, and all of it ends with new rows, with an empty result and with an error. Look at 320, 390 and 1280 px, dark and light, also scrolled down. Checks pass.
  Done: with a slow feed, for Can swap, a member, Post type and Compare with, the old rows dim and turn inert under a spinner that takes no height and stays below the top bar when scrolled (320, 390, 1280 px, dark and light). Make offer on a dim row does nothing, Tab goes from the filter row past the rows, and the accessibility tree holds "Loading..." and no row button. It ends on new rows, an empty result or the error. Not heard with a screen reader. Chips and the compared-lists line still move the list, as before.

## 4. Your posts folds everything

- [x] 4.1 A tested function in `my-posts-summary.ts` decides whether Your posts starts shown. Tests: posts on Trade with and without one not on Trade, idle and empty as today, a trade block, nothing on Trade with and without some off it. Checks pass.
  Done: `startsShown(posts, offTrade)`, with those cases in `my-posts-summary.test.ts`; Your posts starts by it.
- [x] 4.2 Not on Trade moves inside the fold, with its count on the row and on the "no posts" card, in en, ko and ja (`my-posts.tsx`, `messages/*.json`). Verify: each scenario of the two Your posts requirements in the spec; the row's line doesn't change after it first shows; the last item deleted takes the count away; Continue, Post again and Delete post work as before, up to the request; headings are in order; 320, 390 and 1280 px, dark and light, en, ko and ja. Checks pass.
  Done: Not on Trade opens and closes with the posts; the row and the "no posts" card read "N not on Trade" (en, ko, ja) with no scroll sideways at 320, 390 or 1280 px, and h3 sits under h2. Nothing on Trade starts shown, a saved Hide stays. A failed drafts read leaves the row without the count and no placeholder on a refocus. Continue and Post again open the composer, Delete post its dialog (cancelled). The count went when a refetch returned no drafts; no real delete was made.

## 5. Close

- [ ] 5.1 Go through For you and Browse once more with everything in, at 390 and 1280 px. State whether `apps/web/AGENTS.md` or the root `AGENTS.md` needs a line; none is expected, since the traps are in `docs/trade.md`. Checks pass.
