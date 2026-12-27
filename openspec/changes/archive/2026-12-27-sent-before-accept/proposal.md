# Proposal

## Why

People often send an objekt while the offer is still open. The offer card marks it "Already sent", which reads as if the site has it covered, but only Accept knows what to do with it. Decline, Withdraw and expiry drop the mark without a word, a counter is refused, and the offer is cancelled when the receiver uses the objekt.

On production, 160 offers had such an objekt between 2026-10-26 and 2026-12-27. Of those, 78 became trades and 80 ended without one: 25 expired, 20 declined, 20 withdrawn, 15 cancelled. In 79 of the 80, at least one objekt never went back to its sender. Whether people settled those another way is unknown.

## What Changes

- **Ask first:** Decline and Withdraw on an offer that holds an already sent objekt open a dialog. It says who sent what, that ending the offer returns nothing, and to settle a return in chat. The buttons are Keep offer and Decline anyway (or Withdraw anyway).
- **After it ends:** an offer that ends without a trade, for any reason, keeps the "Already sent" mark, and its card says the objekt was sent before the offer ended and isn't returned automatically.
- **Counter and replace:** a new offer that takes over from the open one may keep an objekt that was already sent. The mark moves to the new offer, and a trade made from it counts that transfer.
- **Receiver uses the objekt:** an offer is no longer cancelled because an objekt that already reached the other party can't be transferred.

Routes: `/messages/$id` (the offer card). The offer builder, `/trade/@{$handle}/offer`, needs no change.

## Non-goals

- Returning an objekt, or starting a trade or a report, for the people.
- Following a sent objekt once the offer has ended.
- Any-serial items, which are never marked as sent.
- A warning in the offer builder when a counter leaves out an objekt that was already sent. The older offer's card keeps the mark and says it.
- The receiver passing the objekt on to somebody else: the offer is still cancelled, and its card now says the objekt was sent.
- New bell texts.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: the dialog, the mark and line on an ended offer, and what a counter or replacement may keep.
- `web-verified-trades`: which open offers upkeep cancels, and from when a transfer counts for a trade.

## Impact

- `apps/web`: `features/offers/` (the card, its sides, one text module) and the strings in en, ko and ja.
- `packages/api`: `services/offer/` (`index.ts`, `items.ts`, `accept.ts`, `verify.ts`) and `lib/offer-rules.ts`.
- `apps/worker`: `job/trade-verifier/offer-upkeep.ts` and `lib/offer-sent.ts`.
- No migration: `offer_item.sent_at` already holds the time.
- **The worker deploys before the web.**
