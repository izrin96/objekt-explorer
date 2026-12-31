# Proposal

## Why

A post can say "any 2 for 1", but the site only shows it: an offer that gives less is sent like any other, and the owner has to decline it. The owner of a post who writes a ratio means it, and one who is flexible can leave it out.

## What Changes

- **BREAKING** for senders: a new offer on a post with a ratio of its own is refused when it gives fewer objekts than the ratio asks. Open and closed posts are the same. Giving more is fine.
- A started round counts as full: on 8 for 8, 9 picks ask for 16.
- An objekt's own number wins over the post's, on both sides, and a set counts by its number.
- Any top-up the sender pays lets the offer through.
- The post's owner is never held to it, and neither person is once the owner has countered. A fix is held to it, unless the partner has already answered.
- Nothing is refused when the sum is unclear, such as own numbers on both sides.
- The offer page says what is missing beside Send, and Send is off until it is there. The server checks with the same sum.
- When the ratio changed while the page was open, the picks stay and the page shows the new ratio.
- The composer says under the ratio what it does.
- The line under You get, and what the recipient's card keeps, now give a number in more cases: for uneven picks and beside a give with its own ratio.

## Non-goals

- Enforcing anything on a post with no ratio, a Sell or Buy post, or a Swap post with only Wants. Own numbers stay a hint there.
- A minimum top-up.
- Checking offers that are already open, or checking at Accept.
- A change to the ratio badge on Trade, to matching, or to alerts.
- A notice to owners whose old ratio was copied onto their post.
- Letting a post choose whether its ratio is enforced.

## Routes

- `/trade/@{handle}/offer`: the offer page, for a new offer and a fix.
- `/trade/new` and Edit post: the composer.
- `/messages`: the recipient's offer card, only in the number it reads.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: a new offer meets the ratio of the post it is on; which offers are held to it; the sum with started rounds and own numbers; what the offer page says; what an offer keeps.
- `web-trade-browse`: a post's ratio now refuses offers, and the composer says so.

## Impact

- `packages/api`: `schemas/offer-ask.ts` (the one sum), `schemas/offer.ts` (one refusal reason), `services/offer/` (`ask.ts`, `index.ts`, `fix.ts`, `fix-grants.ts`), `lib/offer-fix.ts`.
- `apps/web`: `features/offers/` (the builder, the refusal's words), `features/trade/composer/` (one line), messages in `en`, `ko` and `ja`.
- Docs of both packages that call a ratio display only.
- No migration, no worker change, and no change to the public API.
- The open change `picker-own-filters` also touches `web-trade-offers` and `web-trade-browse`. The two change no requirement in common.
