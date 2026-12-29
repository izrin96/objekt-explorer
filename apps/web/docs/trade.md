# Trade

## Trade ratio

Both sides read me:you, the owner's number first: "1:2" on a have list, "2:1" on a want list. "me:you" shows only where the owner sets a ratio (`RatioPicker` and the composer's Ratio for all button), since to a visitor "me" would be someone else.

Every surface draws a ratio with `RatioChip` (`features/list/ratio-chip.tsx`), worded in `ratio-text.ts`. On the Trade strip, the "+N" sheet and the composer the chip lies inert on the card's corner, so the tile carries `ratioName` as its tooltip (a strip tile leads with its member and collection number, joined by " · ", and carries that alone with no ratio); the list page and the offer builder show it under the label. A set has no chip: its label says the number wanted for the whole set ("Set of 4 · wants 6"), and nothing for an even swap.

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
- A dialog whose opener can vanish (a remove remounts thumbnails, "+N" or Select can leave the page) sets `finalFocus` as a function that looks its target up by entry id as the dialog closes, falling back to the side's Add objekts tile (`data-add-tile`).
- The All objekts sheet's ticks are local state of entry ids, never the shared selection store.
- A Wants tile stands for every entry of its collection and version (`entryTiles`, `features/list/want-tiles.ts`; Set version alone acts on the collection), so an action on it takes the whole tile, never `tile[0]` alone: removing one entry only lowers the want count. Only Add to list takes the first entry, which adds the collection once. Ticks and focus go by the tile's first entry, the oldest, which Set count keeps.

## Person and post pages

`/trade/@<handle>` and `/trade/@<handle>/<anchor slug>` (`routes/(container)/trade/@{$handle}/`). Links into them take `preload={false}`, since a page's loader reads the row against the feed's rate limit. The owner is `userId === user.id`, not the row. Bump stays per person (Your posts, the own person page, the post page) and stays out of a post's ⋯ menu.

## Compare with

A post's own list is offered only while its side is on Trade (`tradeListsOf` keeps what `inOwnMatches` passes), as the server leaves it out of the owner's matches; `canMatchOf` and `matchBlockOf` read the same lists.
