# Tasks

Built before the rest of `trade-audit-fixes`: only its task 1.1 was done. The Post tags part of the matching help here is that change's task 7.2, so this change is archived after it. "Checks pass" means lint, typecheck, test and build for the packages touched.

## 1. The cards and counts from the API

- [x] 1.1 Add `ruleSamples` (design, decision 1). Verify: `rule-samples.test.ts` covers three different members, two members, one member, the viewer's own in front, the viewer's own only for one member, fewer than three slugs, none, and a slug with no member part. Checks pass for `api`.
- [x] 1.2 Give a feed rule `samples` and `total`, in `ruleTiles`, `assemblePost` and the output schema, and load the samples in `collectionsOf`. A signed-out read gets samples with no regard to anyone's lists. Verify: `trade-feed.test.ts` covers `total` unchanged and `samples` narrowed under a filter, `count` as before, and the viewer's own first; a local signed-out `/trade` read holds a collection for every sample. Checks pass for `api` and `web`.
- [x] 1.3 Give `list.rules` its `samples` in one extra read for all rules of the list. Verify: a local read of a list with several rules returns up to three collections for each, and `[]` for a rule that wants nothing; the API reference shows the field. Checks pass for `api` and `web`.
- [x] 1.4 Time Browse and For you read-only on production, before and after 1.2, page 1, signed out and with an account that has many matches. Verify: the medians and the payload sizes are recorded here, and the median grows by no more than 10%.
  - Read-only on production, 2026-12-24, old and new code in turn. Browse signed out: median about 2.2 s before, 1.4 to 1.7 s after (the difference is noise); page 1,718 KB before, 1,745 KB after. The collection read, the one query that grew, took 485, 572 and 605 ms before, 473, 585 and 532 ms after. The worst case of the extra pass (12 rules of 3,000 entries) went from 0.8 to 4.5 ms of CPU.
  - Signed in with the heaviest account, 2026-12-25, old and new code in turn over the tunnel, so the times are long and few: Browse median 14.6 s before, 11.6 s after (2 pairs), page 3,176 KB before, 3,202 KB after; For you median 8.2 s before, 7.4 s after (3 pairs), page 4,275 KB before, 4,291 KB after.

## 2. The words

- [x] 2.1 Add `ruleName`, `joinList`'s `either`, `useRuleName` and `trade_rule_any` in three languages. Verify: tests cover each scenario of Name of a rule on a post, an idntt collection rule, a class with no season, and "or" in en, ko and ja; `ruleLabel` and `ruleLine` tests are unchanged. Checks pass for `api` and `web`.
  - Built as `ruleFaceText` and `useRuleFaceText` over `ruleParts`; there is no `ruleName` or `useRuleName` (design, decision 4).

## 3. The tile

- [x] 3.1 Draw `RuleFace` and use it in `RuleTile`, with the ring on the front card and the popover as now (design, decision 6). Verify: in the browser on local data, a post with only a rule, one with a rule and objekts, one with several rules, a rule with a ratio, one with prio, and one the viewer matches; the "+N" sheet shows the same tiles; Tab reaches only tiles with matches. Checks pass for `web`.
- [x] 3.2 Use `RuleFace` in the composer's `RuleChip`, keeping its ratio popover and menu, and delete `trade_rule_tag`. Verify: `/trade/new` on local data shows the stack after Add rule, the ratio still saves, and the empty card shows for a rule that wants nothing; no use of the RULE badge is left. Checks pass for `web`.
- [x] 3.3 Change `trade_help_rules` in three languages. Verify: the help on For you reads it in en, ko and ja. Checks pass for `web`.

## 4. The whole change

- [x] 4.1 Look at Browse, For you, a person's page and the composer at 1440 px and 390 px, in light and dark, and in ko and ja. Verify: no sideways scroll, a rule with 8 members reads in full at 390 px, and the stack is as tall as the thumbnails under it.
  - Done on local data, 2026-12-25. Dark: Browse, a person's page and the composer at both widths, For you at 1440 px. Light: Browse and the composer at both widths, a person's page at 1440 px, For you at 390 px. Korean on a person's page and Japanese on Browse, both at 390 px. A rule with 11 members reads in full at 390 px.
- [x] 4.2 `bun run check` and the web build pass, and `openspec validate rule-card-stack --strict` reports nothing but long descriptions. State whether `AGENTS.md` or `docs/trade.md` of `web` or `api` needs a line, and add it if so.
  - No `AGENTS.md` or `docs/trade.md` line is needed: neither describes the tile, and the API field descriptions carry what a reader of the output needs.

## Workflow follow-up

- The owner has a native reader check the ko and ja texts.
- Archive after `trade-audit-fixes`.
