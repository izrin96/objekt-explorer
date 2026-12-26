# Design

## Context

- `RulesStrip` (`features/list/rules/rules-strip.tsx`) is a collapsible box of collapsible rows. `RuleFace` (`features/trade/rule-tile.tsx`) is the stack and words from `rule-card-stack`, live since 2026-12-25. `list.rules` already sends each rule's `samples`, and the list route's loader already reads the rules.
- `listMatchesOf` drops rule entries before it matches, and `collectionCount` in `assemblePost` drops them before it counts. Both have every entry in hand.
- `counts.swapPair.theirPostId` already names the post the mutual score comes from.
- Local copy of production, 2026-12-18: 386 lists hold 617 rules. 276 hold one rule, 3 hold more than eight, the most is 11 (20 is the limit). Half the rules want 144 objekts or more, one in ten 2,711 or more.
- `trade-sets` is not merged. Its task 13.9 adds a Sets block to the list page, 8 tiles then "Show all N". Line numbers and the shape of `list-view.tsx` are to be read again after it merges.

## Goals / Non-Goals

**Goals:** one look and one name for a rule everywhere it is shown; no sentence on a page that another one contradicts; no new query on the feed.

**Non-Goals:** changing which objekts match, or how the pairing is chosen.

## Decisions

**1. The tile on the list page is `RuleFace`.** `RulesStrip` becomes a heading and a grid of `RuleRow`, each a `Collapsible` whose trigger is `RuleFace`, with the owner's `RuleMenuItems` beside it as the composer has. `RuleFace` gains an optional `details` line for the number range and what the rule skips, which the strip works out today. Considered: Trade's `RuleTiles` whole. It is a popover of at most 24 objekts, while this page opens every objekt a rule describes, faded ones too.

**2. The objekts open under the tile's line.** The grid is `grid-flow-row-dense`; the `Collapsible` root is `contents`, so the trigger is one cell and the panel is `col-span-full`. Dense flow keeps the tiles after it on the line they were on. The panel follows its tile in the DOM, so on a phone it is right under it, and the keyboard goes from a tile into its objekts. Considered: one shared panel under all tiles; with eight tiles on a phone that is about 600 px below the one chosen. One is open at a time (the owner's choice, 2026-12-25): a second one in the same line would open below the first, up to thousands of pixels away. Closing the first moved a tile below it by 1,400 to 4,200 px off the screen, so the old panel leaves at once, without its transition, and the page scrolls by as much as the chosen tile moved.

**3. Eight first, as the Sets block does.** Only 3 lists of 386 have more, so this is a constant and one button.

**4. A list of rules only.** `list-view-rules.ts` gains a pure `rulesOnly({ rules, entries, comparing, scopeNarrowed })`. When true, `ListEntries` renders the bar's actions without `FilterBar` and no `EmptyList`, and `RulesStrip` opens a single rule. The actions sit above the rules then, since under an open rule's grid they would be out of sight. Which rule starts open is decided once, when both reads are known, so a rule never opens or closes by itself later. A narrowed artist choice is left out: the page can't know then whether hand-added objekts are hidden. Owners keep Add rule and Import in the header, so nothing they need goes with the empty panel. A failed rules read renders the shared `LoadError`.

**5. `trade.listMatches` returns the rules too.** It gains `count` (distinct collections, rules included) and `rules` with `collections`, from `ruleTiles` over the same entries and index, keeping only tiles with a match. `slugs` stays what the grid filters by. `listIds` now also names lists that match only through a rule. The collections come from one `fetchCollectionsBySlug`: at most 3 samples and 24 matches a rule, 20 rules a list. The web joins each to its definition by `ruleId` and draws Trade's `RuleTiles` while the toggle is on, so the popover, the ring and "N more" are the same code. Where the rules sit above the toggle, turning it on closes the open rule: opened again on the way back, a long one would push the toggle off the screen. Considered: a filter on `list.ruleObjekts`; that endpoint is public and paged by collection, and would need the viewer's lists on every page.

**6. The swap post is first.** `orderPosts` and `leadPost` take `swapPair?.theirPostId` and put that post first. `PersonRow` gives `PostBlock` the chip when it is that post, and gives it to `TradeHeader` only when the row doesn't show that post. The offer builder needs no change: with a swap pair it already opens on that post.

**7. The chips.** One `MATCH_CHIP` class beside `RING` in `thumb-grid.tsx`, used by the strip's count and by Show my matches; the swap chip is the same with a full-strength edge and semibold text.

| Mark | Now | After |
| --- | --- | --- |
| "You can swap N" | indigo ink on an indigo tint | text colour, edge in the text colour, semibold |
| "N you have", "N you want" | green ink on a green tint | text colour, edge at a third of it, normal weight |
| A rule's "N you have" | green ink | text colour, medium |

`toneChip("success")` in `link-flow.tsx` and the other green marks mean success and stay. `DESIGN.md` gains one role: a match is Ink, as its ring is.

**8. "of N".** `collectionCount` counts the distinct slugs of all entries. It adds one set per rule list to a pass that already visits each entry, the largest rule wanting about 10,000.

**9. A count shows once.** `ruleFaceText` takes `sideMatched`, the count of the tile's side, and keeps the total when `matched` equals it. `viewerHasSome` still drives the ring and the popover.

**10. Texts.** `rules_summary`, `rule_can_match_label` and the three `trade_through_rules` keys go, with `swapThroughRules`. The ko and ja drafts are for a native reader.

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `rules_show_all` (new) | Show all {count} rules | 규칙 {count}개 모두 보기 | ルール{count}件をすべて表示 |

**11. Where the shared tile lives (built).** Lint keeps `features/list` from importing `features/trade`, so `RuleFace`, `ruleFaceText` and `useRuleFaceText` moved to `features/list/rules/`; `features/trade/rule-tile.tsx` keeps `RuleTiles` and gives the tile its match ring.

## Risks / Trade-offs

- [The strip's "of 2,712" and the sheet's "All 1" differ] → The sheet leads with the rule tiles, each with its own total, and says its counts are of objekts.
- [Two rules want the same objekt, and their tiles add up to more than the count] → The count is of collections, once each, as on Trade. No page shows a sum of tiles any more.
- [The row's Message and Make offer change target for people with several posts] → Intended: they now go to the post that can be swapped, not the one with the most one-way matches.
- [The chip is less colourful, so a swap is easier to miss] → It is alone on the first post, and For you lists those people under Can swap.
- [The feed gets slower through decision 8] → Timed read-only on production before the deploy, with the owner's go-ahead. It does not ship if the median grows by more than 10%.
- [`rule-card-stack` changes before it is archived] → Its two requirements edited here start from its delta. Compare them again before archiving.

## Migration Plan

No migration. The API only gains fields, so a tab from before the deploy keeps working. Web only: the worker reads none of this. To roll back, deploy the image before it.
