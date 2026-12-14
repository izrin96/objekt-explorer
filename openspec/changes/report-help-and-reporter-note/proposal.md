# Proposal

## Why

A trader who needs staff has only one way in: a report against the other party. On a trade, Report a problem opens 7 days after accept, so in the first week the chat menu's Report is the only door. On 2026-10-30 a user accepted a 7-item opening offer by mistake after one leg had verified, so Cancel was locked. They had to report their partner, who had done nothing wrong, to ask for help. Staff cancelled the trade by hand, then had no way to tell the reporter: closing a report notifies nobody but a sanctioned account.

## What Changes

- **Get help on a trade.** The trade page's actions menu gets "Get help" while the trade is in progress or has failed, from the moment it is accepted. It sends staff a help request with the trade attached, a required note and, on by default, a copy of the conversation. It accuses nobody: it never counts or shows as a report against the partner. One open help request per trade per requester.
- **Help requests in the console.** `/mod/reports` lists open help requests as their own rows, marked Help, under the requester's account. The account page shows the account's help requests, each with its trade, note and excerpt, and a Close action.
- **Reply to the reporter.** On the console's account page, each report or help request offers Reply, once, whether open or closed. The reporter gets the message in the bell as a staff reply, naming what it answers. Closing without a reply stays silent, as today.
- **Report a problem opens after 3 days**, not 7, when the stall reminder goes out; a failed trade can still be reported at once. Of the first 465 completed trades (2026-10-25 to 10-30), 99% finished within 22 hours.
- **A new bell type** for staff replies, listed under All like sanction notices, with no setting to turn it off.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `web-moderation`: adds help requests (filing, limits, how the console shows and closes them) and the one-time reply to a reporter.
- `web-notifications`: adds the staff reply notice.
- `web-verified-trades`: adds Get help to the trade page's actions menu, open from accept; Report a problem opens 3 days after accept.

## Non-goals

- Ending or editing a trade from the console. Staff still fix a trade by hand; this change only lets the trader ask and lets staff answer.
- Cancelling a locked trade by agreement between the two parties. That is a separate change.
- A conversation between staff and the reporter. A reply is one message; the reporter cannot answer it.
- Telling the reporter what action was taken. The reply carries only what staff write.
- Changing trade expiry (14 days). Report a problem stays a report against the other party.

## Routes

- `/trade/mine/$tradeId` (Get help in the actions menu)
- `/mod/reports` and `/mod/reports/$userId` (help rows, help requests, Reply)
- The notification bell on every page

## Impact

- `packages/db`: `report` gains `kind` (`report` or `help`), a nullable `reason` for help requests only, and `reply`, `replied_at`, `replied_by`. One expand-only migration.
- `packages/api`: new `moderation.help`, `moderation.reply` and `moderation.closeHelp`; the four report reads learn `kind`; a new notification type.
- `apps/web`: trade menu item and help dialog, console queue rows, help-request section, Reply dialog, bell item; Paraglide messages in en, ko and ja.
- `REPORT_AFTER_DAYS` 7 → 3, and the "How trades work" text that names 7 days.
