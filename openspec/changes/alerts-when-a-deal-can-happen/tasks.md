# Tasks

Every task ends with `bun run check` passing at the root, so the tasks can land one at a time. Nothing here writes to production. The root `.env` is production, local runs use `.env.local`, and every production read uses `PGOPTIONS='-c default_transaction_read_only=on'`. Start after `off-trade-posts-stay-silent` is on `main`, and rebase on it (design Spec order). No `git stash`; use a WIP commit.

## 1. API: the fragment, the payload field, the compatible settings

- [x] 1.1 Read `packages/api/docs/trade.md` (Trade matching) and `packages/api/docs/notifications.md` (Notification groups) first.
  - Before any edit, record the text HEAD renders for `offerMatchesWantSql("c", "wf")` (render it with `PgDialect` in a scratch run) for the test below.
  - In `packages/api/src/lib/trade-sql.ts`, add `saleMatchesWantSql(offer, want)`, `(<offer>.list_type = 'sale' AND <want>.match_sale)`, built with `column` like `offersSwapsSql`. Move `offerMatchesWantSql` there from `packages/api/src/services/trade/lists.ts` and rebuild it from `saleMatchesWantSql` with its rendered text unchanged (design Decision 1). Delete it from `lists.ts` with no re-export, and update its two callers: `apps/worker/src/job/want-alerts/pairs.ts` imports it from `@repo/api/lib/trade-sql`, and `packages/api/src/services/trade/matches/candidates.ts` from `../../../lib/trade-sql`.
  - `candidates.ts:141` repeats `p.list_type = 'sale' AND w.match_sale`. Use `saleMatchesWantSql("p", "w")` there only if the rendered statement stays identical; otherwise leave it.
  - In `packages/api/src/schemas/notification.ts`, add `ALERT_REASONS = ["sale", "swap"] as const` with its type, and `reason: z.enum(ALERT_REASONS).optional()` on `alertMatchSchema`. Reword `ALERT_MATCH_DEFAULT`'s comment: it is what `notifications.prefs` reports as `match` until the cleanup, and nothing reads it to choose alerts. Keep `setAlertMatchInputSchema` and `SetAlertMatchInput`.
  - In `packages/api/src/services/notifications.ts`, `notificationPrefs` stops selecting `match` and returns `match` as `ALERT_MATCH_DEFAULT` for both alert types. `setAlertMatch` becomes `setNotificationPref(userId, { type, enabled: choice !== "off" })` and never writes `match` (design Decision 8). The router keeps both procedures unchanged.
  - In `packages/api/docs/notifications.md`, add a short "List alerts" section: For sale alerts at once; a swap match asks Can swap only for a list with `swapPair`, else alerts with no reason; each `latest` match may carry `reason`, while `match` stays the link; `prefs.match` and `setAlertMatch` are kept for one release and the column is unread. In `docs/trade.md`, add `saleMatchesWantSql` only if Trade matching lists the SQL fragments.

  Verify: `packages/api/src/lib/trade-sql.test.ts` pins `saleMatchesWantSql("c", "wf")` and `saleMatchesWantSql()` text, and `offerMatchesWantSql("c", "wf")` against the text recorded from HEAD; `packages/api/src/lib/notification-group.test.ts` shows `mergePayload` keeping each match's `reason` and an old payload with `match` and no `reason` parsing. `bun test packages/api/src/lib/trade-sql.test.ts packages/api/src/lib/notification-group.test.ts` passes. The worker and web compile unchanged. `bun run check` passes.

## 2. Worker: the new verdict

