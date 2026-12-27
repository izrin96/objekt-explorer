# Proposal

## Why

72 hours after accept, everyone who still owes an objekt is told "{partner} is waiting for your transfer", with Send now. The trade page may tell the same person to wait. In a copy of production from 2026-12-19, about 29 of 98 reminders went to someone who should not send yet:

| Reader | Reminders | What the trade page says |
|---|---|---|
| Is paid money for what they send | 15 | agree on payment before you send |
| Was not the one suggested to send first in a swap | 9 or 10 | the partner sends first |
| Sent a different copy the partner must decide on | 4 | the partner can accept it |

None was found with a request to cancel open or an objekt that can't be sent. The second can be undercounted, since that mark is removed once the objekt can be sent again.

## What Changes

- The reminder goes only to a party whose turn it is, by the rule the trade page uses.
- A party whose partner is suggested to send first, and has not sent everything, gets none. They are still told when the partner's transfer verifies.
- A party who is paid money reads "Your trade with {partner} is waiting. Agree on payment before you send", and the row's label is Open trade in place of Send now.
- While it is nobody's turn, the reminder is held, and goes out once it is somebody's.
- The Timeline row and How trades work say the reminder goes to whoever's turn it is to send, not to whoever owes.

Routes: the notification bell on every page, and `/trade/mine/$tradeId` (Timeline).

## Non-goals

- A second reminder. A trade is reminded at one moment. Someone skipped then gets none later.
- A reminder to the person who pays, who may owe no objekt.
- Any change to the reminder about a different copy, to Report a problem, or to expiry.
- Whose turn My trades, the Inbox and the chat strip show.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-verified-trades`: "Stalled trades" says who is reminded and when the reminder is held.
- `web-notifications`: "Notification bell and popover" gives a paid party's reminder its own label; a new requirement gives its words.

## Impact

- `packages/api`: the rule for who is reminded (`lib/offer-rules.ts`, `schemas/trade-step.ts`), and one optional field on the stored trade notification.
- `apps/worker`: `job/trade-verifier/trade-reminders.ts`.
- `apps/web`: the notification's text and label, two Timeline texts, and one shared test for who goes first. Strings in en, ko and ja.
- No migration. Deploy the web before the worker.
