# Design

## Context

See proposal.md (Why) for the problem and the counts. Read on 2026-12-12 on `main` at `02a4ea25`. Code is cited as committed (`git show HEAD:<path>`), since `off-trade-posts-stay-silent` is built, uncommitted, in the same checkout; where that change edits the same lines, this says so.

**How a match becomes an alert today.** The job `want-alerts` is registered at `apps/worker/src/index.ts:141-142` and runs every 5 minutes (`:143`).

1. `fetchPairs` (`apps/worker/src/job/want-alerts/pairs.ts:40-119`) turns each new entry on a side of a listed post (`cand`, `:44-53`) into pairs. A forward pair (`:60-77`) goes to another user's want list, a reverse pair (`:78-94`) to another user's bound have or sale list. A pair exists only when `offerMatchesWantSql` holds (`packages/api/src/services/trade/lists.ts:31-32`): the offer side offers swaps and the want side takes swaps, or the offer side is a sale list and the want side takes buying. The recipient's Open to is the union of its sides on Trade, else the list's own (`list_flags`, `pairs.ts:54-59`); the source's is its post side's (`cand`). Each row carries `partner_sale` (`:65`, `:81`) and `partner_wants_swaps` (`:66`, `:82`). Hidden posts, blocks, trade blocks, sanctions and keys already in `want_alert_sent` are filtered at `:98-116`. The sibling adds `ownMatchListSql` to the two recipient joins (after `:76` and `:91`) and moves the statement into a private `pairsSql`.
2. `loadContext` (`job/want-alerts/context.ts:16-123`) reads each list's flags: `takesSwaps` and `matchHave` (`:25-26`), which only feed `AlertList.sale` and `wantsSwaps` (`:82`, `:84`), and `swapPair` (`:32-42`), true when the list is in a `trade_post` row with another list of the same owner and the two can swap. The sibling adds `ownMatchListSql("p")` to `swapPair` (after `:37`). The `match` of each `notification_pref` row becomes a map (`:117-121`).
3. `judge` (`apps/worker/src/lib/want-alert-match.ts:88-130`) groups pairs by direction and key, drops a group whose type is off (`:101`), and takes the mode, defaulting to `ALERT_MATCH_DEFAULT = "mutual"` (`:102`). Under Can swap it drops a Sell only offer side (`:105`). For a recipient list with no `swapPair` (`:106-109`) it drops the group unless the want side takes swaps, and then judges it as Any. Then the ownership check (`:111`).
4. `mutualQuestions` (`:177-193`) asks `mutualPartnerIds` (`packages/api/src/services/trade/matches/recount.ts:203-215`) once per recipient and list (`:183`), four at a time (`job/want-alerts/index.ts:181-199`). A group that is not yet mutual puts its entries on `mutualRecheck` for 24 hours (`index.ts:132-137`), capped at `MUTUAL_RECHECK_LIMIT` 5,000 (`lib/want-alert-state.ts:5`). Past the cap the oldest are dropped (`want-alert-state.ts:64-70`), never read again, and no `want_alert_sent` row is written. The list is full and dropping today (measured 2026-12-11).
5. `recordRun` writes the key to `want_alert_sent` once and merges the alert into one unread notification per type, list and UTC day (`job/want-alerts/record.ts:45-111`, `packages/api/src/lib/notification-group.ts:10-27`). The payload's `match` is the mode of the run's first alert for that notification (`record.ts:55-61`, `:94-99`), and the bell links with it (`apps/web/src/features/notifications/notification-items.tsx:269`).

**What the default drops.** A buying-only want list against a Sell only list is dropped at `:105`; against a Sell or swap list at `:107`, since a buying-only want list has no `swapPair` and takes no swaps. A user's own Sell only list in reverse is dropped at `:105`. A Sell or swap list against a want list taking both, on a paired list, waits on Can swap although a sale could happen now.

**Can swap.** `mutualPartnerIds` passes a partner only when a pairing joins one of the recipient's Swap post keys to one of the partner's (`packages/api/src/lib/trade-person.ts:54-57`; keys from `viewerPostOf`, `lib/trade-rank.ts:57-76`). Its ask is heavy: `resolveTradeSides` (`recount.ts:32-54`) up to twice (`resolveCompareSides`, `:185-195`), then `recountPartners` (`:60-179`): the candidate read, three more reads and `fetchHoldings`. Both run some of their reads in parallel (`Promise.all` at `:37` and `:73`).

**Settings.** `notification_pref` holds `(user_id, type, enabled, match)` (`packages/db/src/schema.ts:315-329`). `notifications.prefs` returns `enabled` and `match` (`packages/api/src/services/notifications.ts:214-236`); `setAlertMatch` writes both (`:274-285`, `routers/notifications.ts:45-47`, `schemas/notification.ts:150-154`). The section shows a `SegmentedChoice` of Off, Any and Can swap, and `choiceOf` reads `prefs.data.match[type]` (`apps/web/src/features/account/sections/notifications.tsx:94-95`, `:116-127`). Copy: `apps/web/messages/en.json:1032-1042`, ko and ja at the same lines.

## Goals / Non-Goals

**Goals:**

- Remove the choice and keep today's default, except that a sale alerts at once.
- One fact more per pair, computed by the same SQL fragment that decides the pair, so "not For sale" always means "a swap match".
- No break for a tab opened before the deploy, and a rollback that restores every stored choice.

**Non-Goals:**

- Which pairs exist, the filters, ownership, grouping and dedupe. Ordinary lists keep alerting whether or not they are on Trade. The sibling decides the post-only exception.
- Base alert volume and the recheck cap (Decided by the owner, 10).

## Decisions

### Decided by the owner, 2026-12-12

1. Each of `want_match` and `have_wanted` is one On / Off switch, On by default. No Any, no Can swap.
2. A sale listing against a want side open to buying alerts, reason For sale, in both directions.
3. A swap match on a recipient list with a swap pair in a post is judged by the mutual test exactly as today's default (Can swap, else the 24-hour recheck).
4. A swap match on a recipient list with no swap pair alerts as today's "no pair" rule does. No mutual ask, no recheck, no Can swap claim.
5. A Sell or swap list against a want side open to both alerts at once as For sale. The mutual test is never asked only to add a label.
6. No "Open to other offers" reason.
7. Everything else stays as today, including the sibling's silence for a post's own list off Trade.
8. Who notices is Decision 9.
9. One release of compatibility: `prefs` keeps `match` as a constant and `setAlertMatch` stays as an alias that writes only `enabled`. A later cleanup removes both with `notification_pref.match`. No data migration. The worker stops reading `match`.
10. Base volume and the recheck cap are a later change. This change must not grow the recheck list.

### 1. One column per pair: `for_sale`