- [x] 2.1 Apply design Decisions 1, 2 and 13:
  - `apps/worker/src/job/want-alerts/pairs.ts`: select `${saleMatchesWantSql("c", "wf")} AS for_sale` in the forward branch and `${saleMatchesWantSql("olf", "c")}` in the reverse one, in place of `partner_sale` and `partner_wants_swaps` (HEAD `:65-66`, `:81-82`, `:96`, `:131-132`; the sibling's `ownMatchListSql` lines stay). `PairRow` and the mapping follow.
  - `apps/worker/src/lib/want-alert-match.ts`: `AlertPair` swaps `partnerSale` and `partnerWantsSwaps` for `forSale`; `AlertList` loses `sale` and `wantsSwaps`; `AlertInput` loses `matches`; `judge` replaces `:102-109` with `forSale` and `mode` as design Decision 2 writes them; `selectAlerts` sets `match.reason` (`swap` for a passed mutual group, `sale` when `forSale`, none otherwise). The `ALERT_MATCH_DEFAULT` import goes.
  - `apps/worker/src/job/want-alerts/context.ts`: drop `listType`, `takesSwaps`, `matchHave`, the `listTradeStateSql` import and the `matches` map. `swapPair` stays as the sibling left it.
  - `apps/worker/src/job/want-alerts/index.ts`: add the heartbeat counters of design Decision 13. `record.ts` is unchanged.
  - `apps/worker/AGENTS.md`, Want alerts: add `saleMatchesWantSql` to `pairs.ts`'s imports (it and `offerMatchesWantSql` now come from `lib/trade-sql.ts`); `context.ts` now uses `sideStateSql`, `matchableListSql` and `ownMatchListSql`, not `listTradeStateSql`. Add one sentence: a For sale match alerts at once, a swap match asks `mutualPartnerIds` only for a recipient list with `swapPair` and otherwise alerts with no reason, and `notification_pref.match` is not read. Keep the sibling's `swapPair` clause, which stays true.

  Verify with `apps/worker/src/lib/want-alert-match.test.ts` as design Decision 11 lists: `bun test apps/worker/src/lib/want-alert-match.test.ts` passes. `bun run check` passes. The SQL is proved in task 4.1 and planned in task 5.1.

## 3. Web: switches and labels

- [x] 3.1 In `apps/web/src/features/account/sections/notifications.tsx`, move the two alert types into `SWITCH_ROWS`, saved through `setPref`. Delete `ALERT_ROWS`, `AlertChoice`, `CHOICE_DESCRIPTION`, the `setAlertMatch` mutation and the `SegmentedChoice` import. In `apps/web/messages/{en,ko,ja}.json`, write the two `_desc` keys and add the three `notification_reason_*` keys (`sale`, `wants_to_buy`, `swap`) with design Decision 10's text, and delete the six `notification_alert_*` keys. Regenerate `apps/web/src/paraglide/` with `bun run --filter web paraglide:compile` or the build; never hand-edit it. Leave Discord format output, the CSV export and the changelog alone (English in every locale). `bun run check` passes.

- [x] 3.2 In `apps/web/src/features/notifications/row-text.ts`, add `alertReasonLabel(notification)`: the label of `latest[0].reason`, or null. `sale` reads `notification_reason_sale` (For sale) on a `want_match` alert and `notification_reason_wants_to_buy` (Wants to buy) on a `have_wanted` one; `swap` reads `notification_reason_swap` on both (design Decision 5). In `notification-items.tsx`, `ListItem` shows it as a muted label after the objekt names; the link at `:269` stays. Verify with `row-text.test.ts` cases for `sale` on each type, `swap`, no reason, and an old row with `match: "mutual"` and no reason: `bun test apps/web/src/features/notifications/row-text.test.ts` passes. `bun run check` passes.

## 4. Local proof

- [x] 4.1 On the local database (`.env.local`), as `localtest1` (recipient) and `localtest2` (lister). Create each local row only with the owner's approval and restore it afterwards. Run the worker's `want-alerts` job locally between steps, then read `notification` and `want_alert_sent` for `localtest1` and the `worker_progress` row `want-alerts`:
  - A Buying only want list in no post with SeoYeon 204Z, and `localtest2` lists it on a Sell only sale list on Trade: one alert labelled For sale, linking to `match=any`. The backlog case.
  - A Sell only sale list, and `localtest2` adds a collection on it to a want list open to buying on Trade: a reverse alert labelled Wants to buy (stored reason `sale`).
  - A want list open to swaps or buying in a Swap post, and `localtest2`, who wants nothing of `localtest1`'s, lists a collection on it on a Sell or swap sale list: For sale on that run, and the entry is not on `mutualRecheck`.
  - Swap posts on both sides that can swap: an alert labelled Can swap, opening For you on Can swap with the list named and `localtest2` listed.
  - A one-sided swap on a list in a Swap post: no alert, the entry on `mutualRecheck`. Then `localtest2` wants something `localtest1` has: the next run alerts, labelled Can swap.
  - A want list in no post, open to swaps, and a one-sided have listing: an alert with no label, linking to `match=any`, and For you there lists `localtest2`.
  - `localtest1` with a stored `match = 'any'` (a local row, with approval). The key above has already alerted, so reusing it proves nothing: first remove the want entry `localtest2` added in the step before, so the swap is one-sided again, then `localtest2` lists a collection on the same posted want list that no earlier step used, on a have list on Trade: no alert, and the entry on `mutualRecheck`.
  - An old tab: call `/rpc/notifications/setAlertMatch` with Off, then Any. `enabled` goes false, then true; `match` never changes; `/rpc/notifications/prefs` returns `match` `mutual`.
  - In the browser (browser-use, own tab, an isolated context for any signed-out pass, sign-in only after hydration), in en, ko and ja: both alert rows are switches, on with no row and off with `enabled = false`, and a toggle survives a reload; the bell shows For sale on a "Someone has what you want" alert, Wants to buy on a "Someone wants what you have" one and Can swap, and an alert from before shows none and keeps its link.

  Record the results in design.md under "Local proof". `bun run check` passes.

## 5. Production gate, deploy and check

- [x] 5.1 Before any deploy, read-only on production. A throwaway script under `apps/worker/tmp/` (gitignored, never committed) renders the old `pairsSql` (at the sibling's commit) and the new one; export `pairsSql` for the run and make it private again after. Inputs come from the `worker_progress` row `want-alerts`, read once.
  - **Connection.** `.env.local` points `DATABASE_URL` at the local database, so the script never takes it from `process.env`. It parses the root `.env` file and takes `DATABASE_URL` by name, sets it before it imports `@repo/db` or any worker code, and never prints, logs or echoes the URL or any part of it. Before its first query it limits the shared pool to one connection (`db.$client.options.max = 1`), since the reused code runs reads in parallel (`context.ts:48` `Promise.all`, `recount.ts:37` and `:73`; the job's `MUTUAL_CONCURRENCY` 4 at `index.ts:179` is not used). It then aborts unless `SELECT current_setting('default_transaction_read_only')` returns `on`. Run it with `PGOPTIONS='-c default_transaction_read_only=on -c statement_timeout=20s'`; for (c)'s read alone it sets `statement_timeout` to `45s` and back to `20s` right after.
  - **Plans.** As design "Production timing": plain `EXPLAIN` diffs for (a), (c), (d) and (f), then `EXPLAIN (VERBOSE)`, where only output column lists may differ.
  - **Timing**, for shapes whose plans match: one warm `EXPLAIN (ANALYZE, BUFFERS)`, then three runs alternating old and new, one statement at a time, (c) on the stored ids, never padded.
  - **Dry run.** (a) is the newest 5,000 ids and (c) the stored recheck ids. Over (a)'s and (c)'s pairs, run the old `loadContext` and `selectAlerts` (sibling commit, stored `match` read) and the new ones in memory. `mutualQuestions` is pure, so count the union of both runs' asks first; above 500 (1,500 by the coordinator's ruling under Stop), stop before asking and report the count. Otherwise ask each once with the real `mutualPartnerIds`, one ask at a time; write nothing. Record, old against new:
    - `pairs` read, and alerts by type and by reason (For sale, Can swap, none), with each reason's share of each type's alerts;
    - mutual asks;
    - distinct `notMutual` entry ids before `nextRecheck`'s cap (the stored list is full at 5,000, so its length shows nothing), split into new arrivals from (a) (ids not on the stored list) and re-reads from (c);
    - how many groups in (a) belong to users who stored Any. Record that the sample is (a)'s window only: re-reads cannot show the "Newly reaching it" side of design Decision 6, and with no Any groups in (a) that side is unmeasured.
  - **Stop** and report to the owner on any of these:
    - a plan difference in (a), (c) or (d) beyond output columns;
    - for (a), (d) or (f), a new median more than 10% above the old one that a 21-run alternating re-sample confirms, or a plan with different buffers;
    - for (c), a new median more than 10% above the old one: no re-sample (about 12 s a run), stop and report;
    - more new arrivals or more re-reads bound for `mutualRecheck`, or more mutual asks, new than old (design Decision 6). Coordinator's ruling, 2026-12-12, confirmed by the owner the same day: more asks new than old is the designed effect (Any users on paired lists) and stops only above +10%; below that it is measured and reported;
    - more than 500 asks in the union. Coordinator's ruling, 2026-12-12, confirmed by the owner the same day: 1,500, since the live rule alone needs about 650. The asks run under a load guard instead: start only at 5 active client backends or fewer; one ask at a time; stop if the first 20 asks' median passes 500 ms or one hits the statement timeout; re-check every 200 asks, and pause or stop above 8;
    - new alerts above 1.5× or below 0.8× old for either type.

  Record plans, medians and dry-run counts in design.md under "Production timing". 5.3 judges against the dry run's ratios and reason shares.

- [ ] 5.2 Before the deploy, with the owner's go-ahead: save the worker's `want-alerts` heartbeat lines, warnings and `Job failed:` lines for the last 24 hours to a local file, since the container's log goes with it on redeploy. Right before the deploy, read the `worker_progress` row `want-alerts` once, read-only, and record the lengths of `recheck` and `mutualRecheck` and the time read: the before values of the two sizes (design Decision 13). Then the deploy (the owner's step): worker and web from one commit. Note the deploy time T. Verify, signed in as the owner's own account (credentials from `.env`, never printed): `/account/notifications` shows two switches in the stored state, and the bell renders older alerts with their old links.

- [ ] 5.3 With the owner's go-ahead, read-only, 24 hours after T, against the saved 24 hours before:
  - **Heartbeat.** Sum `pairs`, `alerts`, `mutual checks`, `rechecked`, `runs`, the new per-type and per-reason counters, the "Can swap recheck list full" dropped counts, the "Can swap check failed" warnings and the `Job failed:` lines; take `most behind` and `slowest run ms` per hour, and `recheck size` and `can swap recheck size` from the last line before T + 24 h. Divide each count by `pairs` from the same lines, and each size by `pairs` summed over the 24 hours before it (design Decision 13). The before sizes are 5.2's stored lengths, plus, for a list at its limit, the dropped count of the last "list full" warning before T, each divided by `pairs` summed over the saved 24 hours. A heartbeat line covers the minutes it names; a gap of more than 65 minutes between lines counts as an hour of 0 runs, since a run that throws prints none. A count with fewer than 20 events in both windows is reported, not judged.
  - **Buying-only want lists.** From buying-only want lists (by the pairs query's rule: their Trade flags, else their own), join `want_alert_sent` on `want_list_id`, the primary key's first column, and count rows and recipients with `created_at >= T`, and in the 24 hours before. Such a key can only be For sale.
  - **Sell only lists.** No index leads with `source_list_id`, so find the entry id at T and at T − 24 h by binary search with primary-key lookups (`SELECT created_at FROM list_entries WHERE id >= $1 ORDER BY id LIMIT 1`). From want entries in each id range, join Sell only lists' entries on `collection_slug`, then look up the full key in `want_alert_sent` with `created_at >= T`. This misses alerts from a Sell only list newly put on Trade; say so in the record.
  - Run each in one read-only transaction with `PGOPTIONS` `statement_timeout=30s`, `EXPLAIN` first, and stop instead of running a plan that scans `want_alert_sent` or `list_entries` sequentially.

  **Pass**, every rate per pair:
  - `alerts` after ÷ before within 0.67× to 1.5× the dry run's new ÷ old alerts ratio;
  - each type's For sale, Can swap and no-label shares of its alerts within 10 percentage points of the dry run's new shares;
  - lower bounds: `alerts for sale` and `alerts can swap` each above 0, with a share of `alerts` at least half the dry run's; `mutual checks` after ÷ before at least half the dry run's new ÷ old asks ratio;
  - upper bounds: `mutual checks`, recheck drops and rechecked each at most 1.1× before; Can swap failures ÷ `mutual checks` at most 1.1× before; `can swap recheck size` at most 1.1× before (design Decision 6: it should not grow); `recheck size` at most 1.5× before (it can grow, Decision 6), and no "Recheck list full" warning after T when the saved 24 hours have none;
  - both reads find alerts after T;
  - at least 11 `runs` in every hour, a missing line counting as 0, and no more `Job failed:` lines than before;
  - `slowest run ms` under 240,000;
  - `most behind` at most 5,000 (one run's batch, `BATCH_SIZE` at `index.ts:32`) on all but isolated hourly lines: never above it on two lines in a row. If the before window breaks this too, report it instead of judging.

  Any miss: report to the owner.

  **Rollback trigger** (tell the owner and recommend reverting at once): `alerts` per pair below 0.3× before over any 3 hours holding at least 1,000 pairs; `alerts can swap` or `alerts for sale` at 0 over any 6 hours in which the dry run's share predicts at least 5; `most behind` above 5,000 and rising for 3 hourly lines in a row; fewer than 9 `runs` an hour for 3 hours, a missing line counting as 0; recheck drops per pair above 1.5× before.

  Record the numbers under "As built" in design.md.

## 6. Docs, backlog and specs

- [ ] 6.1 When the change ships, remove the entry "A buy-only want list never alerts under the default Can swap" from `design/backlog.md`. `packages/api/AGENTS.md`, `apps/web/AGENTS.md` and the root `AGENTS.md` need no change: their conventions, traps and workflow stay. Say so in the completion note. `bun run check` passes, and `bunx oxfmt --check` passes on the edited docs.

- [ ] 6.2 Spec, after the owner archives `off-trade-posts-stay-silent` and before this change archives (design Spec order). Re-diff this change's MODIFIED Want-list alerts and Reverse-direction alerts against `openspec/specs/web-notifications/spec.md` as that archive leaves it, and carry over anything missing. Add MODIFIED deltas, copied whole with every scenario kept by name, for "Alerts leave out a post's lists off Trade" (all nine scenarios) and "A post's lists back on Trade" (all four, "The other list comes back on Trade" included), with design Spec order's rewrites, including the post's own Has in "A list a post follows". "Alerts sent before a list went quiet" needs none. Verify that `openspec validate alerts-when-a-deal-can-happen --strict` passes, and that no requirement or scenario name the sibling added is missing.

## Workflow follow-up

- Archive `off-trade-posts-stay-silent` first (the owner's step), then task 6.2.
- Archive this change once 5.3 is recorded and 6.2 is done.
- Later cleanup, its own change, one release after this one: remove `setAlertMatch` (service, router, input schema and type), `prefs.match` and `ALERT_MATCH_DEFAULT`, then drop `notification_pref.match` in a new migration. Keep `ALERT_MATCHES` and the payload's `match`, since unread notifications are kept without limit (`web-notifications` Retention).
