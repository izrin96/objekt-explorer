# Tasks

Every task ends with `bun run check` (lint, typecheck, test) passing at the root and `bun run build` passing for the packages it touches, so the tasks can land one at a time. Nothing here writes to production. The root `.env` is production; local runs use `.env.local`, and every production read uses `PGOPTIONS='-c default_transaction_read_only=on'`. Start after `alerts-when-a-deal-can-happen` is on `main`, and rebase on it. No `git stash`; use a WIP commit.

## 1. Payload: one post per notification

- [x] 1.1 Read `packages/api/docs/notifications.md` first. In `packages/api/src/schemas/notification.ts`, add `post: z.number().int().nullable().optional()` to `alertPayloadSchema`, with a one-line comment on its three states (design Decision 1). In `packages/api/src/lib/notification-group.ts`, add `onePost(ids)` and give `mergePayload` the batch's post as an argument, merging as Decision 1's list says.

  Verify: `packages/api/src/lib/notification-group.test.ts` covers `onePost` (one id, the same id twice, two ids, an empty batch) and each merge rule: new notification, same post, another post, existing `null`, and an existing payload with no `post` key giving `null`; a payload with `post` absent, `null` and a number each parses. `bun test packages/api/src/lib/notification-group.test.ts` passes.

## 2. API: find the post when the bell lists

- [x] 2.1 Read `packages/api/docs/trade.md` (Trade matching, Trade posts) first.
  - Before any edit, render `postsCte` with `PgDialect` in a scratch run under `apps/worker/tmp/` (gitignored) and save the text.
  - In `packages/api/src/services/trade/feed/query.ts`, turn `postsCte` into `postsCteFor(onTrade: SQL)` and export `postsCte = postsCteFor(onTradeSql)`. Render again: the text must equal the saved one, character for character, so the feed and `apps/worker/src/job/want-alerts/pairs.ts` run the same statement.
  - In `packages/api/src/services/notifications.ts`, after the heads are parsed, collect the alert heads whose payload `post` is a number. When there are any, run one statement (design Decision 4): `postsCteFor(onTradeRowsSql(sql\`${matchableListSql("l")} AND tp.id = ANY(...)\`))`, the posts whose `post_id` is one of them, under `feedWhere({ viewerId: userId, type: "all", slugs: null, slug: null, matches: null, skipHiddenPosts: false })`, selecting `post_id`, `type`, `partner_id`, `user_id` and the anchor's `lists.slug`. Pick the side by the notification's type (Decision 4). Get handles with `fetchAddresses` and `tradeHandle`. Set `postPage: { handle, slug }` on each item that resolves; leave it off otherwise.
  - Add `postPage: z.object({ handle: z.string(), slug: z.string() }).optional()` to the two alert variants of `notificationSchema`, with a comment that it is read live and never stored.

  Verify: the two renders are equal (record both lengths and that `diff` printed nothing in the completion note). `bun run check` passes; the worker's `import-boundary.test.ts` still passes.

## 3. Worker: carry the group's post

- [x] 3.1 In `apps/worker/src/lib/want-alert-match.ts`, add `postId: number | null` to `Alert`, set in `judge` from the group: the shared `postId`, else `null`. In `apps/worker/src/job/want-alerts/record.ts`, keep each group's alerts' `postId`s beside its `matches` and pass `onePost` of them to `mergePayload`. `pairs.ts` is unchanged.

  Verify: `apps/worker/src/lib/want-alert-match.test.ts` adds: a forward alert's `postId` is its pair's `postId`; a reverse one's too; a group of two pairs with two `postId`s gives `null`. `bun test apps/worker/src/lib/want-alert-match.test.ts` passes.

## 4. Web: open the post

- [x] 4.1 Add `apps/web/src/features/notifications/alert-link.ts` with `alertLink(notification)`: `linkOptions` to `/trade/@{$handle}/$slug` from `postPage` when present, else to `/trade/for-you` with `match: payload.match ?? "any"` and `list: payload.list.slug`, as `notification-items.tsx:270-271` does today. `ListItem` spreads it into its `Link`. `rowAction` and the label stay.

  Verify: `apps/web/src/features/notifications/alert-link.test.ts` covers: with `postPage`; without, for `match` `mutual`, `any` and absent. `bun test apps/web/src/features/notifications/alert-link.test.ts` passes.

## 5. Local proof