`lib/trade-sql.ts` gains `saleMatchesWantSql(offer, want)`, `(<offer>.list_type = 'sale' AND <want>.match_sale)`. `offerMatchesWantSql` moves from `services/trade/lists.ts` (`:31-32`) into `lib/trade-sql.ts` beside it and is rebuilt from it, so For you's candidates (`matches/candidates.ts:146`) and the pairs filter run the same SQL. Its rendered text must not change, and only a test can show that: `lists.ts` imports `@repo/db/schema`, which lint bans in a `*.test.ts`, while `trade-sql.ts` imports only `drizzle-orm` and types (`trade-sql.test.ts` already tests it). So `trade-sql.test.ts` pins both fragments' rendered text, `offerMatchesWantSql("c", "wf")` against the string HEAD renders today. The move updates its two callers, `apps/worker/src/job/want-alerts/pairs.ts` (from `@repo/api/services/trade/lists` to `@repo/api/lib/trade-sql`) and `matches/candidates.ts` (from `../lists` to `../../../lib/trade-sql`), and deletes it from `lists.ts`, with no re-export.

`candidates.ts:141` repeats the sale test inline (`p.list_type = 'sale' AND w.match_sale AS sale`). It may use `saleMatchesWantSql("p", "w")` if the rendered statement stays identical; otherwise it stays as it is.

`pairsSql` selects `saleMatchesWantSql("c", "wf") AS for_sale` forward and `saleMatchesWantSql("olf", "c")` reverse, in place of `partner_sale` and `partner_wants_swaps`. The expressions read columns each branch already has, so the plan should not change (the gate checks it). Since a row exists only when `offerMatchesWantSql` holds, a row with `for_sale` false is a swap match.

`AlertPair` swaps `partnerSale` and `partnerWantsSwaps` for `forSale`. `AlertList` loses `sale` and `wantsSwaps`, and `loadContext` drops `listType`, `takesSwaps` and `matchHave`, whose only use they were, and with them `listTradeStateSql`. `swapPair` stays. `AlertInput` loses `matches`.

Alternative: derive For sale in `loadContext` from list-level flags. The source's Open to is per post side and the recipient's a union, and only the pairs query has both per row. Rejected.

### 2. The verdict, in `judge`

Lines `:102-109` become:

```
forSale = group.some(pair => pair.forSale)
mode = !forSale && recipient.swapPair ? "mutual" : "any"
```

`mutualQuestions` and `selectAlerts` keep their code, so the mutual ask and the recheck run on exactly today's path. `selectAlerts` sets the alert's `match.reason`: `swap` for a passed mutual group, `sale` when `forSale`, none otherwise. `Alert.mode` stays and feeds the payload's `match` as today.

Forward, "Someone has what you want", recipient W:

| Offer side | W open to | Today's default | Now, W has a swap pair | Now, W has none |
| --- | --- | --- | --- | --- |
| Have list | Swaps only, Swaps or buying | Can swap test, or Any with no pair | Can swap test | Alert, no label |
| Have list | Buying only | No pair | No pair | No pair |
| Sale, Sell only | Swaps only | No pair | No pair | No pair |
| Sale, Sell only | Swaps or buying | Dropped (`:105`) | For sale | For sale |
| Sale, Sell only | Buying only | Dropped (`:105`) | (cannot have a pair) | For sale |
| Sale, Sell or swap | Swaps only | Can swap test, or Any with no pair | Can swap test | Alert, no label |
| Sale, Sell or swap | Swaps or buying | Can swap test, or Any with no pair | For sale | For sale |
| Sale, Sell or swap | Buying only | Dropped (`:107`) | (cannot have a pair) | For sale |

A Buying only want list never has a swap pair: only a want list on its own may be Buying only (`web-lists` Want list match option), and `swapPair` needs the want half to take swaps (`context.ts:40-41`).

Reverse, "Someone wants what you have", recipient O, source want list W:

| O | W open to | Today's default | Now, O has a swap pair | Now, O has none |
| --- | --- | --- | --- | --- |
| Have list | Swaps only, Swaps or buying | Can swap test, or Any with no pair | Can swap test | Alert, no label |
| Have list | Buying only | No pair | No pair | No pair |
| Sale, Sell only | Swaps only | No pair | No pair | No pair |
| Sale, Sell only | Swaps or buying, Buying only | Dropped (`:105`) | (cannot have a pair) | For sale |
| Sale, Sell or swap | Swaps only | Can swap test, or Any with no pair | Can swap test | Alert, no label |
| Sale, Sell or swap | Swaps or buying | Can swap test, or Any with no pair | For sale | For sale |
| Sale, Sell or swap | Buying only | Can swap test, or dropped (`:107`) | For sale | For sale |

A group of several rows (a list in several posts) is For sale when any row is. "Can swap test" means: alert labelled Can swap when `mutualPartnerIds` passes, else wait on `mutualRecheck`, as today. Every row also passes the unchanged filters, and ownership is checked after the verdict (`unowned`, 24-hour recheck).

A followed list whose own post partner went silent has no swap pair under the sibling's Decision 4, so it alerts by the "has none" column. The sibling already states that, as made under Any. This change keeps the behaviour and only adds the For sale label where it applies.

### 3. A swap match with no pair: no label, link `match=any`

The alert claims only that the other person lists something on the user's list, which the headline already says, so it carries no label. Its link stays `/trade/for-you?match=any&list=<slug>`, where For you's Any lists that person for the named list, as today's default alert does (main spec, Unlinked want list under Can swap). The alert and the page agree.

Alternative: a label such as "One way". For you's One way is a verdict over all lists, and this alert never asks it, so the label could be false. Rejected.

### 4. No Can swap label on a For sale alert

A free label exists only when the same recipient, list and partner was asked for another group in the same run (`mutualKey`, `want-alert-match.ts:57-58`). Using it would label the same listing differently from run to run, and needs a second fact per pair (does the match also swap). Left out. A For sale alert links to `match=any`, where the seller is listed.

### 5. Payload: `match` as today, `reason` beside each match

`alertMatchSchema` (`schemas/notification.ts:33-37`) gains `reason: z.enum(ALERT_REASONS).optional()`, `ALERT_REASONS = ["sale", "swap"]`. The payload is `jsonb`; no migration. `mergePayload` keeps each match whole, so it needs no change, and the record path still writes `match` from `Alert.mode`: `mutual` for Can swap, `any` otherwise. So:

- An old web ignores `reason` (Zod strips unknown keys) and links by `match`, correctly.
- The new web reads old rows with no `reason`: no label, the link they were made with.
- A rollback finds nothing it cannot parse.

`ListItem` keeps its link (`notification-items.tsx:269`) and shows the label of `latest[0].reason`, the same match the link follows, from `alertReasonLabel(notification)` in `row-text.ts`. The stored value stays `sale` in both directions; only the shown label reads the notification's type. On "Someone has what you want" (`want_match`) the other person's list is for sale, so `sale` reads For sale. On "Someone wants what you have" (`have_wanted`) the list for sale is the user's own and the other person buys, so `sale` reads Wants to buy. `swap` reads Can swap on both.

The label sits after all the objekt names, so on a merged notification whose matches have different reasons it reads as applying to all of them, while it names only `latest[0]`'s. Moving it next to the first name would mean splitting the names `ObjektLine` joins with `Intl.ListFormat` per locale, and inserting a label inside a line that truncates on a phone, which hides the names after it. Left as a known limit. A screen reader hears a pause before the label (an `sr-only` ", " beside the `aria-hidden` dot, `notification-items.tsx:298`).

