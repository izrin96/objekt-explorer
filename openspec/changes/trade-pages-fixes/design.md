# Design

## Context

`fetchMine` reads open offers, running trades and one page of History, and sorts them into groups by status alone. Whose turn a trade is lives in two places already: `tradeStep` (`schemas/trade-step.ts`) and the Inbox's `readDeals` with `dealFor` (`services/chat/deal.ts`, `schemas/chat-deal.ts`), which also knows who was suggested first, a banned partner, and whether the viewer can still rate. `rowText` and `dealTone` (`features/chat/deal-text.ts`) turn a deal into words and a colour.

On production 58 people are in a running trade and nobody in more than 2, so the groups are short and their limit of 100 never bites.

## Goals / Non-Goals

**Goals:** one rule and one set of words for "whose turn", shared with the Inbox; no new query of our own for it.

**Non-Goals:** see proposal.md.

## Decisions

- **Each My trades row carries its `deal`,** from `readDeals`, as the Inbox's rows do. `dealFor`, today private, is exported and applied to each offer's row, where the Inbox's `dealOf` picks one for a conversation. A third copy of the rule in SQL was the alternative; the two that exist already need a test to stay alike.
- **One call to `readDeals` a page,** with the conversations of the open offers, the running trades, and the History trades that ended within the rating window. It returns a completed or failed trade only while it can be rated, so the mark in History needs no code of its own.
- **The server sorts into the groups,** as now: `needsYou(deal.state)` decides. The order is by `deal.until` for an offer and `accepted_at` plus `TRADE_EXPIRE_DAYS` for a trade.
- **A different copy's own deadline does not count in the order.** It can be sooner than the trade's end. Left out: it would need one more column for a rare case, and the row says "Different copy to decide".
- **`deal` is optional in the browser.** During a deploy a new page can meet an old server; such a row falls back to today's words. `yourTurn` stays in the answer for the same reason the other way round. An old server ignores `history`, so for those minutes Trades and Offers list both kinds.
- **The chip drops "n of m",** since the ring beside it says it. `rowText` gives words and trailing apart; the row keeps the trailing part for "send N" and the hours left only.
- **History's choice goes to the server,** as `history: all | trades | offers`, which leaves out half of the `UNION`. Filtering in the browser would load page after page of offers to find a trade.
- **The choice lives in the address,** as the Inbox's `show` does, with the same chips. Each choice has its own cache entry; the last answer stays on screen while the next loads, so the groups don't flash. The loader must not bring up the page's placeholder on a change of choice.
- **The phone's deadline is the same element in another place,** not a second sentence: label, value and note in one wrapping row, moved by layout. No new text in three languages. Screen readers meet it once.
- **The want-list box groups `stillWantedLines` by list.** The server call does not change: it already takes all of a list's lines at once. Remove gets its name from the message that names the objekt, as the visible word stays "Remove".
- **The stuck card's button opens the dialog the page already mounts.** Whether it shows is the rule `tradeMenuItems` uses, moved into one function both read.
- **`sideStatus` counts only what the viewer can send** for "After you send". You give still reads "You owe this": a stuck objekt stays owed.
- **The placeholder rows move from History to Needs you,** the group now most likely to hold some.

## Risks / Trade-offs

- [A trade where the partner was suggested first is under Needs you, though the advice is to wait] → the Inbox does the same, and its chip says "They send first".
- [`readDeals` takes about 13 ms on the Inbox] → measure `offer.mine` before and after on the local copy, for the account with the most history.
- [Trades ended long ago must not pass through `readDeals`] → only those within `RATE_WINDOW_DAYS`.
- [A long chip crushes the name on a phone, "Waiting for them to decide" in Japanese most of all] → below `sm` the chip may take a line of its own; check all three languages at 320 px.
- [Someone used to In progress looks for a trade there] → the group is right above it, and the count says where it went.
- [Korean and Japanese texts] → few new ones; added to the list for a native reader.

## After the deploy

- Look at My trades and a running trade at 1280 and 390 px, without sending, rating or cancelling.
- A month later: the share of possible ratings given on trades that completed two to four weeks before. Before: 3,256 of 4,298 (76%).

To go back: the old web alone.
