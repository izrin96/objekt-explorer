# Tasks

1.1 to 2.3 and 4.1 are done, from `ba0a37cf`, before `trade-sets`. The rest starts after `trade-sets` is merged into `main`: rebase this branch, then read `list-view.tsx`, `post-side-strip.tsx` and `trade-feed.ts` again before 3.1. "Checks pass" means lint, typecheck, test and build for the packages touched.

## 1. The counts from the API

- [x] 1.1 Count every collection in `collectionCount` (design, decision 8). Verify: `trade-feed.test.ts` covers the three scenarios of Total of a list with rules. Checks pass for `api`.
- [x] 1.2 Give `trade.listMatches` its `count`, `rules` and `collections`, and let `listIds` name lists that match through a rule (decision 5). Verify: `trade-feed.test.ts` covers a list of rules only, a collection wanted by hand and by a rule counted once, a rule with no match left out, and `slugs` holding hand-added ones only. Checks pass for `api` and `web`.

## 2. The rule tile

- [x] 2.1 `RuleFace` takes a `details` line, and `ruleFaceText` a `sideMatched` (decisions 1 and 9). Verify: `rule-face-text.test.ts` covers both scenarios of A match count shows once and a tile with no such count; the composer's preview looks as before. Checks pass for `web`.
- [x] 2.2 Rebuild `RulesStrip`: the heading, the grid of tiles, the panel under the tile's line led by the full wording, and the owner's menu (decisions 1 and 2). Delete `rules_summary` and `rule_can_match_label` in three languages. Verify in the browser on local data: the scenarios of Rules strip, Rule menu, Rule tile on the list page and Opening a rule on the list page, at 1440 px and 390 px, as owner and as visitor, and with the keyboard and the accessibility tree. Checks pass for `web`.
- [x] 2.3 Eight rules first, with `rules_show_all` in three languages and the focus move (decision 3). Verify: both scenarios of Eight rules first in the browser, with lists of 8 and 12 rules. Checks pass for `web`.

## 3. The list page around it

- [x] 3.1 `rulesOnly`, the bar with its actions alone, the single rule open, and `LoadError` for a failed rules read (decision 4). Verify: `list-view-rules.test.ts` covers rules only, rules and objekts, no rules, comparing and a narrowed artist choice; the scenarios of A list of rules only and Rules that don't load in the browser, as owner and signed out. Checks pass for `web`.
- [x] 3.2 Show my matches on rules, with Trade's `RuleTiles` while the toggle is on (decision 5). Verify: the four scenarios of Show my matches on rules in the browser, and a have list's toggle as before, sets included. Checks pass for `web`.

## 4. The Trade row

- [x] 4.1 The swap post first, and the chip on it or beside the name (decision 6). Delete `swapThroughRules` and the three `trade_through_rules` keys. Verify: `person-row.test.ts` covers the swap post before one with more matches, no pair, and a pair whose post the row doesn't hold; the scenarios of Swap chip on its post in the browser at both widths; Message and Make offer open on that post, stopped before sending. Checks pass for `web`.
- [x] 4.2 `MATCH_CHIP`, the swap chip's look and the rule's count (decision 7), and the Ink role in `DESIGN.md`. Verify: Browse, For you, a person's page, a post's page and a list page in light and dark; every chip's text has at least 4.5:1 contrast on its row; no match mark is green or indigo. Checks pass for `web`.

## 5. The whole change

- [x] 5.1 **Needs the owner's go-ahead: production read.** Time Browse and For you read-only, old and new code in turn, page 1, signed out and with the heaviest account. Verify: medians recorded here, growth at most 10%.

  Timed on 2026-12-26, 06:00 to 06:40 UTC, read-only from a laptop, server load 2 to 5, caches empty, 6 rounds in alternating order. Old is `811335dc` (the API code that is live), new is `17935d72`: this change before `trade-sets` was merged in, since production has no sets table yet.

  | Page 1 | Old, median | New, median | Change | Same answers replayed, no network |
  | --- | --- | --- | --- | --- |
  | Browse, signed out | 2,201 ms | 2,094 ms | -5% | 14 to 14 ms |
  | Browse, heaviest account | 5,126 ms | 5,208 ms | +2% | 36 to 37 ms |
  | For you, heaviest account | 23.4 s | 28.9 s | +24% | 219 to 221 ms |

  For you is over the limit on the clock, not from this change: both versions send the same queries with the same values and give the same answer, and single runs of either swing from 22 to 33 s. The owner accepted this on 2026-12-26. Outside this task's limit, the read behind Show my matches went from 1,041 to 1,276 ms on a want list of 12,787 entries, for the pictures of the matching rules (3.2). `trade-sets` is not in these numbers; its task 11.2 times it after its migration.

- [x] 5.2 Look at the list page and For you in ko and ja at 390 px. Verify: nothing cut off, no sideways scroll.
- [ ] 5.3 `bun run check` and the web build pass, and `openspec validate rule-tiles-and-swap-chip --strict` reports nothing but long descriptions. No agent doc gains a line: `person-row.test.ts` holds what makes a post the lead post and where the chip sits.

## Workflow follow-up

- Looked at signed in on 2026-12-25, on a throwaway copy of the local database: the chip on its post, a filter that hides that post, another post's page, Message and Make offer, a list of exactly 8 rules, and the owner's edit and delete dialogs, in dark mode. Light mode is looked at with 4.2. In a pair at 900 px and below, a heading the chip wraps starts its thumbnails about 22 px lower, as a long list name already did.
- One deploy later, remove `counts.swapTheyHave` and `ruleMatches[].swap`, which only tabs from before this change read.
- The owner runs `/pstack:no-comments`, then the diff is reviewed against the specs.
- The owner has a native reader check the ko and ja text.
- Archive after `rule-card-stack`. Before that, compare Rules on a post and Rule counts on a post with what it archived, and the other edited requirements with the main specs.
