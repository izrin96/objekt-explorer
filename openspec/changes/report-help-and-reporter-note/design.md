# Design

## Context

Reports live in one `report` table (`packages/db/src/schema.ts`): `target_user_id` and `reason` are required, `status` is `open`, `dismissed` or `actioned`, and an optional `trade_id` and `excerpt`. Four reads treat every row as an accusation against its target: `openReportsOf` (`services/moderation/core.ts`, used by `applyModAction` to close every open report on an act, and by `anonymizeUser`), `reportQueue` and `accountDossier` (`services/moderation/reads.ts`), and the 24-hour same-account check in `fileReport` (`services/moderation/report.ts`). `fileReport` already does everything a help request needs: it checks trade membership, snapshots the excerpt and enforces the daily total under an advisory lock.

The only staff-to-user message today is the `sanction` notification, which `applyModAction` inserts for the sanctioned account in its own group. The bell renders unknown types through a `default` branch (`notification-items.tsx`), so a tab from before this change shows a new type without breaking.

## Goals / Non-Goals

**Goals:**
- One table and one filing path for reports and help requests, split by a `kind` column.
- Every existing accusation read filters to `kind = 'report'`, so the partner's console is unchanged by a help request.

**Non-Goals:**
- A message thread between staff and a reporter.
- Reply on the sanction notice or to the reported account.

## Decisions

**A `kind` column on `report`, not a `help_request` table.** Help requests need everything a report row holds (requester, the trade's other party, trade, note, excerpt, status, resolver) plus the same filing path. A second table would duplicate `fileReport`'s excerpt and limit logic and the dossier's trade rendering. The cost is that every accusation read must filter on `kind`; there are four, listed above, and the tasks name each. `target_user_id` stays required and holds the trade's other party, which the console needs to show the trade and which `fileReport`'s membership check already reads. `reason` becomes nullable, with a check that it is set when `kind = 'report'` and null when `kind = 'help'`.

**One open help request per trade per requester, enforced by a partial unique index** on `(trade_id, reporter_id) WHERE kind = 'help' AND status = 'open'`. A race between two sends then fails on the index instead of on a read that both passed. The insert maps the unique violation to a `help_open` refusal.

**Filing goes through a new `moderation.help` procedure** taking `{ tradeId, note, share }`, which resolves the other party and conversation from the trade and calls a shared core of `fileReport`. Extending `moderation.report` was rejected: its input requires `userId` and `reason`, and making them optional would weaken the report path's validation for old tabs and `/api/v1`. The help dialog reuses `report-dialog.tsx`'s note field, share switch and attachment line, without the reason picker; it is a separate component because the reason picker and Also block are the dialog's core and a mode flag would split it in two.

**Close on a help request is its own action**, `moderation.closeHelp`, setting `status = 'dismissed'` with `resolved_by` and an audit row. `applyModAction`'s act form requires a reason shown to the sanctioned user, which has no meaning for a help request.

**Reply is stored on the report row** (`reply`, `replied_at`, `replied_by`), written by `moderation.reply` with `WHERE reply IS NULL` so a second reply updates nothing and is refused. The notification is inserted in the same transaction, type `staff_reply`, group key `staff_reply:<reportId>`, then `publishNotify` runs after commit as for a sanction. Its payload holds `{ reportId, kind, message, about }`: `about` is the reported account's name at the time of the reply for a report, or the trade id for a help request. The name is stored rather than read at list time because the reporter must see what they reported even after the account changes its name or is scrubbed.

**`staff_reply` joins `LISTED_NOTIFICATION_TYPES`, not `NOTIFICATION_TYPES`**, exactly as `sanction` does: listed under All, no preference row, never filtered out by a setting.

**Queue rows.** `reportQueue` returns report rows keyed by target as now, filtered to `kind = 'report'`, plus help rows keyed by requester (`kind = 'help'`, grouped by `reporter_id`), each tagged with its kind. The queue links a help row to `/mod/reports/$userId` with the requester's id; `accountDossier` adds `helpRequests` filed by that account beside `reports` against it. An account with both shows two rows.

**Trade read carries `helpOpen`.** `fetchTrade` returns whether the viewer has an open help request on this trade, so the dialog can show the already-open state before a send. The field defaults to `false` in the output schema, so an event or response from the previous build still parses.

**Report a problem opens at 3 days by changing `REPORT_AFTER_DAYS`** (`schemas/offer.ts`) and nothing else: `canReport`, the trade menu's "Opens on" date, the timeline row (`trade-clock.ts`) and the `not_reportable` message all read it. The reminder (`REMIND_AFTER_HOURS`, 72) and the report opening now fall at the same moment, so the timeline shows two rows with one date; that is accepted rather than merging them, since they say different things. The `offer_stall_body` string names "7 days" in its text and is rewritten by hand in en, ko and ja. Trades already in progress follow the new rule at once, since the check runs on each read.

## Risks / Trade-offs

- [A missed `kind` filter makes a help request read as an accusation] → the tasks list each of the four reads; a pure helper `isAccusation` is not worth it for four SQL predicates, so review checks each by name.
- [Account deletion closes open reports against the deleted user through `openReportsOf`] → with the `kind` filter it leaves help requests about them open; staff close them by hand, which is correct, since the requester may still need help.
- [A reply is shown to the reporter verbatim] → staff write it knowing that; the console labels the field "Sent to <reporter> as written".
- [Notification spam from staff] → one reply per report, and only staff can send one.

## Migration Plan

One Drizzle migration, run before the deploy (expand only):
1. `ALTER TABLE report ADD COLUMN kind text NOT NULL DEFAULT 'report'` with check `kind IN ('report','help')`.
2. Drop `NOT NULL` on `reason` and add `report_kind_reason`: `(kind = 'report') = (reason IS NOT NULL)`. `report_reason` stays as it is, since a CHECK passes on null.
3. Add `reply text` (check `char_length(reply) <= 500`), `replied_at timestamptz`, `replied_by text REFERENCES "user"(id) ON DELETE SET NULL`.
4. Add the partial unique index for open help requests.

The running code writes only reports with a reason, so it satisfies every new check; it never reads `kind`, and no help row exists until the new code ships. Rollback: the new code can be reverted with the columns left in place; a reverted console would list help requests as reports against the partner, so close any open ones before reverting.
