# Design

## Context

See `proposal.md` for the why. The tile is `RuleTile` in `apps/web/src/features/trade/rule-tile.tsx`, drawn above a strip's thumbnails and again at the top of the "+N" sheet (`post-side-strip.tsx`). The composer has its own version, `RuleChip` in `composer/preview-rules.tsx`.

The feed already reads every entry a rule wants. `ruleTiles` (`packages/api/src/lib/trade-feed.ts`) turns them into `count`, `matched` and `matchedSlugs`, and `collectionsOf` (`services/trade/feed/people.ts`) loads the collections the page draws. A rule's own definition reaches the web as `tile.rule`.

## Goals / Non-Goals

**Goals:** one set of words and one stack for the feed, the sheet and the composer; no new query on the feed.

**Non-Goals:** a stack that is a control; any change to matching, counts or the strip's fit.

## Decisions

**1. The cards are chosen by a pure function, `ruleSamples`, in `packages/api/src/lib/rule-samples.ts`.** It takes the wanted entries (`id` and `slug`, in any order) and an optional "the viewer has it" test, and returns up to three slugs: one per member, the viewer's own first, then the highest id. The member is the part of the slug between its first and last hyphen (`divine02-sohyun-103z`), so no collection is loaded to choose. On the local copy, taking the three newest showed one member three times for 72 of 466 rules; one card per member is what the spec asks for instead. The function makes one pass, keeping the best entry per member, because one rule in ten wants about 3,000 objekts or more. Considered: the prio members first. Only 12 rules of 471 have any, and their names are on the tile.

**2. A feed rule gains `samples: string[]` and `total: number`.** `samples` comes from the entries the filters keep, so a filtered feed never shows a card it filtered out. `total` counts the rule's entries before the filters. `count` stays as it is: the strip subtracts it from its copy count (`post-side-strip.tsx`). `collectionsOf` adds the samples to the slugs it loads, in its one existing query. Considered: sending `total` as `count`; that would break "+N" on a narrowed strip.

**3. `list.rules` gains `samples: ValidObjekt[]` for the composer.** `fetchListRules` already works out each rule's collections, so it runs `ruleSamples` on them, their place in the list standing in for the id, and loads all rules' samples in one `fetchCollectionsBySlug`. It lists collections by number, not by when they were added, so the composer can show other cards than Trade; the spec allows that. Considered: the paged `ruleObjekts` call per rule, up to 20 calls to draw one side.

**4. The words come from `ruleParts` in `packages/api/src/schemas/list-rule.ts`,** which `ruleLabel` and `ruleLine` already use and which now returns the artist too. On the web, `ruleFaceText` (`features/trade/rule-face.ts`) turns the parts and the counts into the tile's name, line and prio words. It is pure, so it is tested without a component; `useRuleFaceText` beside it adds the artist's title. `useRuleText` stays for the list page, the rule sheets, "via rule" and the popover's title, where the full definition helps.

**5. `joinList` gains the kind `either`** (`Intl.ListFormat`, `disjunction`) for "SoHyun or Xinyu".

**6. The stack and the words are one component, `RuleFace`, in `rule-tile.tsx`,** used by `RuleTile` and by the composer's `RuleChip`. It draws `ObjektArtwork`, not `ObjektCard`, which is a control. The stack is `aria-hidden`. On a post, several rules on one side sit in a grid of equal columns, at least 12rem each, so their stacks line up from row to row; one rule takes the full width. The composer wraps them, as each has its menu beside it.

| Part | Value |
| --- | --- |
| Card | 2.5rem wide, as a strip's thumbnail |
| Step to the card behind | 0.5rem towards the end side |
| Cards behind | opacity 70% and 45%, over the page colour, so nothing shows through |
| Edge between cards | 1.5px in the page colour, no shadow |
| Gap to the words | 0.625rem |
| Name | `text-sm`, medium, main text colour, ratio chip after it |
| Line | `text-xs`, muted; "N you have" in the success ink, as now |
| Between two rules | 1rem across, 0.5rem down |

The ring (`RING`) moves from the box to the front card. A tile with matches stays the popover's trigger, the whole tile being the target.

**7. Texts.** `trade_rule_tag` is deleted. The line reuses `objekt_count_single`, `objekt_count_multiple`, `trade_list_count_you_have` and `rule_prio_line`. The ko and ja texts are drafts for a native reader.

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `trade_rule_any` (new) | Any {what} | {what} 아무거나 | {what}ならどれでも |
| `trade_help_rules`, last sentence | On a post it shows as one small stack of cards with how many of yours it takes. | 게시물에서는 작은 카드 묶음 하나로 보이고, 내 오브젝트 중 몇 개가 해당하는지 표시됩니다. | 投稿では小さなカードの束1つで表示され、あなたのオブジェクトのうち当てはまる数も示します。 |

**8. Two older requirements keep the words "RULE tile"** (Trade card, and Near matches on a strip in `web-trade-near-matches`). What they say about the tile still holds, and rewriting the long Trade card block for two words would hide this change in its own delta.

## Risks / Trade-offs

- [Someone reads the three cards as the only ones wanted] → the name starts with "Any" and the line gives the count. If offers show the misreading, the cards can be left out without touching the words.
- [The feed gets slower: one more pass over each rule's entries, up to three more collections per rule] → timed read-only on production, before and after, with an account that has many matches. The change does not ship if the median grows by more than 10%.
- [Matching help is edited by `trade-audit-fixes` too] → the delta here starts from that change's text, so `trade-audit-fixes` is archived first.
- [A slug whose member can't be read] → it counts as a member of its own, so the stack still fills.