- [x] 5.1 On the local database (`.env.local`), as `localtest1` (recipient) and `localtest2` and `localtest3` (listers). Create each local row only with the owner's approval and restore it afterwards. Run the worker's `want-alerts` job locally between steps; read `notification.payload` for `localtest1` after each run.
  - `localtest2` lists a collection on `localtest1`'s want list on one post's Has: `post` is that post's id; the bell row opens that post's page, outlined, the objekt ringed.
  - `localtest2` adds a collection on `localtest1`'s have list to one post's Wants: a "Someone wants what you have" row opens that post.
  - A second listing from the same post the same day: one notification, count 2, same `post`.
  - Then `localtest3` lists one: `post` is `null`; the row opens For you with `match` and `list` as before.
  - An unread notification written by the code before this change (no `post` key) that then takes a new match: `post` becomes `null`.
  - With a resolving row: `localtest2` takes the post off Trade, then puts it back; then `localtest1` blocks `localtest2`, then unblocks; then hides the post only. Off Trade and blocked open For you; back on Trade and unblocked open the post; hidden opens the post with Unhide post.
  - `localtest2` edits the post so another list leads it: the row opens the post at the new anchor's slug.
  - In the browser (browser-use, its own tab by target id; an isolated context for any signed-out pass; sign in only after the page has hydrated), in en, ko and ja: the rows above show See matches and open as listed.

  Record the results in design.md under "Local proof". `bun run check` passes.

## 6. Production gate, deploy and check

- [x] 6.1 Before the deploy, with the owner's go-ahead, read-only on production. A throwaway script under `apps/worker/tmp/` takes `DATABASE_URL` from the root `.env` by name (never printed), aborts unless `SELECT current_setting('default_transaction_read_only')` is `on`, and runs with `statement_timeout=5s`. Take the 20 most recently bumped `trade_post` ids and one heavy alert user's id, and run `EXPLAIN (ANALYZE, BUFFERS)` of task 2.1's statement three times. Pass: only index scans on `trade_post`, `lists` and the `feedWhere` lookups, no sequential scan of `trade_post`, `lists` or `list_entries`, and a median under 50 ms. Any miss: stop and report to the owner. Record the plan and times in design.md under "Production plan".

- [ ] 6.2 Deploy worker and web from one commit (the owner's step); note the time T. Then, with the owner's go-ahead:
  - Read-only, 2 hours after T: of `want_match` and `have_wanted` notifications whose `created_at` is after T, how many have a `post` key, how many have a number, and how many have `null`. Pass: every row written after T has the key (a row first written before T and merged after T has `null`). Report the share with a number.
  - Signed in as the owner's own account (credentials from `.env`, never printed; browser-use rules as in 5.1): a row whose `post` is a number and resolves opens that post's page; a `null` row and an older row open For you.
  - Sentry, 24 hours after T: no new issue on `notifications.list`, the bell, or the `want-alerts` job. If the API is traced, `notifications.list` p95 over the 24 hours after T against the 24 hours before; report it.

  Rollback trigger (tell the owner and recommend reverting at once): any error on `notifications.list` that names the new read, or the bell failing to render. Rollback is a revert of both; rows with `post` parse in the old code. Record the results in design.md under "As built".

## 7. Specs after the siblings archive

- [ ] 7.1 After the owner archives `off-trade-posts-stay-silent` and `alerts-when-a-deal-can-happen`, and before this change archives: add MODIFIED deltas for "Alert reasons in the bell" and "Alerts sent before a list went quiet", copied whole from `openspec/specs/web-notifications/spec.md`, every scenario kept by name, with design Spec order's rewrites. Verify: `openspec validate alert-opens-post --strict` passes, and each scenario name of the two requirements is present.

## 8. Docs

- [x] 8.1 `packages/api/docs/notifications.md`, List alerts: add that a payload's `post` names the one post its matches came from (`null` for several, absent before this change), and that `listNotifications` resolves it to `postPage` through `postsCteFor` and `feedWhere`, so the bell opens what the post page shows. `packages/api/docs/trade.md`, Trade matching: add that a read about named posts limits `on_trade` through `postsCteFor`, never by filtering `posts`, since `on_trade` is materialized over every post. No `AGENTS.md` changes: the root, `apps/web`, `apps/worker` and `packages/api` ones keep their conventions, traps and workflow; say so in the completion note. `bun run check` passes, and `bunx oxfmt --check` passes on the edited docs.
