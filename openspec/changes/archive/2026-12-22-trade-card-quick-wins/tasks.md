# Tasks

Every task ends with `bun run check` passing at the root. Nothing here writes to production. No `git stash`.

## 1. Offer rule under the Want strip

- [x] 1.1 `post-block.tsx` passes `note` to the Want side's `SideStrip` when that side has a strip, and renders the post-level `OfferRuleNote` only otherwise; `OfferRuleNote` takes `inStrip` and drops the prefix there; `PostStrip` renders `note` after its tile list.

## 2. Rule count at zero

- [x] 2.1 `rule-tile.tsx` shows "N you have" only when N is above zero.
- [x] 2.2 Delta for `web-trade-browse` "Rule counts on a post", with the zero scenario. `openspec validate trade-card-quick-wins --strict` passes.

## 3. Hover title on strip thumbnails

- [x] 3.1 `strip-tile-title.ts` with `strip-tile-title.test.ts`; `StripTile` sets its `li` title from it.
- [x] 3.2 `apps/web/docs/trade.md` names the new tooltip.

## 4. Proof

- [x] 4.1 Local browser proof, with local data only: a two-sided post at desktop width shows the rule line under the Want strip without "WANT ·"; a post with no Want strip keeps the prefixed line; a zero rule tile has no count; hovering a thumbnail shows "Member No", with the ratio after " · " on a ratio tile. Check Browse, For you, a person page and a post page.
- [ ] 4.2 After the deploy (the owner's step), repeat the check on production, read-only, signed out.
