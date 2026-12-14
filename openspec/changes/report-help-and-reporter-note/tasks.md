# Tasks

## 1. Schema

- [ ] 1.1 In `packages/db/src/schema.ts`, add to `report`: `kind` (`"report" | "help"`, not null, default `report`), nullable `reason`, `reply` (≤ 500 characters), `repliedAt`, `repliedBy` (`ON DELETE SET NULL`), the checks `report_kind` and `report_kind_reason`, and the partial unique index `report_help_open` on `(trade_id, reporter_id) WHERE kind = 'help' AND status = 'open'` (design, Migration Plan). Run `bun run --filter=@repo/db db:generate` and verify the SQL is expand-only: no column dropped, `reason` only loses `NOT NULL`. Do not run `db:migrate`; applying it is the user's call. Lint and typecheck `@repo/db` (it has no build script).

## 2. Reports stay accusations

- [ ] 2.1 Filter each accusation read to `kind = 'report'`: `openReportsOf` (`services/moderation/core.ts`, which `applyModAction` and `anonymizeUser` use), the 24-hour same-account check in `fileReport` (`services/moderation/report.ts`), and the report rows of `reportQueue` and `accountDossier` (`services/moderation/reads.ts`). Leave the daily total in `fileReport` counting both kinds. Verify by reading each of the four queries after the edit. Since nothing writes `help` yet, also verify with read-only queries on local that the console output is unchanged. Lint, typecheck and test `@repo/api` (it has no build script).

## 3. Filing a help request

- [ ] 3.1 Add `helpInputSchema` in `packages/api/src/schemas/moderation.ts` (`tradeId`, `note` required 1–500 by `messageLength`, `share` default true) and a `help_open` code in the moderation refusals. Split `fileReport` into a shared core (advisory lock, daily total, excerpt, insert) and the report path, then add `fileHelp(me, input)`: read the trade where the viewer is a party, refuse unless it is `in_progress` or `failed`, resolve the other party and the offer's conversation, insert with `kind = 'help'` and `reason` null, and map the unique-index violation to `help_open`. Mount it as `moderation.help` (`authed`). Add a pure `helpAllowed(status)` in `lib/offer-rules.ts` with a test (in progress and failed allowed; completed and cancelled refused). Verify with `bun test` and by reading the insert. Lint, typecheck and test `@repo/api` (it has no build script).
- [ ] 3.2 Add `helpOpen` to `fetchTrade`'s output (`services/offer/trades.ts`), with a schema default of `false`. Verify the trade read on local returns it. Lint and typecheck `@repo/api` (it has no build script).

## 4. Staff reply and Close

