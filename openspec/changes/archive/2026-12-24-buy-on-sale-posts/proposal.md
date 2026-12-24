# Proposal

## Why

There is no way to "buy" on the site. A purchase is a swap offer with an empty You give side and a closed extra called "Add a money top-up". The page knows the price, but the buyer has to carry it into the offer. In the last 14 days, 109 of 359 offers that asked for objekts on a sale post and gave none carried no money at all.

## What Changes

- **You pay.** On a sale post with nothing under You give, the offer page shows an open section "You pay" in place of the closed top-up. It starts in the seller's currency.
- **The amount fills itself.** When every picked objekt has one price, the amount is the asking total, and it follows the picks until the buyer edits it. This reverses "the total never fills itself" from `offer-sale-prices`. Adding an objekt to swap takes a filled amount out again; a typed one stays. Swaps, counters and other posts keep today's top-up.
- **No price to fill.** The amount stays blank. The buyer types one, or presses "Ask for their price", which sends the offer with no money. The seller's card then says "No price named."
- **Buying words.** An objekt opened from a sale post, and a Market listing, offer "Buy for $6.00" or "Name your price". The page is titled "Offer to buy from {name}". Send offer keeps its name.
- **The right payer.** On a Buy post, and when countering an offer that only asked for objekts, a new top-up starts with the other person paying.
- **After accept.** The trade page tells the buyer to pay outside the site, and tells the seller to agree on payment before sending.
- **Accepting for nothing.** Accepting an offer that brings neither objekts nor money asks for confirmation.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: You pay, the asking total and its button, the page title and layout, the payer a top-up starts on, the card with no price, and the confirmation before accepting for nothing.
- `web-trade-browse`: the button on an objekt opened from a sale post.
- `web-objekt-browser`: the button on a Market listing.
- `web-trade-near-matches`: a near match bought from a sale post fills You pay.
- `web-verified-trades`: the payment line on the trade page.

## Routes

Web:

- `/trade/@<handle>/offer`
- `/trade`, `/trade/for-you`, `/trade/@<handle>` and `/trade/@<handle>/<list>`, for the objekt view
- every page that opens the Market tab
- `/messages/<id>`, for the offer card
- `/trade/mine/<id>`

No `/rpc` or `/api/v1` route changes.

## Non-goals

- Telling the seller whether the money meets their price (`offer-shows-the-ask`).
- One price for several objekts (`trade-sets`).
- A "paid" or "received" mark, payment methods, or any check of a payment.
- Prices on Browse tiles, on want alerts or on chat's objekt cards.
- Entry notes in the offer page.
- A new label on the row's Make offer or on Make offer on this post.
- Discord text, the CSV export and the changelog. They stay English.

## Impact

- `apps/web`: `features/offers/` (builder, card, trade page), the Trade objekt note and "+N" sheet, the Market row, the offer route, messages in three languages, `docs/offers.md`.
- `packages/api` and `packages/lib`: the sum behind the asking total moves to a shared pure module. No endpoint, schema or query changes.
- One web deploy. No migration, no worker rebuild. Old tabs and links keep working.
