# Tasks

Build after `trade-audit-fixes`, on top of its matching help text. "Checks pass" means lint, typecheck, test and build for the packages touched.

## 1. The cards and counts from the API

- [ ] 1.1 Add `ruleSamples` (design, decision 1). Verify: `rule-samples.test.ts` covers three different members, two members, one member, the viewer's own in front, the viewer's own only for one member, fewer than three slugs, none, and a slug with no member part. Checks pass for `api`.
- [ ] 1.2 Give a feed rule `samples` and `total`, in `ruleTiles`, `assemblePost` and the output schema, and load the samples in `collectionsOf`. A signed-out read gets samples with no regard to anyone's lists. Verify: `trade-feed.test.ts` covers `total` unchanged and `samples` narrowed under a filter, `count` as before, and the viewer's own first; a local signed-out `/trade` read holds a collection for every sample. Checks pass for `api` and `web`.
- [ ] 1.3 Give `list.rules` its `samples` in one extra read for all rules of the list. Verify: a local read of a list with several rules returns up to three collections for each, and `[]` for a rule that wants nothing; the API reference shows the field. Checks pass for `api` and `web`.
- [ ] 1.4 Time Browse and For you read-only on production, before and after 1.2, page 1, signed out and with an account that has many matches. Verify: the medians and the payload sizes are recorded here, and the median grows by no more than 10%.

## 2. The words

- [ ] 2.1 Add `ruleName`, `joinList`'s `either`, `useRuleName` and `trade_rule_any` in three languages. Verify: tests cover each scenario of Name of a rule on a post, an idntt collection rule, a class with no season, and "or" in en, ko and ja; `ruleLabel` and `ruleLine` tests are unchanged. Checks pass for `api` and `web`.

## 3. The tile

- [ ] 3.1 Draw `RuleFace` and use it in `RuleTile`, with the ring on the front card and the popover as now (design, decision 6). Verify: in the browser on local data, a post with only a rule, one with a rule and objekts, one with several rules, a rule with a ratio, one with prio, and one the viewer matches; the "+N" sheet shows the same tiles; Tab reaches only tiles with matches. Checks pass for `web`.
- [ ] 3.2 Use `RuleFace` in the composer's `RuleChip`, keeping its ratio popover and menu, and delete `trade_rule_tag`. Verify: `/trade/new` on local data shows the stack after Add rule, the ratio still saves, and the empty card shows for a rule that wants nothing; no use of the RULE badge is left. Checks pass for `web`.
- [ ] 3.3 Change `trade_help_rules` in three languages. Verify: the help on For you reads it in en, ko and ja. Checks pass for `web`.

## 4. The whole change

- [ ] 4.1 Look at Browse, For you, a person's page and the composer at 1440 px and 390 px, in light and dark, and in ko and ja. Verify: no sideways scroll, a rule with 8 members reads in full at 390 px, and the stack is as tall as the thumbnails under it.
- [ ] 4.2 `bun run check` and the web build pass, and `openspec validate rule-card-stack --strict` reports nothing but long descriptions. State whether `AGENTS.md` or `docs/trade.md` of `web` or `api` needs a line, and add it if so.

## Workflow follow-up

- The owner has a native reader check the ko and ja texts.
- Archive after `trade-audit-fixes`.
