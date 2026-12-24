# Proposal

## Why

A read-only audit of Trade on 2026-12-24 found ten places where a screen says something untrue, or loses something the trader chose, although the right behaviour is already settled. The most urgent went live the same day with `buy-on-sale-posts`: the trade page tells the buyer to pay while the seller has sent nothing, and tells the seller to agree on payment first.

## What Changes

In build order. The first item is wording only and can ship on its own.

- **The payment line.** The buyer is told to agree with the seller when to pay, not to pay now. Both sides then read the same advice.
- **Whose transfer was verified.** After you send, the bell says your transfer is verified. Today it names your partner, who may have sent nothing.
- **Who pays, at the start.** An offer that gives objekts and asks for none starts its top-up on "{name} pays", on every post. In 30 days, 15 of 166 such offers to have and sale posts went out with the giver also paying.
- **The copy you asked for.** Make offer for an objekt keeps its serial when the same copy is also on another of the seller's lists. Any-serial counts are those of the post chosen under Offer on, as the server already counts them.
- **Picking back in a counter.** An objekt they offered counts as theirs again when it is taken out and picked again, as the server already treats it.
- **Post again keeps the post.** Changing its kind or a side before posting keeps its number, name, description and hides. Nothing is deleted before Post.
- **A different copy that was sent stays visible** after the trade ends, with its transaction hash. The page no longer says "Nothing was sent".
- **An alert that opens an empty For you** says that only the selected artists were checked, and where to change them.
- **Buying without a linked profile** says it is for making offers, opens the link steps, and leads back to the post. Accept says which side has no profile.
- **The matching help** names the right lists for WTB and WTT.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-verified-trades`: the payment line; different copies after a trade ends.
- `web-notifications`: whose transfer a verified note names.
- `web-trade-offers`: who a top-up starts with; copies and counts of the chosen post; picking back what they offered; no linked profile.
- `web-trade-browse`: Post again; the empty For you; the matching help.
- `web-cosmo-link`: the way back after linking.

## Impact

- **Routes:** the trade page, `/trade`, `/trade/for-you`, `/trade/new`, the offer page, `/link/connect`, and the bell on every page.
- **Code:** `apps/web` (`features/offers`, `features/trade`, `features/link`, `features/user`, `features/notifications`), `packages/api` (`services/offer`, `services/trade/post.ts`, `lib/trade-settle.ts`, `schemas`), `apps/worker` (trade verifier).
- **Data:** no migration. The verified note gains an optional field; older rows get neutral words.
- **Deploy:** web and worker, in either order.
- **Base:** the archive of `buy-on-sale-posts` must be in `main` first, since these deltas change requirements it added.

## Non-goals

- Reporting or rating a cancelled money trade, and who is at fault when a buyer never paid. These need decisions of their own.
- WTS, WTT and WTB on Offer on, the "Buy post" wording, offers with no price, and swaps on a want post. They are a second spec.
- The sets and the ask comparison, already planned in `trade-sets` and `offer-shows-the-ask`.
- Deleting, on its own page, a list that an off-Trade post follows. It still ends that post.
