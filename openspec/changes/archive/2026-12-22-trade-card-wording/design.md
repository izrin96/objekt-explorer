# Design

## Context

Read at `b2190b5b`. `PersonRow` (`person-row-view.tsx`) counted the distinct lists on the person's posts, leaving out empty sides, and passed the text to `TradeHeader`'s `meta`. `PersonRow` is the one component behind Browse, For you, the person page and the post page. The people feed sends every kept post of a person with no per-person cap (`services/trade/feed/query.ts`), and the post page's "Show N more" only hides posts the client already holds.

## Decisions

### 1. The count is `posts.length`

`posts` is `person.posts` as ordered, before the post page drops all but the focused one from view. The count therefore does not move with "Show N more". The empty-side filter and the `isEmptySide` import leave the component, since a post is counted whole.

### 2. Wording of "post" per language

Reused from the nearby strings (`trade_person_more`): ko "게시물 {count}개", ja "投稿 {count} 件" (spaces kept as in the old list string), en "{count} posts".

### 3. The sale-post rule line

`trade_offer_rule_top_up_only` renders for `offerRuleOf` = `top_up_only`: the post is closed (`openToOffers === false`) and holds no want (`feedWantHolds` false). It draws through `OfferRuleNote` (`post-side.tsx`, the post block on Trade rows, person page and post page) and in Your posts (`my-posts.tsx`). The server rule behind it (`web-trade-offers` "An offer held to a post without a want list ... SHALL give no objekts ... only a top-up"): an offer on it gives no objekts, and a money top-up is the only thing it may add. So "money only, no objekts in offers" is true wherever it renders. The line is not limited to Sell posts: a closed post posted with only a have list shows it too, and the rule is the same there.

Chosen: en "Takes money only, no objekts in offers"; ko "제안에서 오브젝트는 받지 않고 돈만 받습니다"; ja "オファーではオブジェクトを受け付けず、お金のみ受け付けます". The en line keeps the "Takes ..." form of its sibling "Takes only what's on Want". The ko and ja words for money are the ones the offer builder already uses ("돈으로만 사려면", "お金だけで買うなら").

### 4. For the archive of `post-offer-rules`

`openspec/specs/` holds no "Offer rule shown on a post" yet. When `post-offer-rules` archives, its requirements "Offer rule shown on a post" and "Offer rule in Your posts" (and its scenarios "Closed with no want list" and "Your posts") quote the old line. They need "Takes money only, no objekts in offers" in place of "Takes no objekts in offers, only a top-up", in the same archive. Its design and tasks quote it too; they stay history.

## Risks

`post-offer-rules` archived before this change would put the old quote into `openspec/specs/`; then this change needs a MODIFIED delta for those two requirements. `design/trade-spec-split.md` (a draft) moves "Trade card" into `web-trade-posts`; if that lands first, retarget this delta's spec directory to that capability.

## Spec order

Archive after the change ships and after `post-offer-rules` is settled; `bun run check` and `openspec validate trade-card-wording --strict` pass first.
