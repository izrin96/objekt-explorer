# Proposal

## Why

A ban or a trade block cancels a person's open offers, but their running trades carry on. The trade page never looks at the partner, so it keeps saying "Your turn: send …" to someone staff have stopped from trading, and the 72-hour reminder says that person is waiting for the transfer. This is audit item C7.

It is rare. On production on 2026-12-27 there had been one trade block, no ban, and one trade that was running when its party was blocked. The blocked party still sent, and the trade completed. A small fix in words is enough.

## What Changes

These hold while a trade runs and the partner still owes objekts:

- **Trade blocked partner:** the banner reads "Let {name} send first", with "Their account can't trade right now. Send only after theirs is verified." The blocked party counts as the one who sends first, so chat already says "They send first" and the reminder goes to them, not the viewer.
- **Banned partner:** the banner turns amber and reads "Don't send to {name}", with "Their account can't trade right now." Then it says the viewer can cancel, or when the trade ends by itself. The chat row and strip say "Don't send", and the exchange heads the viewer's objekts "Don't send these".
- **Money and a ban:** a viewer who pays is told not to pay if they haven't yet. A viewer who sells for money is told to send only if they have already been paid.
- **Reminder:** none goes to a banned person, and none tells the viewer to send in the cases above.

Once everything the partner owes has verified, the page says "Your turn: send …" as today, because from then on holding back counts against the viewer.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-verified-trades`: who sends first when a party is sanctioned; the banner, exchange, payment line and reminder while the partner can't trade.
- `web-chat`: the Don't send state of the deal line and the deal strip.

## Non-goals

- How a trade ends. Cancel, Ask to cancel, the 14-day expiry, fault, ratings and reports stay as they are, and a ban or block still changes no accepted trade.
- Naming the sanction or its reason. The page says only that the account can't trade right now, which a cancelled offer already says.
- A banner for a viewer who has sent everything and pays nothing: "Waiting for {name} to send their part" stays.
- A one-way gift to a sanctioned account, where the partner owes nothing.
- Blocks between two users, chat mutes, and reminders already in the bell.
- What Needs you lists and counts.
- Pushing the new words to an open page the moment staff act; they show on its next read.

## Routes

- `/trade/mine/$tradeId`
- `/messages` and `/messages/$id` (row and strip)
- The notification bell on every page (which reminders are sent)

## Impact

- `packages/api`: the first-sender rule, the trade read, the chat deal read, the reminder rule.
- `apps/web`: the banner, the exchange groups, the deal text, strings in en, ko and ja.
- `apps/worker`: the 72-hour reminder.
- No migration. Web and worker deploy in either order.