### 6. The Can swap recheck list does not grow

An entry goes on `mutualRecheck` when a group's mode is `mutual` and the partner is not mutual. Old mode `mutual`: type on, stored `match` not `any`, offer side not Sell only, recipient has `swapPair`. New: type on, not `forSale`, recipient has `swapPair`.

- Newly reaching it: swap groups on paired lists of users who stored Any, 17 for `want_match` and 23 for `have_wanted` (2026-12-11).
- No longer reaching it: For sale groups on paired lists of every other user, which today wait: forward, a Sell or swap offer against a paired want list open to both; reverse, the recipient's Sell or swap list posted with a want list against another user's want list open to buying (Swaps or buying, or Buying only).
- No other group moves.

The added set is bounded by those 40 setting rows, about 2% of users with a list for each type (17 of 978, 23 of 1,161); the removed set covers everyone else. The ask count moves the same way. Whether the net is at or below zero is measured, not assumed, by the dry run (tasks 5.1). It cannot read the stored list for this: `mutualRecheck` holds at most 5,000 entries and is full (`want-alert-state.ts:5`, `:69`), so its length reads 5,000 before and after. An entry is kept per entry id (`index.ts:132-137`) and leaves only when none of its groups goes there any more. So the dry run counts distinct `notMutual` entry ids before `nextRecheck`'s cap, old against new, in two parts:

- new arrivals, from (a)'s newest 5,000 ids that are not on the stored list;
- re-reads, from (c), the ids on the stored list.

Re-reads can only shrink: Any users never put an entry there, so (c) holds none of the added set. The added set shows only among new arrivals, and only if an Any user's paired list matched in (a)'s window, which is short. The dry run records how many Any users' groups (a) held; when it holds none, the "Newly reaching it" side is unmeasured, and the record says so, leaving the 40-row bound above as the only limit.

The ownership `recheck` list (limit 20,000, `want-alert-state.ts:4`) can grow. Today a Can swap group whose offer side is Sell only, or whose want side takes no swaps while the recipient has no swap pair, is skipped before ownership is checked (`git show main:apps/worker/src/lib/want-alert-match.ts`, `:105` and `:107`, ahead of the check at `:111`). Under this change every such group is For sale and reaches the check (`want-alert-match.ts:99-102`), so such an entry whose seller holds no tradable copy yet now goes on `recheck` (`index.ts:129-131`) for up to 24 hours. Decision 13 reports both lists' sizes so the 24-hour check can see this.

### 7. Volume

From a 1-in-100 sample on 2026-12-11 (estimated): For sale adds about 987 alerts to 4,432 `want_match` (about +22%) and 261 to 5,149 `have_wanted` (about +5%). The four counts are raw counts in the sample; the full-scale estimate is 100 times each, and the percentages are the same either way. Any users lose one-sided swap alerts on paired lists; not estimated, bounded by the 40 rows above. For sale alerts make no mutual ask and no recheck entry.

### 8. Settings and compatibility

The two alert rows join `SWITCH_ROWS` in `notifications.tsx` and save through `setPref`; `ALERT_ROWS`, `AlertChoice`, `CHOICE_DESCRIPTION`, the `setAlertMatch` mutation and the `SegmentedChoice` import go. For one release:

- `notificationPrefs` returns `match` as `ALERT_MATCH_DEFAULT` (`mutual`) for both types and stops reading the column. An open tab's `choiceOf` keeps working, and the ~91% with no row see what they saw before.
- `setAlertMatch` calls `setNotificationPref` with `enabled: choice !== "off"` and never writes `match`. In an old tab, Off saves off; Any or Can swap saves on and snaps back to Can swap on the refetch.

`ALERT_MATCH_DEFAULT`'s comment says it is only what `prefs` reports. The cleanup change removes `setAlertMatch` (service, router, input schema), `prefs.match`, `ALERT_MATCH_DEFAULT` and the column. `ALERT_MATCHES` stays for the payload.

Since no write touches `match` after the deploy, a rollback restores each user's stored choice exactly.

### 9. What each group notices on deploy

Users with a list, by stored setting, read on 2026-12-11. About 91% (`want_match`) and 92% (`have_wanted`) have no row.

| Stored (`want_match` / `have_wanted`) | Switch | What changes |
| --- | --- | --- |
| No row (889 / 1,072) | On | New For sale alerts: on 2026-12-11, 144 had a buying-only want list matching a listed sale entry, and 307 a Sell only list matching a want list on Trade that takes buying. A Sell or swap listing against a paired list taking both alerts at once instead of waiting on Can swap. |
| Can swap (24 / 16) | On | The same as no row. |
| Any (17 / 23) | On | One-sided swap alerts stop on lists with a swap pair; those wait on Can swap. Sales and lists with no pair alert as before. |
| Off (48 / 50) | Off | Nothing. |

### 10. Copy

`notification_pref_want_match_desc` and `notification_pref_have_wanted_desc` change; `notification_reason_sale`, `notification_reason_wants_to_buy` and `notification_reason_swap` are added; the six `notification_alert_*` keys are deleted. ko uses 합니다체 in a sentence and a noun phrase in a label, and ja ends a sentence with 。 where en ends one with a period. No line asks a question. The labels copy existing wording as new keys: `trade_role_sale`'s ko and ja, `trade_tag_wtb_desc`'s ko and ja (en adds the s, since the label names the other person), and `trade_mutual_only`. `notification_reason_sale` shows on a `want_match` alert and `notification_reason_wants_to_buy` on a `have_wanted` one, both for the stored reason `sale` (Decision 5).

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `notification_pref_want_match_desc` | When someone lists an objekt from one of your want lists that you can buy or swap for. If you posted the list with objekts to trade, a swap alerts only once you can swap with them. | 누군가 내 희망 목록의 오브젝트 중 내가 구매하거나 교환할 수 있는 것을 올릴 때. 그 목록을 교환할 오브젝트와 함께 게시했다면, 교환은 서로 교환할 수 있을 때만 알립니다. | 希望リストのObjektのうち、購入または交換できるものを誰かが出品したとき。そのリストを交換に出すObjektと一緒に投稿した場合、交換はお互いに交換できるときだけ通知します。 |
| `notification_pref_have_wanted_desc` | When someone adds an objekt from your have or sale lists to their want list and can buy it or swap for it. If you posted the list with objekts you want, a swap alerts only once you can swap with them. | 누군가 내 보유·판매 목록의 오브젝트를 희망 목록에 추가하고 그것을 구매하거나 교환할 수 있을 때. 그 목록을 원하는 오브젝트와 함께 게시했다면, 교환은 서로 교환할 수 있을 때만 알립니다. | 所持・販売リストにあるObjektを誰かが希望リストに追加し、購入または交換できるとき。そのリストを希望するObjektと一緒に投稿した場合、交換はお互いに交換できるときだけ通知します。 |
| `notification_reason_sale` | For sale | 판매 중 | 販売中 |
| `notification_reason_wants_to_buy` | Wants to buy | 구매 희망 | 購入希望 |
| `notification_reason_swap` | Can swap | 교환 가능 | 交換できる |

