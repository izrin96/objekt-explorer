# Trade

## Trade ratio

A Swap post has one ratio, any `give` of the owner's for `get` of the other's, and a new offer must meet it (`docs/offers.md`). Which posts have one, and when a list's own Ratio for all still counts, is in `packages/api/docs/trade.md` (A post's ratio).

- `ratio-text.ts` words every ratio. "Mine" is always the person whose words they are: on Trade they are the owner's words to a reader, the same for everyone, the owner included (`owner: false`). On the owner's own list page and in the composer they turn round to "mine" and "theirs".
- A chip (`ratio-chip.tsx`) reads the owner's number first, "1:2" on a have list and "2:1" on a want list, and marks only an entry's or a rule's own ratio. An entry that follows its post has none. A list in no post, a Sell post's Wants and an old post that never said its ratio still repeat the list's on every tile.
- What an entry without its own ratio goes by is a `FollowedRatio`: the post's pair, the list's one number, or null. Pass that, never the list's number alone. An own 1 shows only beside one (`ownRatioOf`).
- A ratio, and the number a set wants, is typed in one kind of sentence, "I give" or "I get" (`number-sentence.tsx`), and the field's name is the whole sentence. An empty field of one objekt, rule or list means it follows; an emptied one in the post's line means 1, so both emptied are 1 for 1. The minus button stops at 1, so `ratio-field.tsx` has a button that goes back to following.
- On Trade a post's ratio is a badge, "2:1", the owner's number first, then the sentence (`PostRatioWords`, `trade-row.tsx`). A screen reader gets the sentence alone. No line tells which objekts have their own ratio: their chips do, and the server puts those tiles first within their rank (`rankedStacks`), so the strip and the sheet agree.
- A set has no chip: its label says the number wanted for the whole set ("Set of 4 · wants 6"), and nothing for an even swap.

## Sets

- A post's sets are in `side.sets`, never in `side.items`; `copyCount` counts their objekts, so a strip's loose copies are `copyCount` less `setCopies` and the rules' counts (`set-tiles.ts`).
- The "+N" sheet gets every set on its first page, and `matched` counts ringed sets as well as ringed collections: compare it with both, or the matched tab pages forever.
- A set's name is worked out from its objekts' slugs and never stored: `setNameParts` (`@repo/api/schemas/set-name`) gives the parts, `setName` (`features/list/set-name.ts`) words them. The feed cuts a set's slugs, so it sends the parts of the whole set in `name`: never name a feed set from its `slugs`. The first `matched` of its `slugs` are the ones to ring, or to dash when it holds near matches only.
- Shared set code sits in `@repo/api/schemas/*`, since `@repo/api/lib/*` is mocked in the browser at runtime while typecheck and tests pass.
- The list page and All objekts take their sets from `splitSets` (`features/list/set-entries.ts`): one objekt that passes the filters brings its whole set, and ticks take a set whole. So a set has to be given all its entries. With artists chosen a list's read can hold part of one, and `useListEntries` then reads the whole list too.
- Another tab can group ticked objekts with others, so both drop the ticks of a set ticked in part when the entries change (`partlyTicked`).
- `ListSet` and `SetTick` are memoized by hand, and so is the `splitSets` call in All objekts: a list holds up to 500 sets, and without them one tick draws every one again.
- One set can hold two copies of one collection, so an id or a slug is not unique inside it.
- A set write reloads the list when it fails too: the refusals say the list changed. Fix sets, Ungroup and Group as a set each take the control that was pressed away with them, so each moves focus itself, through `focusIfLost` (`lib/a11y.ts`) when the element that had it went away or was turned off.
- The Compare view's objekts carry no `set`, so it has no set actions.
- The composer draws sets from the entries (`entry.set`), with the list page's helpers and dialogs (`features/list/set-*`, `fix-sets-dialog.tsx`). The preview draws a set as the post will, so both label it through `setLabel`. It has no ticks, so Group as a set is All objekts' only, and pressing a set there opens its objekts with Edit this set and Ungroup.

## Post composer

New post and Edit post are `/trade/new` (`features/trade/composer/`), opened only through `useOpenComposer()(start)`.

