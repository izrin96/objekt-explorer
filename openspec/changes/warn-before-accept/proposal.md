# Proposal

## Why

Accepting an offer cancels every other open offer that holds one of its objekts. The person pressing Accept is told only afterwards, by a notification for each offer they lost.

It is common. In the local copy of the data, over the 30 days to 2026-12-19, 404 of 4,788 accepts (8%) ended 547 other offers of the person who pressed: 294 they had received and 253 they had sent. Of accepts that ended any, 77% ended one, 16% two, and the largest 14.

## What Changes

- The offer card says, above Accept, which of the viewer's own offers accepting would cancel: "Accepting also cancels your offer with jinsoul.blue." Two are both named. From three, two are named and the rest counted.
- Each name links to that chat. The count links to My trades.
- The two dialogs that Accept can open (a lopsided offer, an offer that brings nothing) say it too, without links.
- Nothing is blocked and no press is added. When nothing would be cancelled, or the site can't tell, the card is as it is today.

It covers the conversation page, `/messages/$id`, the only place an offer can be accepted.

## Non-goals

- Changing what an accept cancels, or bringing offers back when the trade is cancelled.
- Telling the viewer about the other person's offers. No one learns what other members are offering.
- Offers that end after the accept: a copy sent for an "any serial" ask, or an objekt sent outside an offer.
- A warning for the sender. The builder already says "Also in your open offer O-874".
- Naming the objekt the offers share, or marking those offers in My trades.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: what the card and the accept dialogs say before an accept that cancels the viewer's other offers.

## Impact

- `packages/api`: one small read, and the condition that Accept cancels by moves into a function that both use.
- `apps/web`: the offer card, one query, three strings in en, ko and ja.
- No migration, no worker change. The web deploys alone.
