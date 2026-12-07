## Why

A user reported that when they make an offer on someone's sale (WTS) post, the offer screen shows no prices. Market shows each objekt's price, so they keep Market open in a second tab and add the prices up by hand before typing a top-up. They asked for each objekt's price in the offer screen, a total added up for them, and an amount they can still change.

Today the offer screen shows a picked objekt's picture, collection and serial, never its price. The server's read behind the You get picker does not read prices at all (design.md, Context).

## What Changes

- **Prices in the You get picker.** While Offer on names a sale post, each objekt in the picker shows the price the seller set on that post, in the post's currency, as the post's "+N" sheet already shows it: a price, "QYOP", "No price", or a range ("RM 10–RM 15") when copies of one collection ask different prices.
- **Prices on what you picked.** Each objekt under You get shows the same price under its card.
- **An asking total.** Under You get, one line adds up the prices: "Asking total: RM 45". Objekts marked QYOP or No price are not added, and the line then says how many were added ("for 3 of 5"). Beside it, the same total in the viewer's own currency, as Market shows a listing.
- **One button to offer that amount.** "Offer RM 45" opens the top-up with that amount, in that currency, paid by the sender. The sender can then change the amount, the currency or who pays, as today. Nothing is filled until the sender presses it.
- **Nothing else changes.** No prices on a have post, a Buy post or You give. The offer card in chat, the counter screen's card and what the server checks stay as they are: the total is help for the sender, never stored and never compared with the amount offered.
- **Hidden serials stay hidden.** On a list that hides serials, a price is shown per collection only, never tied to a copy.

No database change, no new API endpoint, no **BREAKING** change: the builder's existing read of the partner's lists returns the prices beside what it returns today.

Four product decisions are the owner's, each with a recommendation: design.md, Open Questions 1 to 4.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: prices in the You get picker and on You get's picks, the asking total, and the button that offers it as the top-up.

## Routes

Web: `/trade/@<handle>/offer` (Make offer and Counter). `/rpc`: `offer.candidates` (side `theirs`, the whole list without `offset`) gains an optional `salePrices` field. No `/api/v1` route changes.

## Non-goals

- Filling the top-up by itself, or keeping it in step with the picks (Open Question 1 recommends the button).
- Prices on You give, including the seller's own sale objekts when they counter.
- An asking total on the offer card, for either person, or a stored snapshot of it (Open Question 4).
- Checking, warning or blocking when the amount offered is below the asking total.
- Seller notes ("nego") in the builder.
- Discord format output, the CSV export and the changelog: untouched, and they stay English.

## Impact

- `packages/api`: `services/offer/core.ts`, `services/offer/picker/`, new pure `lib/offer-sale-asks.ts`, `schemas/offer.ts`, `docs/offers.md`.
- `apps/web`: the picker, the serial dialog, You get's cards, new pure `features/offers/asking-total.ts`; `stackPriceText` moves to `features/list/list-price.ts`; `en`, `ko`, `ja` messages; `docs/offers.md`.
- Deploy: one web deploy. No migration, no worker rebuild.