Discord format output, the CSV export and the changelog stay English in every locale and show no alert settings, so they are out of scope.

### 11. Tests

Lint bans database, Redis and server imports in `*.test.ts`, so:

- `packages/api/src/lib/trade-sql.test.ts`: `saleMatchesWantSql` text, with and without an alias, locked to its pure twin `saleMatchesWant` (`schemas/open-to.ts`, beside `offersSwaps`) by a truth table, and `offerMatchesWantSql("c", "wf")` text equal to what HEAD renders (Decision 1).
- `apps/worker/src/lib/want-alert-match.test.ts`: the `describe("selectAlerts, Any or Can swap")` block becomes one test per row of both tables in Decision 2 that has a pair, each row's `forSale` derived from its list type, `takes_swaps` and Open to through `saleMatchesWant`, plus: a For sale group is never asked and never rechecked; a group of two rows is For sale when one row is; a paired swap group that fails goes to `notMutual`; `match.reason` and `mode` agree (`swap` with `mutual`, `sale` or none with `any`); type off is skipped; `alertTally` counts by type and reason. The fixtures lose `partnerSale`, `partnerWantsSwaps`, `sale` and `wantsSwaps`, and default to an unpaired swap (`forSale: false`, no `swapPair`), the path the older forward, reverse, unowned and unhide tests cover on `main`.
- `packages/api/src/lib/notification-group.test.ts`: `mergePayload` keeps each match's `reason`; an old payload with `match` and no `reason` parses.
- `apps/web/src/features/notifications/row-text.test.ts`: `alertReasonLabel` for `sale` on a `want_match` alert (For sale) and on a `have_wanted` one (Wants to buy), `swap`, none, and an old row.

### 12. Caches

No server cache holds alert settings or payloads, and `mutualPartnerIds` reads live (`recount.ts:197-202`). The web refetches `notifications.list` and `notifications.prefs` (`staleTime: 0`). No cache version changes.

### 13. Counters that let the 24-hour check fail