- A side either holds its own objekts (a post-only list) or follows a shelf list live. Follows are page state until Post; a draft holds post-only lists only.
- Two tabs never share a draft: `with` names an own side only (`withSlugOf`, `side-draft.ts`).
- The post name, the description and the Want item "Open to other offers" are sent only once typed or changed, so an untouched field never overwrites or clears another row's value (`typedName`, `typed`, `offerRule.standing`). `offer-rule-state.ts` (tested) decides whether a change to the item still stands. A changed side also sends the stored Want item, and a plain New post always sends it.
- Post again carries the post's number as `again` (`ComposerStart`, the URL, `trade.savePost`), set in Your posts and by a list page's Trade line (`startAgain`). The page stays New post, but works as Edit post does: a starting side it removes is kept until Post (`dropNow`), and its plan reads the post's own sides (`rowNumbered`, `postGroupOf`), which another tab may have put back on Trade. Continue carries none, and `edit` wins over `again` in one URL.
- The page holds one `useStartSide`, and every start button waits while it runs, so two first sides started together make one draft.
- Sides save at once through the list page's own mutations; only Post calls `trade.savePost`.
- The Grids tab makes both sides of a draft itself (`features/profile/grids/draft-post.ts`) and opens it as Continue does. It has to read the account's lists again first, since the composer drops a slug it doesn't know.
- The ratio line saves with the post, unlike an objekt's or rule's ratio, and `ratio-line.ts` (tested) decides it: what was typed or removed on the page, else what the post said, else what its lists fill in. Every save sends what the line shows, so renaming an old post with one list ratio stores it as the post's. Under the fields, one line says what the ratio asks of offers, and both fields are described by it. `offersMeet` (`ratio-line.ts`) hides it where no offer is held: no ratio, one ratio on each side, and Wants with no Has. A line at 1 and 1 is 1 for 1, sent with `typed`; no line sends 1 and 1 alone (`packages/api/docs/trade.md`, A post's ratio).
- An old post with Ratio for all on both lists sends no ratio and keeps both, until its owner sets one ratio or changes a list.
- A dialog whose opener can vanish (a remove remounts thumbnails, "+N" or Select can leave the page) sets `finalFocus` as a function that looks its target up by entry id as the dialog closes, falling back to the side's Add objekts (`data-add-tile`: the tile, or the button on a side that holds nothing).
- The All objekts sheet's ticks are local state of entry ids, never the shared selection store.
- Add objekts' ticks, price and note are the preview's state by the side's slug (`kept`), so closing the sheet any way keeps them; a finished Add drops the ones it sent (`afterAdd`). A tick's key is a copy's token id or a collection slug, and ticks the side has come to hold are dropped on opening (`heldKeys`: an entry's `id` is its row's, so a copy goes by `tokenId`). A list that hides serials names no copy in its entries, so the copies grid drops those from the candidates' `onList`.
- A new sale side's currency is null until typed: `withCurrency` shows the newest sale list's, else Settings', and the side starts with what is shown. An emptied field stays empty and blocks it.
- A Wants tile stands for every entry of its collection and version (`entryTiles`, `features/list/want-tiles.ts`; Set version alone acts on the collection), so an action on it takes the whole tile, never `tile[0]` alone: removing one entry only lowers the want count. Only Add to list takes the first entry, which adds the collection once. Ticks and focus go by the tile's first entry, the oldest, which Set count keeps.

## For you's first load

The server starts the feed for `/trade/for-you` and doesn't wait for it: the page goes out with placeholder rows, and the feed follows in the same response. A fast feed is there before the page hydrates, so `BrowseView` reads it through `data`, which is empty until then. Anything new drawn from `query.data` on For you's first render is a hydration error. The page can be used before the feed arrives only because `compressResponse` (`bun-server/compress.ts`) flushes HTML per chunk. The dev server doesn't compress, so check changes here on a build. A dropped connection leaves the streamed read pending for ever, with no event from the browser, so `useCutFeed` has the page read the feed itself after 15 seconds.

The Can swap count waits for the feed (`listReady`). The feed caches everyone it ranks and the count reads that; asked beside it on a cold cache, the count ranks them a second time. The button holds its room meanwhile.

## Person and post pages

`/trade/@<handle>` and `/trade/@<handle>/<anchor slug>` (`routes/(container)/trade/@{$handle}/`). Links into them take `preload={false}`, since a page's loader reads the row against the feed's rate limit. The owner is `userId === user.id`, not the row. Bump stays per person (Your posts, the own person page, the post page) and stays out of a post's ⋯ menu.

## Compare with

A post's own list is offered only while its side is on Trade (`tradeListsOf` keeps what `inOwnMatches` passes), as the server leaves it out of the owner's matches; `canMatchOf` and `matchBlockOf` read the same lists.
