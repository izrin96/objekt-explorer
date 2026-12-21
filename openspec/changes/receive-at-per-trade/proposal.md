# Proposal

## Why

An account can link several Cosmo profiles, and a trade already verifies a transfer to any of them. But the partner is told to send to the default profile first, so a user who wants one trade to land on another profile has to move the objekts there themselves afterwards. A user asked for this on 2026-12-22 (backlog: "Choose which linked profile receives a trade").

## What Changes

- On the trade page (`/trade/mine/$tradeId`), a party with two or more linked profiles who gets at least one objekt sees "Receive at" at the head of You get. It starts on their default profile and can be changed while the trade is in progress.
- In the offer builder (`/trade/@{handle}/offer`), the sender gets the same choice at the head of You get. It is saved with the offer and carried onto the trade on accept. A counter-offer's sender picks for their own counter, and an earlier offer's choice does not carry over. Nothing is added to the accept step.
- Once a party has chosen, the partner's next-step card names only that profile under Send to ("Send to rin.alt in Cosmo"). With no choice, Send to stays as today: the default profile, then "or" and each other profile.
- Verification does not change: a transfer to any of the receiver's linked profiles still verifies the leg.
- A change of choice sends no notification and adds no timeline row. The partner's page shows it on its next refresh.
- Each trade starts on the default profile. Nothing is remembered across trades.

## Non-goals

- A receiving profile per want list, per partner or per objekt.
- Narrowing verification to the chosen profile.
- Every linked profile on the trade partner card. It keeps naming the account by its default profile (`web-cosmo-link`, Default profile).
- A choice at accept, or the sender's choice shown on the offer card before accept.
- The public API. Offers and trades are not in `/api/v1`.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-verified-trades`: the next-step card's Send to names the chosen profile, and the trade page offers Receive at.
- `web-trade-offers`: the offer builder offers Receive at to the sender, carried onto the trade on accept.

## Impact

- `packages/db`: a nullable receiving address on `offer`, and one per party on `trade`, in one migration. It runs before the web deploy that reads them. The worker doesn't read them.
- `packages/api`: `createOfferInputSchema` takes an optional receiving address, checked against the sender's linked profiles. Accept carries it onto the trade while that profile is still linked. A new authed mutation sets a party's choice on an in-progress trade. `TradeView` carries the viewer's choice and the profiles they can choose, and the partner's choice.
- `apps/web`: the builder's You get column (`features/offers/builder`), the head of You get on the trade page (`trade-exchange.tsx`), Send to (`next-step-banner.tsx`), and messages in en, ko and ja.
- Unlinking is unchanged. A trade offers only the profiles its party had linked when it was accepted, and those already can't be unlinked while the trade waits on a transfer.
