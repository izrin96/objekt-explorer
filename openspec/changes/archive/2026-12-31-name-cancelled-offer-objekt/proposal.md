# Proposal

## Why

When an objekt leaves an open offer, the offer is cancelled and both people read "an objekt in it was traded" or "an objekt in it left its wallet". Nothing says whose it was. The recipient often thinks the sender backed out, when their own objekt went and the sender still has everything they offered.

Of about 14,800 offers made in the 30 days to 2026-12-30, 1,759 ended this way. The sender's objekt had gone in 1,269 of them and the recipient's in 453. Many could go on with one objekt replaced, but the card has no way to do that.

## What Changes

- A cancelled offer names the person and the objekt, to both people, on the card and in the notification:
  - traded in another offer here: "You traded Lynn 312Z #301", "jinsoul.blue traded Lynn 312Z #301";
  - left the wallet: "Lynn 312Z #301 left your wallet", "Lynn 312Z #301 left jinsoul.blue's wallet";
  - no longer transferable: "Your Lynn 312Z #301 can no longer be transferred".
- When several went, one is named and the rest are counted, one line per person: "You traded Lynn 312Z #301 and 2 more". The card marks each one that went.
- When the site can't tell whose wallet an objekt left, and on offers cancelled before this change, today's words stay.
- The newest offer card gets **Fix this offer**, for both people, when the offer was cancelled over an objekt. It opens the offer page with the same offer from the presser's side, minus what can't go when the page opens. They add a replacement or send it as it is. It is a new offer, and the other person must accept it.
- A fix may keep what the other person had already put up, even when it is on none of their lists, as a counter can today. Without this, a recipient could not fix most offers.
- An offer cancelled by a block still says nothing and gets no button. The button never depends on whether a block exists.

It ships in two steps, each merged and deployed alone: the names and marks first, then Fix this offer.

It covers the conversation page `/messages/$id`, the offer page `/trade/@<handle>/offer`, and the notification bell on every page.

## Non-goals

- A warning before Accept that it cancels other offers.
- Keeping the offer open as "needs a change".
- Limiting an objekt to one offer, or a cap on ratios.
- Naming the objekt on offers that are already cancelled.
- The words of a cancelled trade.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: what a cancelled offer's card says and marks, the Fix this offer button, what the offer page opens with, and what a fix may keep.
- `web-notifications`: a cancelled offer's notification names the person and the objekt.
- `web-verified-trades`: the reason of an offer cancelled by the upkeep.

## Impact

- `packages/db`: one migration, a column on `offer_item`.
- `packages/api`: accept, offer notes, the offer view, sending an offer, a new read for the fix, and an optional field on the offer notification payload.
- `apps/worker`: the offer upkeep of the trade verifier.
- `apps/web`: the offer card, the notification text, the offer page, and new strings in en, ko and ja.
- Deploy: step 1 is the migration, then worker and web in either order. Step 2 is the web alone.
