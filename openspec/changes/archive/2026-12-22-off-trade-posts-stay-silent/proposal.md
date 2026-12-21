# Proposal

## Why

A user took post `#P-017` off Trade without deleting it. Its own lists still held objekts, so for days they got both match alerts naming "#P-017". A composer post keeps its sides in post-only lists hidden from list management, so the user could not find the source.

Two `web-lists` requirements collide: Show on Trade keeps every off-Trade list in its owner's matches and alerts, while A post's own lists hides post-only lists from management. On production (read-only, 2026-12-12), 77 such lists on off-Trade posts and 39 on drafts hold entries. In 7 days drafts' lists drew 126 alerts to 24 users and off-Trade posts' lists 64 to 11.

## What Changes

- A post's own (post-only) list takes part in its owner's alerts and own matches only while its side is on Trade. Drafts and off-Trade posts send no `want_match` or `have_wanted`.
- Every read of the owner's lists for matching leaves them out, so alert and page agree: For you, Compare with, Can swap and Mutual N, person pages, Browse rings, near matches, Show my matches, and the offer builder's matches and Only what I want. A received offer's "Not on your wants" label and the chat request gate read the same lists.
- Back on Trade, the lists alert again. Off-period matches send nothing, except entries the alert job read in the prior 24 hours or had not read yet, and entries of another account's list that goes on Trade later, unless the match already alerted the other account (design Decision 3).
- Notifications already sent stay; See matches opens For you on all the owner's lists.
- Lists that are not post-only keep today's rules, including lists in posts made before `trade-entries` deploy B. A list a post follows compares and alerts as an unlinked list while the post's own side is off Trade (design Decision 4).
- Your posts' Not on Trade section says what stops alerting.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-lists`: A post's own lists, which override Show on Trade for such a list.
- `web-notifications`: alerts leave out a post's lists off Trade (exceptions in Want-list and Reverse-direction alerts); back on Trade; notifications already sent.
- `web-trade-for-you`: the owner's matches leave out a post's lists off Trade (exceptions in Account-wide matches, A hidden post comes back).
- `web-trade-browse`: the Not on Trade hint.
- `web-trade-offers`: Not on your wants label leaves out a post's want list off Trade.
- `web-chat`: a post's want list off Trade does not list an offer (an exception to Requests).

## Routes

The worker job `want-alerts`. `/rpc` reads of the owner's lists through `resolveTradeSides`, `fetchViewer` or `wantSlugsOf`: `trade.people`, `trade.mutualCount`, `trade.person`, `trade.sideItems`, `trade.listMatches`, `trade.marketMatches`, `trade.profileMatches`, `offer.suggest`, `offer.candidates` and chat post cards. The recipient's want lists in `fetchOffers` (`offer.views`, `offer.mine`, `offer.trade` and chat threads) and in `givesWanted` (`offer.create`). Web `/trade/for-you`, `/trade/@{$handle}` and Your posts on `/trade`.

## Non-goals

- Idle posts: still on Trade, so they keep alerting.
- An opt-in "keep alerting me" for an off-Trade post (the owner decided against it).
- Changing or deleting notifications already sent.
- The offer builder's give-from list picker and Market's marks of the viewer's lists.
- Discord format output, the CSV export and the changelog, which stay English in every locale and never show a post-only list.
- Any migration.

## Impact

- `packages/api`: one predicate in `lib/trade-sql.ts` with Drizzle and pure twins; `resolveTradeSides`, `fetchViewer`, `hasTradeList`, `wantSlugsOf`, `fetchOffers`, `givesWanted`; tests; `docs/trade.md`.
- `apps/worker`: `job/want-alerts/pairs.ts`, `context.ts`, `AGENTS.md`.
- `apps/web`: `features/trade/compare-rule.ts`, `browse-search.ts`, `my-posts.tsx`, messages, `docs/trade.md`.
- A read-only production timing check gates deploy.
