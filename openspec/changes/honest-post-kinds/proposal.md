# Proposal

## Why

Three places in Trade say something about a post that isn't true. The audit of 2026-12-24 found them (B2, B3 and B7), and production was counted again on 2026-12-29:

- 96 want posts take swaps, yet the offer page calls each one a Buy post.
- 176 of 1,614 paired posts have one empty side. Their owners get no swap alert on the other side, since the alert waits for a two-way match that can't happen.
- 16 posts with objekts take only money, yet carry the WTT tag and match as swaps.

## What Changes

- On the offer page, a want post open to swaps is no longer called a Buy post. The line under You get says it lists only what its owner wants, and where to go to ask for their objekts. A post open to buying only keeps today's line.
- A swap alert treats a post's empty side as no side. The other side then alerts as a list in no pair does: at once, with no Can swap label.
- In the composer, "Open to other offers" can't be removed from a post that takes swaps while its Wants hold nothing. A line says to add Wants, or to make a Sell post to take only money.

Routes: `/trade/@$handle/offer`, `/trade/new` (New post, Edit post and Post again), and the bell.

## Non-goals

- Asking for objekts from another post while offering on a want post. An offer still asks from one post.
- The "Not on their Want" mark on an objekt that only another of the partner's posts wants.
- Reading "Open to other offers" in tags, matching, near matches or alerts. It would reach the ranking query for 16 posts.
- Changing the 16 posts, or any stored post. A closed post stays closed until its owner opens it.
- Other ways a post can end up closed with no Wants: its Wants emptied by trades or by hand, its lists unpaired, or a closed Sell post switched to Swap.
- A side whose objekts are all on the list but no longer held. It is not empty.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: the line under You get on a want post open to swaps.
- `web-trade-browse`: when "Open to other offers" can be removed in the composer.
- `web-notifications`: an empty side of a post does not hold a swap alert back.

## Impact

- `apps/web/src/features/offers/builder/`: `form.tsx`, `post-choice.ts` and its test.
- `apps/web/src/features/trade/composer/`: `page.tsx`, `preview.tsx`, `offer-rule-item.tsx`, and a new pure module with its test.
- `apps/web/messages/`: en, ko and ja.
- `apps/worker/src/job/want-alerts/context.ts`, and `apps/worker/AGENTS.md`.
- No migration and no API change. The web and the worker deploy in either order.
