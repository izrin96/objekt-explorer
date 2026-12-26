# Proposal

## Why

The site can't see payments, and two of its rules still judge a trade as if money didn't exist.

- **Paid, then cancelled.** A buyer pays outside the site. The seller then cancels, or sends nothing until the trade expires. The buyer's page offers no report and no rating, and the seller's reputation doesn't change. On production, 23 of the 42 money trades cancelled by one party were cancelled by the one being paid (read 2026-12-24). Whether anyone had paid is not recorded.
- **Not paid, then blamed.** A seller sends part of a sale, the buyer never pays, and the seller stops, as the page advises. The trade fails, the seller gets "1 unfinished", and only the buyer can rate. This was the one failed money trade there was on 2026-12-24.

## What Changes

A "money trade" is a trade whose offer has a top-up, in either direction.

- **Report a cancelled money trade.** For 14 days after a money trade is cancelled, both people can use Report a problem, with the trade attached. It doesn't matter how it was cancelled: by one of them, by agreement, by expiry, or because an objekt left.
- **The cancelled card says so.** It names the date until which a report can be made.
- **A warning before cancelling.** The Cancel trade and the Accept and cancel dialogs tell the payer to settle money already paid, and the payee to return it, before the trade ends.
- **Nobody is blamed over money.** When a money trade fails and only the person being paid still owed an objekt, neither person gets an unfinished trade. Both can rate, for the usual 14 days.
- **Staff see the money.** A trade attached to a report shows its amount and who was to pay.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-verified-trades`: when Report a problem is offered, what an agreed cancel allows, the cancel dialogs, and fault and rating in a failed money trade.
- `web-moderation`: the money on an attached trade.
- `web-admin`: Repeat breakers follows the new fault rule.

## Routes

- `/trade/mine/<id>`, the trade page
- `/messages/<id>`, the offer to rate
- `/mod/reports/<id>`, a reported account's page
- `/mod/trades`, Repeat breakers
- everywhere a reputation line shows, figures only

## Non-goals

- Recording or checking payments. The site keeps no paid state.
- Rating a cancelled trade, or counting one as unfinished.
- Who sends first, the payment line while a trade runs, and the cancel lock.
- Money trades that fail while the payer alone still owes an objekt, and those where both do: today's rules stay.
- Changing ratings that were already given.
- Reports from chat, and the once-per-24-hours limit.

## Impact

- **API:** `lib/offer-rules.ts`, `services/trade-fault.ts`, `services/chat/deal.ts`, `services/offer/trades.ts` and `trade-view.ts`, `services/moderation/`. The trade read gains one field.
- **Web:** `features/offers/` (the card, the menu, the dialogs, the rating title), `features/moderation/console/trades.tsx`, and messages in three languages.
- **No migration and no worker change.** One web deploy.
- **On deploy:** money trades cancelled in the last 14 days can be reported at once. A past failed money trade stops counting as unfinished for the person who was to be paid.
- **Overlap:** `report-help-and-reporter-note` also modifies Stalled trades. Whichever is archived second merges into the other's text.