A `want_alert_sent` key names a want list, a source list and a collection, and both directions write that shape, so the table cannot say which type an alert was. It is also about 419 MB with no index on `created_at`. So the job reports what the check needs: the heartbeat (`index.ts:166-182`) gains `alerts want_match`, `alerts have_wanted`, `alerts for sale`, `alerts can swap` (tallied by `alertTally` in `lib/want-alert-match.ts`), `slowest run ms` (the run's own duration), and `recheck size` and `can swap recheck size`, the largest size of each recheck list in the hour (`index.ts:172-173`). A size is counted before `nextRecheck`'s cap (kept plus dropped), since `mutualRecheck` is full and its stored length reads 5,000 whatever happens (Decision 6), and the ownership list can grow (Decision 6). `runs`, `pairs`, `alerts`, `mutual checks`, `rechecked` and `most behind` exist today and give the baseline. `want_alert_sent` is read only for the two groups this change is for, entering through its primary key (tasks 5.3).

Volume runs from about 17k to 500k matches a day, so a ratio of raw counts across two days moves with the day, not the change. The check divides each count by `pairs` from the same lines, the pairs the job read. The before window has none of the new counters, so their split is judged against the dry run's prediction, with lower bounds as well as upper ones, so a broken Can swap or For sale path fails. The two sizes are stocks of up to 24 hours of entries, not counts per line, so each is divided by `pairs` summed over the 24 hours before it; their before value comes from the stored lists read once at T (kept, plus the dropped count of the last "list full" warning before T for a full list), since the before heartbeat has no sizes. A run that throws prints no heartbeat: `flush` runs only at the end of a successful run (`index.ts:176`), and `safeRun` logs `Job failed:` instead (`apps/worker/src/index.ts:43-44`). So an hour with no heartbeat line counts as 0 runs, and `Job failed:` lines are counted.

## Why the first design was dropped

The first design judged every swap match by `mutualPartnerIds` and added an "Open to other offers" reason. A review against HEAD found:

- The mutual test needs a Swap post key on the recipient's side (`trade-person.ts:54-57`, `trade-rank.ts:57-76`), so a watch list in no post could never pass, against the owner's decision that ordinary lists keep alerting.
- Every failed swap would wait on `mutualRecheck`, which is full and drops entries silently.
- The ask is keyed per recipient and list (`want-alert-match.ts:183`), heavy, and repeated every run for up to 24 hours (`index.ts:106-119`).
- Retiring `setAlertMatch` and `prefs.match` would make an open settings tab throw at `notifications.tsx:95`.

Deleted from it: the Open to other offers reason with `offerOpen`, `openOnTrade`, `swapListOnTrade` and the `trade_post` join; Can swap for lists with no pair, and the removal of `swapPair`; a Can swap ask for a label on For sale; several reasons per match; `alertLinkMatch` and the `mergePayload` change; retiring `setAlertMatch` and `prefs.match`; and the accepted growth of the recheck list.

## Risks / Trade-offs

- [The pairs query is hot; a rewritten hot read caused the 2026-11-21 CPU incident.] → One output column replaces two, on columns already joined. Tasks 5.1 compares plans first and stops on any plan change.
- [About +22% `want_match` and +5% `have_wanted` (estimated).] → Below the dry run's 1.5× stop; base volume is the later change.
- [Any users lose one-sided swaps on paired lists, unannounced.] → Open Question 1.
- [Recheck list could still grow if Any users are heavy.] → The dry run counts entries before the cap and stops on growth (Decision 6); if (a)'s window holds no Any groups, the record says that side was not measured.
- [An old settings tab shows Can swap selected after any pick.] → One release; a reload shows the switches.

## Migration Plan

No migration, no backfill, no schema change.

1. `off-trade-posts-stay-silent` deploys first; this change is rebased on it.
2. Read-only production gate and dry run (tasks 5.1). A stop goes to the owner.
3. Deploy worker and web from one commit (the owner's step). Either order is safe: both read and write the same payload shape, and the API keeps both routes.
4. Read-only 24-hour check (tasks 5.3), with its rollback triggers.
5. Rollback: revert and redeploy both. Stored choices are untouched (Decision 8). Rows with `reason` parse in the old web. Alerts the new rule sent stay; alerts it skipped are not sent later.

### Production timing (plan; results go here)

Learned from the sibling's gate: compare plans before timing, and time only matching plans.

- Plans first. Plain `EXPLAIN` of old and new `pairsSql` text (old at the sibling's commit), costs stripped and diffed, for (a) the newest 5,000 ids, `entry` order, limit 10,001; (c) the recheck read on the row's stored `recheck` and `mutualRecheck` ids, never padded; (d) the biggest discoverable list, `list` order, limit 10,001; and (f) the old and new `loadContext` list statement over (a)'s lists. Then `EXPLAIN (VERBOSE)`: only the output column lists may differ. Stop and report if a node, filter or join differs in (a), (c) or (d), which would mean the For sale column changed the pairs plan.
- Then time each matching shape: `EXPLAIN (ANALYZE, BUFFERS)` once warm, three runs, old and new alternating, one statement at a time on one read-only connection.
- `statement_timeout` through `PGOPTIONS`, so every statement is covered: 45 s for (c), which needs about 12 s on the stored ids, 20 s for the rest.
- Judge by plan equality. When a small query ((a), (d) or (f)) crosses 10% on its medians with equal plans and equal buffers, re-sample 21 alternating runs and compare by rank sum, as the sibling did for its (b). The recheck read (c) takes about 12 s a run, so it is never re-sampled: a (c) median more than 10% above old is a stop, reported to the owner.
- Every read goes through one read-only connection to production, opened as tasks 5.1 says: the URL from the root `.env` by name, since `.env.local` points `DATABASE_URL` at the local database.

#### Results, 2026-12-12: (c) passed on a second round; the dry run measured both recheck lists, but no mutual ask ran

Round 1 (below) stopped at (c). Round 2 timed (c) again at a quiet hour and passed it. The first dry run stopped on two of tasks 5.1's stop conditions before any mutual ask was sent. The coordinator then changed both conditions, pending the owner ("Dry run, round 2" below). Round 2 stopped on the new ask load guard after 20 asks, so Can swap alerts are still unmeasured. Everything that needs no ask was measured on three windows. The owner confirmed both rulings on 2026-12-12 and accepted the bounds below with Can swap alerts unmeasured, so tasks 5.1 is closed.

Read-only on production, 01:18 to 01:37 UTC, built as committed here. One connection to each database (main and indexer), each checked for `default_transaction_read_only = on` before its first read; `statement_timeout` 20 s, set to 45 s only around (c) and checked back to 20 s after.

**Inputs**, read once from `worker_progress` `want-alerts` at 01:18 UTC. The cursor was 5,588,766, 22,157 ids behind the newest entry (5,610,923), so the job was about 4.4 batches behind. `recheck` held 5,942 entries and `mutualRecheck` 5,000 (full), 7,263 distinct ids for (c). (a) is ids 5,605,924 to 5,610,923, all above the cursor, so the job had read none of them; old (a) returned 9,979 pairs after the whole-entry cut, the 10,001 limit reached. (d) is list 23473, with 12,504 entries at or below the floor (5,588,766). (f) is (a)'s 596 lists.

**Plans** (plain `EXPLAIN`, costs stripped, old against new):

- (a) 138 lines, (c) 131, (d) 133: identical. `EXPLAIN (VERBOSE)` differs only in `Output:` lines (18, 16 and 18), where `for_sale` replaces `partner_sale` and `partner_wants_swaps`. The For sale column did not change the pairs plan.
- (f) differs as designed: the old statement has two more SubPlans, the `listTradeStateSql` aggregates for `takesSwaps` and `matchHave`, each a bitmap scan of `trade_post` per list. The scan of `lists` and the `swapPair` SubPlan are the same. New does strictly less; not timed, since only matching plans are timed.

**Timing**: `EXPLAIN (ANALYZE, BUFFERS)`, one warm run each, then three runs alternating old and new, one statement at a time.

| Shape | Old runs (ms)          | New runs (ms)          | Medians, old → new       | Pages touched a run (shared hit + read) | Temp pages written |
| ----- | ---------------------- | ---------------------- | ------------------------ | --------------------------------------- | ------------------ |
| (a)   | 11,278, 6,381, 6,992   | 6,353, 6,111, 6,234    | 6,992 → 6,234 (−10.8%)   | 3,283,660 both (±4)                     | 3,796 → 3,732      |
| (d)   | 11,087, 10,580, 11,156 | 11,370, 10,761, 11,698 | 11,087 → 11,370 (+2.5%)  | 6,376,399 both (±71)                    | 7,842 → 7,709      |
| (c)   | 12,942, 11,847, 15,202 | 12,580, 18,663, 23,750 | 12,942 → 18,663 (+44.2%) | 6,204,910 both, every run               | 7,088 → 6,974      |

What the numbers measure:

- The work is the same. Each shape returned the same rows old and new (10,001, 10,001 and 99,460) and touched the same pages to within 71 in every run. Time is bounded by those page touches in the nested loops (3.3M, 6.4M and 6.2M a run, about 27, 52 and 51 GB through shared buffers), plus the pages read from outside shared buffers (7k to 38k a run). New writes about 2% fewer temp pages: its rows carry one boolean instead of two.
- The spread inside one side is larger than the 10% the gate judges: old (a) ran 6.4 to 11.3 s (warm runs 19.9 s old and 18.8 s new), new (c) 12.6 to 23.8 s. New (c)'s two slow runs read 38.5k and 37.1k pages from outside shared buffers, against 24.6k to 29.7k for old's runs. About 15 minutes before, production had 7 to 12 active client backends waiting on BufferMapping and IO, and (a) and (d) passed 20 s as plain statements of the live (old) SQL and were cancelled; at these runs 1 or 2 were active. Plain old (a) then took 11.2 s at the client and 9.2 s under `EXPLAIN (ANALYZE, TIMING OFF)`.
- So the (c) gap fits production load and buffer misses, not the change. Tasks 5.1 still makes a (c) median more than 10% above old a stop with no re-sample, so the gate stopped there.

**(c), round 2**, 01:42 to 01:44 UTC, on the same inputs (read at 01:18), with 1 to 3 active client backends before and after. Same procedure: one warm `EXPLAIN (ANALYZE, BUFFERS)` each, then three runs alternating, 45 s limit, stored ids, never padded.

| Run | Old (ms) | New (ms) | Pages touched | Read from outside shared buffers, old / new |
| --- | --- | --- | --- | --- |
| warm | 13,449 | 11,916 | 6,201,996 / 6,201,991 | 23.6k / 27.2k |
| 1 | 12,195 | 12,720 | 6,201,994 / 6,201,993 | 35.4k / 37.7k |
| 2 | 12,899 | 12,905 | 6,201,993 / 6,201,993 | 34.4k / 36.7k |
| 3 | 12,129 | 12,097 | 6,201,988 / 6,201,988 | 29.0k / 29.8k |

Medians 12,195 → 12,720 ms (+4.3%), under the 10% stop. The ranges overlap (old 12.1 to 12.9 s, new 12.1 to 12.9 s). All 8 runs returned 99,438 rows (22 fewer than round 1: entries on the stored list changed in the 25 minutes between). Every run touched the same pages to within 8. New's first run read 37.7k pages from outside shared buffers in 12.7 s, while round 1's slow new runs read about as many (37k to 38.5k) in 18.7 to 23.8 s. So round 1's gap was I/O waits under load, not the extra reads, and not the column. **(c) passes.**

**Dry run**, stopped before asking. Two runs, one connection to each database, read-only checked first, nothing written, no mutual ask sent.

- Run 1, 01:44 UTC: asks old 647, new 663, union 663, above the 500 cap, so the run stopped before asking, as tasks 5.1 says. Its (c) reads differed by 13 rows (old 99,438, new 99,451, none only in old).
- Run 2, 01:48 to 01:50 UTC, ask-free: the same reads, old (c) read a second time after new, and everything that needs no ask: `unowned`, groups bound for the ask, asks, and alerts other than Can swap. The three (c) reads returned the same 99,487 rows, so run 1's 13 rows were data changing between reads. Pairs judged: 109,480 old and new.

What the sample is. (a), the newest 5,000 ids (5,605,924 to 5,610,923), is every entry of one want list (list 24751, one user). So (a) has only reverse pairs ("Someone wants what you have"), and the 10,001-pair cut reached only part of that list. **The forward type (`want_match`) is unmeasured**: it has 0 alerts other than Can swap, old and new. The job had not read (a): its cursor was 5,603,106 at 01:47 and the newest id 5,636,365. So `want_alert_sent` held no keys from this window, and old and new alert counts are not lowered by the job's own sends.

| Measure | Old | New | Notes |
| --- | --- | --- | --- |
| Mutual asks (recipient and list) | 649 | 664 | +15, all new-only, none old-only; all 15 `have_wanted`, from 209 entries in (a); every recipient stored Any. Partners asked 4,949 → 4,948. |
| Groups bound for the ask | 17 + 43,456 | 17 + 43,669 | `want_match` + `have_wanted`; net +213 |
| Entries bound for the ask, new arrivals ((a)) | 714 | 725 | upper bound on `notMutual` (no ask passed); 11 new-only |
| Entries bound for the ask, re-reads ((c)) | 6,721 | 6,719 | 2 old-only |
| `unowned` entries, (a) | 20 | 20 | the same ids |
| `unowned` entries, (c) | 5,845 | 5,845 | the same ids, all already on `recheck` |
| `have_wanted` alerts, not Can swap | 2,931 (no label) | 5,406 (2,784 For sale, 2,622 no label) | Can swap alerts not counted: no ask was sent |
| Any groups in (a) | 558 of 7,792 groups | | 324 of them swap groups on a list with a swap pair |

Stop conditions tripped (tasks 5.1):

- **More than 500 asks in the union** (663 in run 1, 664 in run 2). Old alone needs 647 to 649. The asks were not split between (a) and (c), but (c) holds about 90% of the entries bound for the ask (6,721 of 7,435). So the cap probably cannot pass while (c) is in the sample, whatever the change does (inferred).
- **More mutual asks new than old**: 649 → 664 (+2.3%). This is Decision 6's "Newly reaching it" side, measured: Any users' swap groups on paired lists. This window holds 558 Any groups because one large want list matched many lists. With no ask, new arrivals bound for `mutualRecheck` are known only as an upper bound: 714 → 725. Whether the 11 new-only entries reach the list depends on asks that were not sent.

What this proves and leaves open:

- **Ownership recheck list**: no growth in this sample. `unowned` is the same 5,865 entry ids old and new, so `recheck` (5,942 at 01:18, 6,446 at 01:47, limit 20,000) gets nothing new from the change here, and the (c) read gets no longer from it. That covers the reverse case: 2,784 new For sale groups against Sell only lists, none newly unowned. The forward case (a Sell only listing whose lister does not hold the objekt, against a buying-only want list) is unmeasured, since (a) has no have or sale entries.
- **Can swap recheck list**: re-reads shrink by 2 entries. New arrivals may grow by up to 11 (1.5% of 714), from Any users only. The net is not proved to be zero or below.
- **Alert volume**: no usable prediction. `have_wanted` alerts other than Can swap rise 1.84×. But they come from one user's want list, and Can swap alerts are missing on both sides. `want_match` is unmeasured. Tasks 5.3 has no predicted ratios or reason shares from this dry run.

Open for the owner: the ask cap (500, below what old alone needs), and whether the +15 asks from Any users stop the change. A dry run that predicts 5.3's ratios needs a window with forward pairs and asks allowed. The window could be a mix of entry ids rather than the newest 5,000.

**Dry run, round 2**, 01:57 to 02:05 UTC, under the coordinator's rulings, confirmed by the owner on 2026-12-12 (also in tasks 5.1, Stop):

1. The ask cap is 1,500 asks in the union, since the live rule alone needs about 650. A load guard replaces the old cap: start only at 5 active client backends or fewer; one ask at a time on the one connection; stop if the first 20 asks' median passes 500 ms or one hits the statement timeout; re-check every 200 asks, and pause or stop above 8.
2. More asks new than old is the designed effect (Decision 6). It is a stop only above +10%; below that it is measured and reported.

An ask is `mutualPartnerIds`: it reads `lists`, `trade_post`, `list_entries`, the For you candidates and holdings (main and indexer). It writes nothing and calls no outside service (read in the code). During the asks the script captured every statement on both connections and checked that each began with `SELECT` or `WITH`; all did.

Windows, old against new on the same rows (every pair of reads returned identical rows, except one read with 2 rows that changed between the reads):

- **(a)+(c)** as before: (a) the 01:18 newest 5,000 ids, still unread by the job (cursor 5,605,537 at 02:02, just below (a)'s first id); (c) the 01:18 stored ids.
- **(m)**: 5,000 ids sampled evenly from the ids above the job's cursor, read at the start of the run. They were unread, so `want_alert_sent` lowers neither side. At 02:02 there were 15,866 unread ids up to 5,641,662. Unread ids fell from 26,433 to 15,866 in 5 minutes while the cursor moved about 1,000, so entries in that range are being deleted. Contents: 4,957 want entries on 7 lists (7 users), 30 have entries on 10 lists (9 users), 1 sale entry and 12 on a general list; 19 lists and 13 users in all. The largest lists are want lists 24751, 24756, 24760 and 17299. Pairs: 2,695 forward, 57,666 reverse. With a single sale entry, (m) cannot show the reviewer's case.
- **(m2)**: the newest 5,000 entries on have and sale lists (ids 5,567,915 to 5,641,710), drawn although (m) had more than 100 forward pairs, because (m) had one sale entry. Contents: 3,864 have entries on 61 lists (46 users), 1,136 sale entries on 10 lists (9 users); the largest are have list 16696 (2,109) and sale list 24711 (1,034). 115,880 forward pairs, no reverse. The job had already read 4,869 of the 5,000, so `want_alert_sent` drops keys it already alerted from both sides. That lowers old's alert count more than new's, so (m2)'s alert ratio is biased toward new and is not used. It does not change `unowned`, since an unowned group is never sent.

**Asks.** The first run (01:57) counted a union of 927, under the cap. Its first 20 asks had a median of 753 ms (max 1,558 ms) with 1 active backend at the start and no timeout. That is above the guard's 500 ms, so it stopped. An ask costs that much on a quiet database, so the guard as set probably cannot pass (inferred). The ask-free rerun (02:02) counted, with no ask sent:

| Window | Asks old → new | New-only | Old-only | Change |
| --- | --- | --- | --- | --- |
| (a)+(c) | 649 → 664 | 15 | 0 | +2.3% |
| (m) | 820 → 850 | 30 | 0 | +3.7% (767 → 797, +3.9%, at 01:57) |
| (m2) | 691 → 698 | 7 | 0 | +1.0% |

All are under the +10% ruling. With (m2) the union is 1,493.

**Recheck lists.** Each run rebuilds each list from that run's entry ids, so one run's net change is new's distinct ids minus old's. With no ask sent, the Can swap figures count every entry sent to the ask: an upper bound, since an entry whose groups all pass leaves the list. The +11 and +49 are entries of users who stored Any (Decision 6).

| Window | Can swap recheck (`notMutual`), old → new | Ownership recheck (`unowned`, with `selectUnhides`'), old → new |
| --- | --- | --- |
| (a)+(c) | 7,435 → 7,444: +11 arrivals, −2 re-reads (at most) | 5,865 → 5,865, the same ids |
| (m) | 3,775 → 3,824: +49 (at most) | 91 → 92: +1 |
| (m2) | 3,711 → 3,711 | 15 → 15, the same ids |

- **Can swap recheck** (limit 5,000; stored 5,000 at 02:02, full). Old alone sends more than the limit each run at the upper bound, so the list stays full and growth shows as more dropped entries ("Can swap recheck list full"). The growth is at most +0.1% of (a)+(c)'s entries and +1.3% of (m)'s.
- **Ownership recheck** (limit 20,000; stored 6,631 at 02:02). Net +1 entry over all three windows, about 0.02% of the stored list; the (c) read does not get measurably longer. The new rule does reach new groups: 112 groups in (a)+(c) and 1 in (m), all a recipient's Sell only list in "Someone wants what you have", which old skipped and new judges unowned. In (a)+(c) every one of those entries was already unowned through another group. The reviewer's forward case (a Sell only listing whose lister does not hold it, against a want list open to buying, buying-only included): (m2) has 131 forward groups with a Sell only offer and 215 For sale forward groups; none is newly unowned. That is 10 sale lists of 9 users, so it is thin evidence.

**Alerts**, other than Can swap (no ask ran, so no Can swap alert is counted on either side):

| Window | Type | Old: For sale + no label | New: For sale + no label |
| --- | --- | --- | --- |
| (a)+(c) | `have_wanted` | 0 + 2,931 | 2,784 + 2,622 |
| (m) | `want_match` | 10 + 396 | 15 + 378 |
| (m) | `have_wanted` | 3 + 16,126 | 275 + 14,278 |
| (m2), biased | `want_match` | 15 + 1,777 | 203 + 1,678 |

(a)+(c) has no `want_match` alerts and (m2) no `have_wanted`, on either side. Old's For sale column counts old alerts on groups new calls For sale.

Every group gets the same verdict old and new except two kinds. Groups of Any users on paired lists alert with no label under old and go to the ask under new: the no-label drop. Groups old skipped or sent to the ask that are For sale under new: the For sale rise. The shared mutual set passes or fails a group the same way on both sides. So, with S the Can swap alerts old sends, new − old lies between −(no-label drop) and +(For sale rise), whatever S is. Old's alerts are (old For sale + no label) + S, so the ratio lies between:

| Window, type | New ÷ old, all alerts | Trust |
| --- | --- | --- |
| (m), `want_match` | 0.96× to 1.01× | Low: 393 to 406 alerts from about 30 have entries of 9 users |
| (m), `have_wanted` | 0.89× to 1.02× | Medium: unread, evenly sampled, but 7 users' bulk want lists make most of it |
| (m), both | 0.89× to 1.02× | Medium |
| (a)+(c), `have_wanted` | 0.89× to 1.95× (at S = 0; narrower as S grows) | Low: one want list plus re-reads |
| (m2), `want_match` | 0.94× to 1.10× | Low: 97% already read by the job |

The bounds narrow toward 1× as S grows; S is unmeasured. Design Decision 7 estimated +22% `want_match` and +5% `have_wanted` from a 1-in-100 sample on 2026-12-11. These windows, made mostly of a few bulk lists, show less: For sale alerts are 3.8% of (m)'s new `want_match` alerts other than Can swap and 1.9% of its `have_wanted`, an upper bound on their share of all alerts.

**For tasks 5.3** (all from (m)):

- `alerts` after ÷ before: the dry run ratio lies in 0.89× to 1.02×, so 5.3's band of 0.67× to 1.5× of it is about 0.6× to 1.5×.
- Asks after ÷ before: about 1.04× ((m)), 1.02× ((a)+(c)).
- Reason shares: For sale at most 3.8% of `want_match` and 1.9% of `have_wanted`; Can swap and no-label shares unmeasured. So 5.3's "within 10 percentage points" check has no Can swap share to compare against. The For sale lower bound ("at least half the dry run's share") would be at most 1.9% and 0.95%.
- Ownership recheck: +1 per (m) run. Can swap recheck: at most +1.3% of entries per run, all from Any users.
- Base state: the job is far behind before the change. The cursor was 5,605,537 at 02:02 against a newest id of 5,641,662, about 36,000 behind, and moved about 1,000 ids in 5 minutes. The run's 10,000-pair cut takes few entries of the bulk want lists. 5.3's "most behind at most 5,000" fails in the before window too; by its own wording it is reported, not judged.

Open for the owner: the 500 ms ask guard (an ask costs about 750 ms on a quiet database), and whether to accept the bounded ratios above with Can swap unmeasured, or run the asks with a guard set from that cost. A run of 927 to 1,493 asks at about 0.75 s each takes about 12 to 19 minutes on one connection.

## Spec order

`off-trade-posts-stay-silent` modifies Want-list alerts and Reverse-direction alerts and adds three requirements, none yet in the main spec. The validator compares this change with today's main spec, so:

- This change's MODIFIED Want-list alerts and Reverse-direction alerts carry the sibling's exception text word for word: "except a post's own list while its side is off Trade (see Alerts leave out a post's lists off Trade)" and "A post's own list SHALL not alert while its side is off Trade (see Alerts leave out a post's lists off Trade)." The sibling adds no scenario to either.
- After the sibling archives, tasks 6.2 adds MODIFIED deltas, copied whole from the archived main spec, every scenario kept by name:
  - Alerts leave out a post's lists off Trade. "This holds under Any and under Can swap." becomes "This holds whatever the match's reason." In "A list on Lists off Trade", drop "on Any" ("bulk buys" is in no post, so it alerts as before). In "A list a post follows", drop "on Any", state that the post's Has is its own list, and "made under Any" becomes "with no label, linking to `match=any`". The Has must be its own: its own list off Trade fails `ownMatchListSql` in `swapPair`, so "binary hunt" has no pair; a followed Has would still pass, keep the pair, and the have listing would wait on Can swap. In "A post made before posts had their own lists" and "An idle post", drop "on Any" and make the listing a sale list's against a want list open to buying, labelled For sale, since both lists there have a swap pair. In "A followed list whose post partner went quiet" and "A followed want list whose post partner went quiet", drop "on Can swap", and "made under Any" becomes "with no label". "Want side of a post taken off Trade", "Have side of a post taken off Trade" and "A post not yet posted" stay.
  - A post's lists back on Trade. In "A new listing after Post again", "A listing from while it was off" and "At most one notification a day", drop "on Any" and make the listing a sale list's against Wants open to buying, labelled For sale where it alerts. "The other list comes back on Trade" follows only in its list type: "that have list" becomes "that sale list". Its outcome stays as the sibling states it, no alert for a pair whose key an earlier run already used, so no label is added there. Without the sale list, `#P-017`'s own Has gives its Wants a swap pair, and a have listing would wait on Can swap.
  - Alerts sent before a list went quiet needs no change: the payload keeps `match`, so "the notification's match mode" still holds, and its scenarios name earlier alerts.
- Tasks 6.2 also re-diffs this change's two MODIFIED requirements against the archived spec and carries over anything the sibling added.

`apps/worker/AGENTS.md`'s sibling clause "`swapPair` judges the link the same way" stays true, since `swapPair` stays. Its "`context.ts` uses `listTradeStateSql`" becomes stale, since `loadContext` drops it (Decision 1); tasks 2.1 fixes it.

## Local proof

Run 2026-12-12, 02:23 to 02:40 UTC, for tasks 4.1 on the local stack at `a9e30a42`, with `localtest1` the recipient and `localtest2` the lister. Lists, posts and entries were made through the local dev server's API as each account; the worker's `want-alerts` job ran by hand between steps (15 runs). Row and notification ids are local ones.

Safety: the main database, Redis and Centrifugo were local in every process (printed as hosts only); the indexer database was production, and its session read `default_transaction_read_only = on`; S3, mail, analytics and Sentry were overridden to dead values per process. No `.env` file was edited; nothing was written to production.

`localtest1` stored `match = 'any'` for both types at the start (the sibling's proof). Steps 1 to 6 ran with it set to `mutual` (local rows, by SQL); step 7 put it back to `any`, which is how it ended.

| Step | Result |
| --- | --- |
| 1. Buying only want list in no post with SeoYeon 204Z; `localtest2` lists it on a Sell only list on Trade | `want_match` 382696, reason `sale`, `match` `any`; the bell reads For sale and links to `match=any`. "bulk buys" (open to both, no post) got For sale too (382693) |
| 2. Sell only list; `localtest2` adds the collection to a Buying only want list on Trade | `have_wanted` 382699, stored reason `sale`, bell label Wants to buy |
| 3. Want list open to both in a Swap post (`swapPair` true); `localtest2` lists on a Sell or swap list and wants nothing of `localtest1`'s | `want_match` 382700, reason `sale`, on that run; the entry not on `mutualRecheck`; `mutual checks` 39, the same as runs with no new group (39 come from the stored recheck lists) |
| 4. Swap posts on both sides that can swap | `want_match` 382703 and `have_wanted` 382702, reason `swap`, `match` `mutual`; `mutual checks` 43. The bell row opens For you on Can swap, Compare with `#P-010`, `localtest2` listed as You can swap |
| 5. One-sided swap on a list in a Swap post, then `localtest2` wants something `localtest1` has | No alert, entry 4445159 on `mutualRecheck` (`mutual checks` 41). After the want entry: the recheck re-read it and `want_match` 382710 alerted, reason `swap` (`rechecked` 388). See the note below on the first attempt |
| 6. Want list in no post, open to swaps; one-sided have listing | `want_match` 382713, no reason, `match` `any`, no label; `mutual checks` 39 (no ask). For you on Any for that list lists `localtest2` under One way |
| 7. Stored `match = 'any'`; `localtest2`'s want entry removed (one-sided again); a new collection on the posted want list, listed by `localtest2` on its have list on Trade | No alert and no `want_alert_sent` key; the entry on `mutualRecheck`. The old rule would have alerted it under Any (Decision 9) |
| Switch Off | `want_match` off: a For sale `want_match` match sent nothing and wrote no key, while a `have_wanted` match in the same run alerted (merged into 382699). Turned back on, the next run alerted the skipped match, re-read within the 10-minute overlap |
| 8. Old tab: `/rpc/notifications/setAlertMatch` Off, then Any | The row went `enabled` false, then true; `match` stayed `any` throughout (also after Can swap); `/rpc/notifications/prefs` returned `match` `mutual` for both types |
| Settings page, en, ko and ja, 1280 px and 390 px | Four switch rows, both alert rows switches, no Any or Can swap control (no radio roles, no such words). `localtest1`'s rows on; `localtest2`, with no rows, on. Switching `want_match` off and on in the page: the switch held across a reload each time, the row read `enabled` false then true, and `match` read `any` before, between and after |
| Bell, en, ko and ja, 1280 px and 390 px | For sale / 판매 중 / 販売中 on `want_match` rows with `sale`; Wants to buy / 구매 희망 / 購入希望 on the `have_wanted` row with `sale`; Can swap / 교환 가능 / 交換できる on `swap` rows; no label on the no-reason row and on five alerts from before the change, which kept their `match=any` links; one opened to its For you page |
| Heartbeat | Every run's line carried `alerts want_match`, `alerts have_wanted`, `alerts for sale`, `alerts can swap`, `recheck size` and `can swap recheck size`, for example run 6: `alerts 4, alerts want_match 2, alerts have_wanted 2, alerts for sale 0, alerts can swap 4, … recheck size 382, can swap recheck size 4, mutual checks 43` |

The heartbeat prints once an hour per process, so the run script moved its own `Date.now` 61 minutes ahead after loading the job; the job takes its clock from the database.

Note on step 5. The first attempt put `localtest2`'s listing in a have-only post. The run after `localtest1` posted read that want entry again in the 10-minute overlap, and alerted `localtest2` in reverse with no label (no swap pair), writing the key both directions share. When `localtest2` then wanted something back, the re-read of the forward entry found the key taken, and `localtest1` got only the reverse Can swap alert for the new want entry. This is `main`'s key sharing, not this change. The rerun gave `localtest2`'s listing a Swap post with a want side, so its reverse pair waited on Can swap too.

Not proved locally: a For sale or Can swap alert after 24 hours on a recheck list, and volume or recheck sizes at production scale (tasks 5.1 and 5.3).

The local rows were left in place. A cleanup draft (not run), the step log and the proof scripts are in the git-excluded folder `.claude/worktrees/prototypes/alerts-local/`.

## Open Questions

1. **A one-time notice.** Recommendation: none. Users with no row or Can swap gain alerts they can act on; nothing they had stops. If the owner wants one, send it only to the roughly 40 users who stored Any (17 and 23 rows, some overlapping): one bell row saying one-sided swaps on posted lists now wait until you can swap, linking to `/account/notifications`. It needs a notification type and copy in three languages.
2. **"Someone wants what you have" for have lists never put on Trade.** In 7 days these lists made 577,561 of 851,931 off-Trade matches. Recommendation: out of scope here; measure read rates per type before deciding.

## Before the deploy, 2026-12-12

Read once, read-only, at 04:58 UTC, for tasks 5.2:

- `recheck` held 6,583 entries (limit 20,000) and `mutualRecheck` 5,000 (limit 5,000, full). The latest "Can swap recheck list full" line before the read dropped 4,456 entries.
- The job was caught up: cursor 5,648,098, newest entry 5,648,108, 8 entries unread. The backlog seen during the gate (about 35,000 ids at 02:07 UTC) had cleared.
- The saved worker lines cover 01:23 to 04:57 UTC only, 92 lines. The worker's container was replaced by the sibling's deploy at about 01:20 UTC and its earlier log went with it. So tasks 5.3 has a before window of about 3.5 hours, not 24, and that window includes the backlog. 5.3 reports its ratios against it with that limit stated.
