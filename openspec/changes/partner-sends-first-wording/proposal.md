# Proposal

## Why

At the start of a swap, both people read "Your turn: send" on the trade page. The one who should wait is told three things that disagree: the partner sends first, it is your turn, and the partner sends after you. This is the step where an objekt can be lost, so the page must give one order.

## What Changes

On `/trade/mine/$tradeId`, while both parties give, the partner is suggested to send first and has not sent everything:

- The chip reads "In progress · they send first" in place of "In progress · your turn".
- The title reads "{name} sends first, then you send {objekts}" in place of "Your turn: send {objekts} to {name}".
- The body keeps only "It's a suggestion: nothing stops either of you."
- You get reads "Waiting for them" in place of "After you send".

The other party's page already gives the right order and stays as it is. Once the partner has sent everything, the page reads "Your turn" as today.

## Non-goals

- My trades, the Inbox row and the chat strip keep "Your turn", and the trade keeps counting as one that needs the viewer. They share a step that does not know who was suggested first.
- Who is suggested first, and the 72-hour reminder, do not change.
- Sending is not blocked: the line that names who to send to, and Cancel trade, stay.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-verified-trades`: "Who sends first" says what the banner reads while the partner is suggested first; "You give and You get" says what You get reads then.

## Impact

- `apps/web/src/features/offers/`: `next-step.ts`, `next-step-text.ts`, `next-step-banner.tsx` and their tests.
- `apps/web/messages/`: two new strings in en, ko and ja.
- No API, database or worker change.
