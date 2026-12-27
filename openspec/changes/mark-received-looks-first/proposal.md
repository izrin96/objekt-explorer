# Proposal

## Why

Mark as received closes an objekt by hand, for one that came another way, such as to a friend's profile. Nothing stops a receiver from pressing it while a normal delivery is on its way. The site reads a delivery within a few minutes, and some people press before that.

It costs them something. A trade with an objekt closed by hand doesn't count as verified and takes no ratings. Of the 105 presses until 2026-12-27, 10, in 7 trades, were for an objekt that did arrive the normal way, 8 of them within 8 minutes of the transfer. At least 2 more came 1 and 6 minutes after the partner sent a different copy, which the receiver was then never asked to accept.

It can also hide a missing objekt. The site doesn't know which transfer a press was about. With two copies of one collection owed, the transfer that brought the first can then verify the second, and the trade completes one short. This has not happened in 39,464 legs, and one trade had the shape for it.

## What Changes

- The Mark as received dialog also says to wait a few minutes when the objekt was just sent to a linked profile, since it then shows as verified by itself.
- A press looks for the delivery first, as Cancel trade already does. When the partner's transfer of that collection has arrived and isn't shown yet, on this trade or another between the same two people, the press is refused with a line saying so, and the trade updates by itself.
- While the site can't see the latest transfers, a press is refused with the line Cancel trade uses.
- An objekt that came another way can still be marked.

It covers the trade page, `/trade/mine/$tradeId`.

## Non-goals

- Changing objekts already closed by hand, or giving their trades a verified count or ratings.
- Remembering, for an objekt closed by hand, a transfer read later. The press waits until every earlier block is read, so there is none left to remember.
- Undoing a confirmation.
- A receiver who declines a different copy and then marks the objekt as received. 6 presses did this; it is a separate question.
- Hiding the button while a delivery is on its way: the page can't know that without the same look.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-verified-trades`: when a receiver can confirm a leg, what the dialog says, and what is refused while the indexer is behind.

## Impact

- `packages/api`: `services/offer/confirm.ts`, `trades.ts` and `verify.ts`, `lib/trade-match.ts`, and one new refusal in `schemas/offer.ts`.
- `apps/web`: the dialog, the refusal's text, and 2 new strings in en, ko and ja.
- No migration. Web deploy only.