- [ ] 4.1 Add `staffReplyPayloadSchema` (`reportId`, `kind`, `message`, `about`: `{ name }` for a report or `{ tradeId }` for help) and `staff_reply` to `LISTED_NOTIFICATION_TYPES` and `notificationSchema` in `schemas/notification.ts`. Verify `listNotifications` lists it under `all` and not under `trades` or `alerts`, by the existing `KIND_TYPES` test or a new one. Lint, typecheck and test `@repo/api` (it has no build script).
- [ ] 4.2 Add `moderation.reply` (`moderator`, `{ reportId, message }` 1–500): in one transaction, `UPDATE report SET reply, replied_at, replied_by WHERE id = ? AND reply IS NULL`, refuse `already_replied` when no row updates, insert the `staff_reply` notification for the reporter with group key `staff_reply:<id>` and `about` read now (the target's current name, or the trade id), write an audit row, then `publishNotify(reporterId)` after commit. Add `moderation.closeHelp` (`moderator`, `{ reportId }`): set an open help request to `dismissed` with `resolved_by`/`resolved_at` and an audit row, notifying no one. Add the new refusal codes with `api_errors_*` or moderation strings in en, ko and ja. Verify both by reading the statements, and read-only on local that a refused second reply writes nothing. Lint, typecheck and test `@repo/api` (it has no build script).
- [ ] 4.3 Extend `reportQueue` with help rows grouped by `reporter_id` and tagged `kind: "help"`, and `accountDossier` with `helpRequests` filed by the account (trade, note, excerpt, status, reply) and `reply`/`repliedAt`/`repliedBy` on each report. Verify against local data that an account with one help request and no reports gives one Help row and an empty `reports`. Lint and typecheck `@repo/api` (it has no build script).

## 5. Web: Get help on the trade page

- [ ] 5.1 Load `vercel-react-best-practices`, `frontend-ui-engineering` and `better-writing`. Add a Get help item to `features/offers/trade-menu.tsx`, shown while the trade is in progress or failed, and a `HelpDialog` in `features/moderation/` reusing `report-dialog.tsx`'s note field, share switch and trade attachment line, without reason or Also block (design, Filing). The dialog states that the request goes to staff and not to the other party, shows the already-open state when `helpOpen` is true, and closes with a toast saying staff will reply in the bell. Add the Paraglide messages in en, ko and ja. Verify in the browser on local (read-only past the request boundary on production) that a trade 10 minutes old with a verified leg shows Get help enabled beside the locked Cancel, that an empty note cannot be sent, and the request `moderation.help` would send. Lint, typecheck and build `web`.

## 6. Web: console and bell

- [ ] 6.1 In `features/moderation/console/`: render Help rows in `queue.tsx` with a Help mark; add a help-requests section to the account page (`reports.tsx` or a sibling) with the trade (reusing `trades.tsx`), note, excerpt, status and Close; add Reply on each report and help request without a reply, a dialog labelled "Sent to <reporter> as written" with a 500-character field, and show a sent reply with its sender and time. Add the Paraglide messages in en, ko and ja. Verify with a staff account on local that a help request reaches the queue as a Help row, that Close removes it, and that Reply sends once and then shows the reply. Lint, typecheck and build `web`.
- [ ] 6.2 Render `staff_reply` in `features/notifications/notification-items.tsx` (and `tone.ts`) as "Your report about <name>" or "Your help request about trade #<id>" with the message, linking a help reply to `/trade/mine/$tradeId`. Add the strings in en, ko and ja and a case to `tone.test.ts`. Verify on local that a reply appears in the bell under All without a reload, in en, ko and ja. Lint, typecheck, test and build `web`.

## 7. Report a problem at 3 days

- [x] 7.1 Set `REPORT_AFTER_DAYS` to 3 in `packages/api/src/schemas/offer.ts`. Update the `canReport` test in `lib/offer-rules.test.ts` (refused at 2 days, allowed at 3) and any 7-day case in `apps/web/src/features/offers/next-step.test.ts`. Rewrite `offer_stall_body` in en, ko and ja to say Report a problem opens after 3 days, with the reminder. Verify with `bun test` in both packages, and in the browser on local that a trade accepted 2 days ago shows "Opens on" the next day and the timeline shows the reminder and Report a problem opens on the same date. Lint and typecheck `@repo/api` (it has no build script); lint, typecheck and build `web`. Shipped in `dcd64423` (2026-12-14) with the code, tests and en, ko and ja text; the browser check was not recorded.

## 8. Integration and docs

- [ ] 8.1 On local, run the whole path with two accounts and a staff account: accept a trade, verify a leg, send a help request, check the partner has no queue row, act on the partner and confirm the help request stays open, reply, and close. Run `bun run check` and `bun run build --filter=web`.
- [ ] 8.2 Update `packages/api/AGENTS.md` with a short section on report kinds: every accusation read filters `kind = 'report'`, help requests are keyed by their requester, and a reply is once per row through `moderation.reply`. State in the task notes that no other package's `AGENTS.md` changed, or update it.

## Workflow follow-up

- The migration runs on local, then staging, then production, each with the user's approval, before the deploy.
- Archive the change after review and the browser checks.
