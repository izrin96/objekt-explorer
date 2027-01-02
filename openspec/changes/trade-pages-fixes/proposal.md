# Proposal

## Why

My trades and the trade page hide what a trader should do next (counts from production, 2027-01-02).

- **My trades hides the trades that wait for you.** They stand under In progress with the same chip as the rest, and Needs you counts offers only, so the page can say 3 while the Inbox says 10. Of the 70 places people hold in the 35 running trades, 44 still owe an objekt.
- **Finished trades are lost among dead offers.** History holds 23,676 ended offers against 10,313 ended trades, with no way to see one without the other.
- **Nothing in the list says a trade can still be rated.** Rating closes 14 days after a trade ends. Of the 2,149 trades that completed two to four weeks ago, 1,042 of 4,298 possible ratings were never given.
- **On a phone the trade page's deadline falls below the buttons,** at the card's left edge, in its largest type.
- **After a trade, every objekt still on a want list gets a box of its own,** each repeating the same switch and its two lines, though one press acts on the whole list. A screen reader hears several buttons that are only called "Remove".
- **When your objekt can't be sent, the card offers nothing to do.** Ask to cancel is in the menu, below two disabled items. This is rare: 5 trades since October.

## What Changes

On `/trade/mine`:

- Needs you holds every offer and every running trade that waits for you, by the Inbox's own rule, what ends soonest first. In progress keeps the other running trades.
- The chip of an open offer or running trade uses the Inbox's words: "Your turn · send 3", "They asked to cancel", "Waiting for them".
- History gets All, Trades and Offers, kept in the address.
- A trade you can still rate reads "Completed · rate them" in History.
- While the page loads, its placeholder rows stand under the first group, so the list doesn't jump.

On `/trade/mine/$tradeId`:

- On a phone the deadline is one line under the status chip.
- One box per want list: its objekts, a Remove for each that names it, and the switch once.
- When what you owe can't be sent, the card offers Ask to cancel, and You get no longer says "After you send".

## Non-goals

- The number on the My trades tab: it still counts offers to answer and every running trade.
- The bell's Needs you and the Inbox: neither changes.
- Fewer tools on the trade page on a phone (Q5 of the audit), the cancel request's buttons, and the colour of the status card: open questions for the owner.
- A search in History, and moving trades to rate out of it.
- A8 to A13 of the audit.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-trade-offers`: My trades' groups, chips and History.
- `web-verified-trades`: the deadline on a phone, the want-list box, and the card of a trade whose objekt can't be sent.
- `web-trade-browse`: the words for the count on the My trades tab, which stays the same.
- `web-chat`: the Inbox stays as it is; its spec no longer says that My trades lists a set of its own.

## Impact

- `packages/api`: `offer.mine` takes which history to list and returns each row's deal, read by the Inbox's own `readDeals`. No migration.
- `apps/web`: `features/offers/` (`my-trades-view.tsx`, `next-step-banner.tsx`, `next-step.ts`, `still-wanted*.ts(x)`, `queries.ts`), `features/chat/deal-text.ts` (reused), the `/trade/mine` route, messages in en, ko and ja.
