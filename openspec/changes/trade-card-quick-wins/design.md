# Design

## Context

Read at `4fb33e08`. `PostBlock` draws `OfferRuleNote` after the strips and the empty sides, at post level. On a two-sided post `TradeSides` is a three-column grid at `@3xl`, so that line lands under the first column. `RuleTile` shows its count whenever `matched` is not null, which is every signed-in viewer's tile, zero included.

## Decisions

### 1. The note goes into the Want strip as a prop

`PostBlock` passes `note` to the `SideStrip` of the Want side when that side has a strip (it is not an empty side). `PostStrip` renders it after the tile list. `OfferRuleNote` gains `inStrip`, which drops the "WANT ·" prefix. When no Want strip exists (a post with no want list, or an empty Want side), the post-level note renders as before, prefix included. The rule is still read from `offerRuleOf` and `feedWantHolds`, so the words do not change and no message key is added.

### 2. Zero hides the count, not the tile

The tile keeps its label, members and badge. Only the count line goes, so a zero tile is a plain card. Signed-out viewers already see no count; they see the same card.

### 3. The title comes from the card's own name

The thumbnail's art already has the alt text `member + short number`. `stripTileTitle(name, ratio)` in `strip-tile-title.ts` joins the name with the ratio wording, and the tile passes `${member} ${getCollectionShortNo(collection)}`. A tile whose collection has not loaded has no name and keeps only the ratio title it had.

## Risks

A title duplicates the art's alt text for screen readers on some setups; it is a hover aid and the tile's accessible name does not rely on it.

## Spec order

Fix 2 is the only delta. Archive after it ships; `bun run check` and `openspec validate trade-card-quick-wins --strict` pass first.
