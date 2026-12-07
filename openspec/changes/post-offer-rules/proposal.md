## Why

The offer rule "Only offers with what I want" is a switch on the account, so one setting holds every post an owner has, though each post has its own Want. The owner replaced it on 2026-11-23 with a Want item on each post, "Open to other offers", and removed the second switch, "Let people ask for anything I hold", so every ask comes from a post.

A user reported the second reason on 2026-12-02 (`design/backlog.md`, "Trade only within the same set"): "people keep offering objekts of different sets to my objekts but i only want to trade within the same objekts set". Today a want list with a set rule plus the account switch covers an owner who trades one set, and fails for one trading several: the switch is per account, so a give from any set on their Want is taken on any post. Per post, it needs no new feature: one post per set, its Want holding that set's rule, and "Open to other offers" removed, so the post takes only gives of that set. Since `trade-entries` deploy B, a post made in the composer has a Want of its own, rules included.

This was phase 1 of the `trade-rework` roadmap, lifted out on 2026-11-25 to ship on its own. The rest of that roadmap stays on hold, and this change depends on none of it. It was refreshed on 2026-12-02 against `trade-entries` deploys A and B (post-only lists, post numbers, drafts).

## What Changes

- `trade_post.open_to_offers` (default true) stores the Want item "Open to other offers". An open post takes any give; a closed one takes only gives on its Want, rules included, and with no want list, money only. Viewers see the item or "Takes only what's on Want".
- The backfill closes every post of the users who have "Only offers with what I want" on (324 posts of 89 users, read 2026-12-02), so no offer is taken or refused differently on deploy day. Every other post starts open: in the 30 days to 2026-12-02, 72% of the accepted offers whose gives were not yet delivered (42 of 58) held a give off that post's want list (design Production counts).
- The composer shows the item on the preview's Want, a Sell post without a Want included, saved with Post like the description; a draft holds it only until Post (design Decision 3a). Your posts says which posts are closed.
- The builder marks a give off the post's Want "Not on their Want": a warning on an open post, a refusal that blocks Send on a closed one.
- An offer on no post is held to the want lists of the recipient's closed posts (design Open Question 1).
- **BREAKING (product):** asks for objekts outside any post end. An offer to someone with no have or sale post on Trade asks for nothing; it may still give objekts or money. The owner kept this removal on 2026-12-02 (design Open Question 8).
- Account › Trade goes, and `/account/trade` leads to the first account section. The decline nudge closes one post.
- Three deploys and four migrations: dual-write (A, one migration), read the rows (B, the reconcile and a no-op retire, then a worker rebuild), then drop the two `user` columns left, `only_wanted_offers` and `allow_collection_asks` (C, one migration in a run of its own).
- **`/rpc` changes** (design Decision 7). `GET /api/v1/trade/people` only gains `posts[].openToOffers`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: the rule per post, a post for one set, "Not on their Want", no asks outside a post, no collection picker, the per-post nudge.
- `web-account`: no Trade section and no offer rule switches.
- `web-trade-browse`: no asks outside a post; the item on posts, in the composer and in Your posts.
- `api-openapi`: feed posts carry `openToOffers`.
- `web-chat`: an offer to someone with no lists asks nothing.

## Routes

Procedures: `trade.savePost`, `trade.people`, `trade.myPosts`, `trade.myDrafts`, the new `trade.setOpenToOffers`, `offer.create`, `offer.candidates`, `offer.views` (its `post` and `suggestWantedOnly`), `user.setOfferRules`, `user.updateAccount`, `user.currentUser` (own lists, and the session's two fields). `trade.startSide`, `trade.deletePost` and `list.copyInto` are unchanged. Web: `/trade/new`, Browse and Your posts, For you, `/trade/@<handle>` and its post pages, `/trade/@<handle>/offer`, `/account/trade`.

## Non-goals

- Anything else from `trade-rework`: post-owned lots, post-owned Want and rules, sets, ratios, payment methods.
- One open offer per post (design Open Question 7).
- A per-post "people may also ask for objekts I hold" (design Open Question 8, answered 2026-12-02: the 2026-11-23 removal stands).
- Storing the item on a draft before its first Post (design Decision 3a).
- Matching each objekt to its own set inside one mixed post (`design/backlog.md`, not planned).

## Impact

`packages/db`, `packages/api`, `apps/web`. The worker reads the `user` columns through `loadIdentities`, so a worker rebuilt from deploy B's commit must be live before C (design Decision 2). `whole-post-ratio` assumes this change ships first and reads its column (design Decision 10). Every production read is read-only and gated by the owner.
