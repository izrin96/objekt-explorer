# Proposal

## Why

A person who sells to a Buy post can forget to name a price, and nobody is told. The offer page says "an offer on it asks for nothing", which reads as if money can't be asked for either, and the money fields sit behind a closed button. The offer sends, the buyer's card shows "Nothing" under You give, and Accept makes a trade with no word about payment.

It is common. In the 30 days before 2026-12-24, 195 offers on want posts that buy gave objekts and named no price, against 177 that named one. 71 of the 195 had no note either. 21 became trades and 15 completed, so the harm is confusion, not loss. A buyer who leaves the price out of an offer on a sale post is already covered: the seller reads "No price named."

## What Changes

- On a Buy post that pays, the line under You get says that they want objekts and can pay, and that their objekts can't be asked for here. A partner with no other post keeps today's line, "nothing on Trade to ask for".
- On the offer page, a seller who gives objekts, asks for none, adds no money and writes no note reads "No price named. Add a top-up, or write the price in the note." It sits just above Send, which stays on screen on a phone, and Send says it to a screen reader.
- The buyer's card for such an offer reads "No price named.", or "No price named. Check the note." when it has one. These are the words the seller of a sale post already gets.
- Both new lines follow the post's WTB tag, so they also cover a Swap or Sell post that would pay, where the offer page already says "Leave it empty to sell or give."

Nothing is blocked, and Accept asks no new question.

It covers the offer page, `/trade/@{$handle}/offer`, and the offer card in `/messages/$id`.

## Non-goals

- Making the seller name a price, or choose "Ask what they'd pay".
- Opening the top-up by default on a Buy post. That was settled when Buy posts were built: such a post holds no price to fill, and some people give for free.
- A confirmation when the buyer accepts.
- A want post open to swaps only. It is still called a Buy post on the offer page, keeps today's line, and gets neither new line, since its owner doesn't pay. Its name is a separate backlog item (B2).
- The trade page. It shows a payment line only when the offer holds money, as today.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: the line under You get on a Buy post, a new line for a seller who names no price, and who sees "No price named." on the card.

## Impact

- `apps/web/src/features/offers/`: the offer page's form and post rules, the card's price rule, and their tests.
- `apps/web/messages/{en,ko,ja}.json`: two new strings.
- No API, worker or database change. The post's tags already reach both the offer page and the card.
