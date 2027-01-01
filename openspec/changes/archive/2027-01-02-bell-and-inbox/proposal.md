# Proposal

## Why

The bell and the Inbox hide what needs an answer.

- **Review stays after the answer.** Of 4,006 rows with Review that people saw in 14 days, 3,586 were on offers already closed, and 746 of those were still unread (production, 2027-01-01).
- **List alerts bury offers and trades.** Nothing says which tab the unread ones are in. Half of the people with unread notifications have 2 or fewer, one in ten has 21 or more.
- **A list alert says things twice:** the same objekt, "can swap", and a See matches button on a row that is itself the link. "14 wants for your list" is hard to read.
- **An offer that ends in 3 hours looks like one with 5 days left,** in the Inbox and on a phone's strip.
- **An ended offer still reads "Sent offer O-25934".** In 30 days, 6,417 conversations ended on an offer that is closed.

## What Changes

On every page with the bell, and on `/messages` and `/messages/$id`:

- Review shows only while the offer is open. Accepting, declining or countering an offer marks your notification of it read.
- The Trades and Lists tabs show their own unread counts.
- A list alert names each objekt once, says "can swap" once, and has no See matches button; the row still opens the matches. Both directions count "matches".
- An open offer with less than 24 hours left shows the time left on its Inbox row, and in place of the status on a phone's strip.
- The Inbox preview says "Sent an offer" when the line below has its number, and "O-25934 · Withdrawn" once it ended.

## Non-goals

- Offers under Needs you in the bell, and a notification before an offer expires. Both are open questions in the audit.
- Marking old notifications read: the 746 unread ones lose Review but stay unread until opened or Mark all read.
- Names and serials on the offer card (Q3 of the audit), and what My trades calls Needs you (Q1).
- A new look for the bell or the Inbox.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-notifications`: when Review shows, answered offers are read, unread counts on the tabs, shorter list alerts.
- `web-chat`: the Inbox preview of an offer, and the time left on the deal line and on a phone's strip.

## Impact

- `packages/api`: the notification list reads the status of the offers on the page; one new read for the tabs' counts; the Inbox statement joins the last message's offer; accept, decline and counter write one more update.
- `apps/web`: `features/notifications/`, `features/chat/`, messages in en, ko and ja.
- No migration, no worker change. An open tab from before keeps working: every new field is optional.
