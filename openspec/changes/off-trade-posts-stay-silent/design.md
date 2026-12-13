# Design

## Context

See proposal.md (Why) for the report and the production counts. Read 2026-12-12 on `main` at `02a4ea25`.

**Two kinds of list in a post.** A side made in the composer is a post-only list (`lists.post_only`, since `trade-entries` deploy B); a side that follows a list, and every side of a post made before deploy B, is an ordinary list (`post_only = false`) that also shows on `/list`. Follow (`post-name-and-list-follow`) is on `main` since `f92b1779`; its production record, task 3.13, is still open. A post-only list is in at most one `trade_post` row. A draft's post-only lists are in none.

**`lists.discoverable` is "on Trade in some post".** `writePosts` writes it last, in the post write's transaction (`packages/api/docs/trade.md`, Trade posts); `apps/worker/src/script/trade-post-drift.ts:63` reports any list whose `discoverable` differs from its sides' `on_trade`; a draft's list is created with `discoverable = false` (`services/trade/side.ts:30`). For a post-only list, `discoverable` is therefore exactly "its side is on Trade", the value `sideOnTradeSql` (`lib/trade-sql.ts:76-79`) computes from `trade_post`.

**Where the owner's lists enter matching today.** Every read below takes a post-only list whatever its Trade state:

| Read | Code | Takes the owner's lists by | Feeds |
| --- | --- | --- | --- |
| Alert pairs, recipient side | `apps/worker/src/job/want-alerts/pairs.ts:68-77` (forward), `:84-93` (reverse) | `wl.list_type = 'want'` (`:76`); `boundOfferListSql("ol")` (`:91`, defined `services/trade/lists.ts:23-24`) | `want_match`, `have_wanted`, hidden posts coming back |
| Alert pairs, source side | `pairs.ts:44-53` | on a listed post (`listed_posts`, `:50`) | (already right) |
| Alert link check | `job/want-alerts/context.ts:32-42` (`swapPair`) | a partner `p` in any row, `matchableListSql` only | Can swap or Any per alert |
| Owner's sides | `services/trade/matches/recount.ts:32-54` (`resolveTradeSides`) | `matchableList` (`lists.ts:17`); partner by `postPartnerSql` over any row | For you (`feed/posts.ts:248`), Mutual N (`matches/mutual.ts:35`), Can swap of alerts (`mutualPartnerIds`, `recount.ts:203-215`), Browse row counts (`matches/person.ts:18`), person pages and chat cards (`matches/index.ts:29-48`), the offer builder's matches (`offer/picker/index.ts:146`) |
| Owner's post keys | `lib/trade-rank.ts:57-76` (`viewerPostOf`) | rows "on Trade or off", but only over the lists `resolveTradeSides` read | Can swap pairs |
| Viewer index | `services/trade/feed/viewer.ts:21-51` (`computeHaveIndex`), `:62-131` (`fetchViewer`) | `boundOfferList`; every want list | rings and narrowing (`feed/posts.ts:240`), near matches (`feed/near.ts:26,52`), side sheets and Show my matches on list pages, Market and profiles (`feed/sides.ts:25,76,85,91`), Mutual N's narrowing (`matches/mutual.ts:44`) |
| Can the viewer match | `feed/viewer.ts:53-60` (`hasTradeList`); web `features/trade/browse-search.ts:72-74` (`canMatchOf`) | any matchable list | For you's feed vs "nothing can match yet" |
| Offer builder, get picker | `services/offer/picker/shared.ts:224-237` (`wantSlugsOf(me, false)`) | every want list the user owns | Only what I want (`picker/theirs.ts:57-58,339`), the `wanted` marks (`theirs.ts:309-318`); the builder's prefilled matches already go through `resolveCompareSides` (`picker/index.ts:146`) |
| Offer view, Not on your wants | `services/offer/view.ts:97-101` (`fetchOffers`, the `wanted` item flag) | every want list of the recipient | the "Not on your wants" label on a received offer's give items (`notWanted`, `lib/offer-recipient-rules.ts:161-168`) |
| Chat request gate | `services/offer/index.ts:92-108` (`givesWanted`) | every want list of the partner | whether a first offer that gives a wanted collection skips Requests (`firstListed`, `lib/chat-rules.ts:171`) |
| Compare with | web `features/trade/compare-rule.ts:12-35` (`tradeListsOf`) over `user.currentUser`'s lists (`services/list/read.ts:184-227`) | every have, sale or want list, post-only included, paired by `pairedListOf` over any row | the Compare with menu; "#P-017 ⇄ #P-017" |

**What an alert link does when its list is gone.** `comparedList` (`compare-rule.ts:66-72`) finds no option for the slug, so `toBrowseInput` sends no `list` (`browse-search.ts:133`) and `resolveTradeSides` names no list (`recount.ts:52`): For you compares all lists in the alert's match mode. A deleted post's alert already lands there.

**How the alert job moves.** It walks `list_entries.id` with a cursor saved in `worker_progress` (`job/want-alerts/index.ts:68-87`): each run reads the new batch, re-reads ids above an overlap floor about 10 minutes back (`lib/want-alert-state.ts:1,29-32`), re-reads entries on two recheck lists kept 24 hours (`:3,58-71`), and scans every list that became `discoverable` since the last run as a source (`index.ts:80-103`). `want_alert_sent` keys each (want list, source list, collection) once, for both directions together (`pairs.ts:111-116`; Decision 3). Only the recipient side decides who is alerted, and only entries the run reads can alert.

## Goals / Non-Goals

**Goals:**

- One rule, "a post-only list counts for its owner only while its side is on Trade", judged by one predicate with SQL, Drizzle and pure twins, applied at every entry point in the Context table and nowhere else.
- The alert and the page it opens agree for every list.

**Non-Goals:**

- Ordinary lists: the predicate passes them by construction (`post_only = false`). A followed list changes only by losing a silent row partner (Decision 4).
- The source side of alerts, which already requires a listed post.
- `user.currentUser`'s list payload: the composer, Your posts, the offer builder's give-from picker and Market's marks keep reading every list.

## Decisions

### Decided by the owner, 2026-12-12

- An off-Trade post gets no "keep alerting me" option; it is silent. A user who wants a watch list keeps an ordinary want list on `/list`.
- A post going back on Trade sends no backfill for the time it was off (Decision 3).
- A followed list beside a silent own side compares and alerts as a list with no link (Decision 4), with its whole effect: both orientations; alerts for the followed list under Can swap, the default, made under Any, so taking a post off Trade sends more one-sided alerts for it than today; and no Can swap pair through the post in All my lists, Mutual N and the offer builder's prefill. The followed list behaves as after Delete post, except for a list followed by two posts (Risks, known limit). A later change replaces the Any fallback.
- Notifications already sent are left as they are (Decision 5).
- The Not on Trade hint is added (Decision 6).

### 1. The predicate reads `lists.discoverable`

`ownMatchListSql(alias)` in `lib/trade-sql.ts`: `(NOT <alias>.post_only OR <alias>.discoverable)`. `ownMatchList`, beside `matchableList` in `services/trade/lists.ts`, is `ownMatchListSql("lists")` for Drizzle queries on the unaliased `lists` table, so the two cannot drift; its pure twin `inOwnMatches({ postOnly, discoverable })` sits beside `canBeOnTrade` in `schemas/list.ts`, where the web reaches it. `trade-sql.test.ts` pins the SQL text and checks the pure twin over the four combinations, as it does for `offersSwapsSql`.

The rows it touches are exactly the post-only lists with `discoverable = false`: every draft's lists, and the post-only side of a post whose side is off Trade (a whole post taken off, or the own side of a mixed post taken off). It leaves alone every list with `post_only = false`: lists on `/list` in no post, lists of posts made before deploy B, and lists a post follows, on Trade or not. A post-only list on Trade passes whether its post is idle or not.

The invariant is checked only by `trade-post-drift.ts`, a read-only script run by hand; nothing schedules it. Task 5.1 runs it on production before the deploy (Risks).

Alternative: `sideOnTradeSql`. Same value by the invariant above, but a correlated `EXISTS` on `trade_post` for every candidate pair in the hot pairs query, where `discoverable` is a column of a row the query already joined. It is also the column the job's "became discoverable" scan reads (`index.ts:47-50`), so silence and return flip on one value. Rejected.

Alternative: leave post-only lists out of `user.currentUser`. It would hide drafts from the composer and Your posts. Rejected.

### 2. Applied at the entry points, not per feature

- Worker: `pairs.ts` adds `AND ${ownMatchListSql("wl")}` to the forward recipient and `AND ${ownMatchListSql("ol")}` to the reverse one; `context.ts`'s `swapPair` adds it on `p`, so a list whose only row partner is silent counts as a list with no link, as Compare with shows it (Decision 4).
- API: `resolveTradeSides` adds `ownMatchList` to its `where`; `viewerPostOf` then drops the rows on its own (`if (!lead || !want) continue`). `computeHaveIndex`, `fetchViewer`'s three reads and `hasTradeList` add it too. Every row of the Context table's "Feeds" column follows from these two functions, except the get picker: `wantSlugsOf` adds `ownMatchList` when `discoverableOnly` is false (when true, `discoverable` already implies it), so Only what I want and the `wanted` marks agree with the builder's prefilled matches. Two offer reads of the recipient's want lists add it too: `fetchOffers`'s `wanted` flag (`AND ownMatchListSql("wl")`), so "Not on your wants" agrees with the owner's matches, and `givesWanted`, so a first offer giving what only a silent list wants goes to Requests.
- Web: `tradeListsOf` and `canMatchOf` keep only `inOwnMatches` lists. `user.currentUser` already carries `postOnly` and `discoverable` for the owner (`read.ts:198,215-227`), so no API shape changes. `matchBlockOf` (`browse-search.ts:76-91`) filters the same way before it names lists, so the "nothing can match yet" state never names a silent list.

Alternative: filter inside each feed read. Every caller in the Context table's "Feeds" column instead of two functions, and the next read added would miss it. Rejected.

### 3. Back on Trade sends nothing for the off period

Decided by the owner (2026-12-12): no backfill. The cursor already does this: while silent, the list joins no pair, writes no `want_alert_sent`, and the cursor moves past the entries others added. After the return, an entry from the off period can alert the returned list only when a run reads it again:

- the 10-minute overlap (`want-alert-state.ts:29-32`);
- the two recheck lists. `nextRecheck` keeps an entry 24 hours from the run that first left it out for anyone (`want-alert-state.ts:58-71`), so they hold entries the job read in the 24 hours before the return, including old entries of another list that came onto Trade in those hours (`index.ts:96-103`);
- entries above the cursor, when the job runs behind;
- every entry of another account's list that goes on Trade after the return: the "became discoverable" scan re-reads all its entries (`index.ts:80-103`), as Want-list alerts requires.

A pair read again alerts only if its key is unused, and the key is shared by both people. `want_alert_sent` keys an alert by (want list, source list, collection), with no direction and no recipient (`apps/worker/src/lib/want-alert-match.ts:122`; primary key `packages/db/src/schema.ts:341`), and `pairs.ts:111-116` (112-117 with this change) drops every pair whose key exists. A forward alert to the want list's owner and a reverse alert to the source list's owner therefore spend one key: whichever fires first is the only alert that pair ever sends, and both fire only when one run reads both, since `insertAlerts` keeps every alert whose key it inserted (`record.ts:46-57`). This is `main`'s behaviour since `1bbccf80` (2026-10-07), unchanged here: today, if an ordinary want list adds SeoYeon 204Z while rin.trades's have list holds it and rin.trades is alerted, then when that have list later goes off Trade and back, the scan re-reads it and the want list's owner gets nothing.

The return makes this common. The scan of the returning list's own entries treats it as a source (`index.ts:96-103`), so it alerts the other accounts whose lists match the post, never its owner, and writes those keys; that scan is today's behaviour for any list put on Trade. So, of the listings made while the post was off, its owner:

- hears once about an entry the overlap, a recheck list or the cursor reads after the return, unless an earlier run already alerted that pair to the lister;
- never hears about any other, including one whose pair the return's scan alerted the lister about, even after the lister takes their list off Trade and posts it again (the local proof's one surprise; `web-notifications` The other list comes back on Trade);
- still sees every such match in For you (`web-trade-for-you` Back on Trade), which reads lists, not `want_alert_sent`.

New listings after the return alert as usual, for a pair no alert has used. A return cannot flood the user: alerts join one unread notification per list per day (`record.ts:55-64`, `lib/notification-group.ts:10-12`), and the recheck pool is capped at `RECHECK_LIMIT` 20,000 plus `MUTUAL_RECHECK_LIMIT` 5,000 entries across all users (`want-alert-state.ts:4-5`).

Alternative: an exact cut, alerting only entries newer than the list's return. It needs a return time per list. `trade_post`'s side bump is not one: a return within 24 hours of a bump keeps the old bump time (`web-lists` Show on Trade), and filtering every recipient by bump would also drop rechecked entries of lists that never left Trade. A new column means a migration for a bounded allowance. Rejected.

### 4. A followed list beside a silent own side has no link

A mixed post whose own side is off Trade leaves its followed list visible and its row partner silent. With Decision 2 the row drops out of every read of the owner's lists, so the followed list acts as it does after Delete post: a list with no link. The one exception, a list followed by two posts, is a known limit (Risks).

- Has follows "spares", Wants its own. Compare with offers "spares" alone, comparing one way; under Can swap `compareRefusal` refuses it as one way (`compare-rule.ts:54-61`), so For you compares all lists. `swapPair` is false, so under Can swap, the default, a reverse alert for "spares" is made under Any for any want list open to swaps (`want-alert-match.ts:106-108`). Today such an alert waits for a mutual match, so this sends more alerts, not fewer.
- Wants follows "binary hunt", Has its own. The mirror: under Can swap a forward alert for "binary hunt" is made under Any when the list is open to swaps, and skipped when it is buying only.
- All my lists. `viewerPostOf` (`trade-rank.ts:66-67`) gives the followed list no post key, so it forms no Can swap pair through this post: in For you, Mutual N and the offer builder's `bestPairing` (`lib/trade-person.ts:50`, `lib/offer-prefill.ts:94`, `picker/index.ts:189`), a person matched only through that pair moves from Can swap to One way.

Lists in no post and lists of posts made before deploy B are untouched. The owner accepted the whole effect above on 2026-12-12 (Decided by the owner).

Alternative: keep the silent side as the followed list's Can swap partner while it alerts nothing itself. It costs a second predicate, "silent, but its row partner takes part", in `resolveTradeSides`, `viewerPostOf`, `swapPair` and `tradeListsOf`, with tests; a Compare with option that names an off-Trade post; and a longer Not on Trade hint. Rejected by the owner.

### 5. Notifications already sent are left alone

Decided by the owner (2026-12-12). They name the post label and keep their match mode. Their link lands on All my lists (Context), the same place a deleted post's alert lands today. No read or write touches `notification`.

### 6. Copy

No message today says that taking a post off Trade keeps or stops alerts: searched `apps/web/messages/en.json` for `trade_take_off*`, `trade_my_posts_*`, `notification_pref_*`, `notification_empty_*`, `trade_help_*`, `trade_match_help_*`, `trade_hidden_description` and `list_open_to_desc`. `notification_pref_want_match_desc` ("one of your want lists") stays true. So nothing is corrected. The owner decided (2026-12-12) to add one line under the Not on Trade heading (`features/trade/my-posts.tsx:379-394`), from two keys so each locale writes whole sentences.

`notPostedOf` lists every off-Trade post, including one whose sides all follow lists (`lib/trade-drafts.ts:82,128-133`), and those lists still alert. So the second key, shown when any item has a `follows` side, says which part stops instead of saying the posts stop:

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `trade_my_posts_not_on_trade_hint` | These posts don't show on Trade or send you match alerts. | 이 게시물은 거래에 표시되지 않으며 매칭 알림을 보내지 않습니다. | これらの投稿は取引に表示されず、マッチ通知も届きません。 |
| `trade_my_posts_not_on_trade_hint_follows` | These posts don't show on Trade. Objekts and rules added to a post itself don't send you match alerts; a list a post follows still does. | 이 게시물은 거래에 표시되지 않습니다. 게시물에 직접 추가한 오브젝트와 규칙은 매칭 알림을 보내지 않지만, 게시물이 따르는 목록은 계속 알림을 보냅니다. | これらの投稿は取引に表示されません。投稿に直接追加したObjektとルールではマッチ通知は届きませんが、投稿が連動しているリストでは引き続き届きます。 |

ko is 합니다체 and uses the app's 오브젝트, 규칙 and 따르는 목록; ja uses Objekt, ルール and 連動, as the composer's follow strings do, and ends each sentence with 。 where en ends one with a period. Neither line asks a question, so no full-width ？ is needed. Discord format output, the CSV export and the changelog stay English in every locale and never show a post-only list, so they are left out.

### 7. Caches

The ranking caches change meaning, so they take a new version, as `packages/api/docs/trade.md` (Caches and Redis) asks: `trade:person:12` → 13 (`matches/index.ts:33`), `trade:mutual-people:12` → 13 and `trade:mutual-count:10` → 11 (`matches/mutual.ts:19,39`), `trade:oneway-people:8` → 9 (`matches/one-way.ts:15`), and `trade:have-lists` gains a version, `trade:have-lists:2:` (`feed/viewer.ts:66`). After the deploy, each user's caches follow their trade version as today: Post and Take off Trade bump it by touching the post's lists (`services/trade/post.ts:167,202`, `services/list/shared.ts:35-37`, `packages/lib/src/server/list-touch.ts:24-39`), so a post going off or on Trade refreshes its owner's matches on the next read. `trade:people-order:3` keeps its version: it holds a scroll order for at most an hour and names people, not lists. The two offer reads (`fetchOffers`'s `wanted` flag, `givesWanted`) read the database on every call; no cache holds them, so nothing else takes a version.

### 8. Tests

Lint bans database imports in `*.test.ts`, so the rule is tested as its pure twin and as pinned SQL text:

- `trade-sql.test.ts`: `ownMatchListSql` text; `inOwnMatches` truth table (post-only on, post-only off, ordinary on, ordinary off).
- `compare-rule.test.ts`: `tradeListsOf` drops a silent post-only list, keeps an ordinary off-Trade list and a post-only list on Trade; `pickOf` of "spares" with a silent want partner, and of "binary hunt" with a silent have partner, compares one way; `compareRefusal` refuses each under Can swap.
- `browse-search.test.ts`: `canMatchOf` with only silent lists is false.
- `want-alert-match.test.ts`: unchanged; selection logic does not move.

The SQL itself is proved locally (tasks 4.1) and timed read-only on production (tasks 5.1).

## Risks / Trade-offs

- [The pairs query is hot; a rewritten hot read caused the 2026-11-21 CPU incident] → the change adds one column filter on rows already joined; tasks 5.1 times the old and new query read-only on production for the heaviest shapes before deploy, with a stop rule.
- [`discoverable` drifts from `trade_post`] → `trade-post-drift.ts` checks it, but only when someone runs it by hand; nothing schedules it. Task 5.1 runs it on production before the deploy. A drifted list would alert or stay silent wrongly until fixed, as every reader of `discoverable` already would.
- [A followed list gets more alerts under Can swap while its post is off Trade (Decision 4)] → it matches what the same list gets after Delete post; the owner accepted it (Decided by the owner), and a later change replaces the Any fallback.
- [A user relied on a draft as a silent watch list] → the hint says so; an ordinary want list on `/list` still is one.
- [`trade:people-order` may keep, for up to an hour, a person matched only through a now-silent list] → that person is dropped when their place is reached if no kept post remains (`web-trade-browse` Order and idle posts); accepted (Decision 7).
- [Known limit: a visible list followed by two posts] → `postPartnerSql` (`services/trade/lists.ts:56-62`) and the web's `pairedListOf` (`services/list/read.ts:91-99`) return the partner from the lowest-id `trade_post` row only. If that row's partner is a now-silent own list while a second post's partner is on Trade, the list loses the pairing it would have after Delete post. Production had 0 lists in more than one post on 2026-12-11 (measured, read-only). Not fixed here, since `postPartnerSql` is shared by hot reads. The fix: choose the partner among the rows whose partner passes `ownMatchListSql`.
- [Follow's production state is unrecorded] → the rule depends only on `post_only`, which deploy B made live; follow adds rows with `post_only = false`, which pass.

## Migration Plan

No migration, no backfill, no schema change.

1. Drift check and timing gate, read-only on production (tasks 5.1).
2. Deploy worker and web from one commit. Order does not matter for correctness; if they go out apart, worker first, since it stops the alerts and the web change only follows them.
3. Read-only after (tasks 5.2): no `want_alert_sent` row for a silent list since the deploy.
4. Rollback: revert the commit and redeploy both. Nothing is written by the change, so nothing needs undoing; alerts skipped while it was live are not sent after a rollback, since the cursor moved past them.

**Spec order.** `post-name-and-list-follow` is built and on `main` but not archived (two tasks open); archiving it is the owner's call. Six main requirements say or imply that a post's own list off Trade still matches or alerts. That change modifies two of them, `web-lists` Show on Trade and `web-trade-browse` Not on Trade in Your posts, so this change adds no competing delta to either:

- Show on Trade. This change's MODIFIED A post's own lists states that, for such a list, it overrides Show on Trade's sentence "Its owner's own matches and alerts still read it". Task 6.2 adds the MODIFIED Show on Trade delta, with its exact wording, once `post-name-and-list-follow` is archived.
- Not on Trade in Your posts says nothing about alerts, so it needs no exception. The hint is its own ADDED requirement, and its two lines are true of every item that change's version lists (Decision 6).

The other four this change modifies with a one-clause exception each, every main scenario kept: `web-notifications` Want-list alerts and Reverse-direction alerts, and `web-trade-for-you` Account-wide matches and A hidden post comes back. Archive `post-name-and-list-follow` first, since the hint names followed lists and task 6.2 builds on its Show on Trade.

`web-trade-offers` Not on your wants label is modified with one sentence, every scenario kept; no open change touches it. `web-chat` Requests is modified by the open change `post-offer-rules`, so this change adds its exception as an ADDED requirement that overrides Requests' sentence, as A post's own lists does for Show on Trade.

## Production timing

Read-only on production, 2026-12-11 23:24 to 23:33 UTC (round 1) and 23:36 to 23:41 UTC (round 2), at this change's working tree on `02a4ea25`. **The gate passes.** Every shape's old and new plans have the same nodes; the new one only adds `(NOT post_only OR discoverable)` to a filter on a `lists` row the plan has already fetched, or (f3) drops the silent list's id from an index condition. Round 1 stopped on (b)'s five runs and on (c)'s timeout with padded ids; round 2 settled (c), (d), (d') and (f), below.

Drift: `trade-post-drift.ts` printed "in step", with 0 in every check. Its one note, an offer on a list that leads a row with no post id, read 117; it is a note, not a check.

Method: a throwaway `apps/worker/tmp/timing-gate.ts` (gitignored) on a connection with `default_transaction_read_only=on` and `statement_timeout=20s`. The new text is `pairsSql` rendered; the old is the same text with its two `ownMatchListSql` clauses removed, each asserted to occur once. Each statement ran as `EXPLAIN (ANALYZE, BUFFERS)`: two untimed warm runs of old and new, then five timed runs, old and new alternating. The times are the server's Execution Time.

Inputs from `worker_progress` `want-alerts`: cursor 5,574,932, floor 5,574,931, max entry id 5,574,932 (a quiet hour). The last 5,000 ids start at 5,569,513. Recheck holds 6,517 stored ids, padded with recent ids to 25,000. The biggest discoverable list is 23473, a want list with 12,504 entries; it is also the want list with the most rule-filled entries, so (e) is the same statement as (d). In its place, (d') times the biggest discoverable have or sale list, 19587 with 7,963 entries, for the forward join. The user with the most lists has 94, one of them silent; (f) used 20 recently bumped partners.

| Shape | Old median (range), ms | New median (range), ms | Change | Plan |
| --- | --- | --- | --- | --- |
| (a) newest 5,000 ids, limit 10,001 | 8,160 (8,042–9,427) | 8,296 (7,762–9,395) | +1.7% | same nodes; 120,405 index searches vs 125,396; sort spills 11.4 MB vs 12.0 MB |
| (b) overlap from the row (1 id) | 36.0 (31.9–77.2) | 46.3 (31.6–86.8) | +28.6% | same nodes |
| (b') overlap over the last 5,000 ids, no limit (added: the row's overlap was 1 id) | 8,422 (8,187–9,926) | 7,909 (7,855–8,365) | −6.1% | same nodes; sort spills 5.9 MB vs 6.2 MB |
| (c) recheck, 25,000 ids | over 20 s | not reached | — | — (replaced in round 2) |

No new plan gained a nested loop or a sequential scan. Old and new have the same nodes: 10 nested loops in (a) and (b'), 9 in (b), and in each the same six sequential scans, on `trade_post`, `hidden_trade_partner` and `user_block`.

(b), re-sampled after the stop at the same range with 21 alternating runs: old 34.4 ms (31.1–126.7), new 33.3 ms (30.8–63.7), rank-sum z = −1.82. The new query is not slower; the +28.6% came from outlier runs on both sides.

### Round 2

Method: plain `EXPLAIN` (no ANALYZE) of old and new first, diffed with costs stripped; then, only for shapes whose plans matched, `EXPLAIN (ANALYZE, BUFFERS)` once warm (old, new) and three timed runs, old and new alternating, one statement at a time on one read-only connection. `statement_timeout` 45 s for (c), 20 s for the rest; nothing timed out. Inputs were read once and the same statements were planned and timed. (c) used the row's 6,517 stored recheck ids (1,442,789 to 5,574,932) with no padding. List 23473 is still the biggest list and the most rule-filled want list (12,504 entries, all from rules), so (e) is still (d). No other backend was active at either start.

Plan diff (old to new, costs stripped): (c), (d) and (d') differ in two lines each, the `Filter` of `Index Scan using lists_pkey on lists wl` and of `... on lists ol`, which gain `((NOT post_only) OR discoverable)`; (f1) and (f2) differ in the `Filter` of the `Bitmap Heap Scan on lists` by `user_id`; (f3) differs in one `Index Cond`, `list_id = ANY(...)`, which loses list 21149, the heavy user's silent list. Same node count and order in every pair; only estimates moved, and down.

| Shape | Old median (runs), ms | New median (runs), ms | Change | Work done, old vs new |
| --- | --- | --- | --- | --- |
| (c) recheck, 6,517 stored ids | 11,633 (13,957, 11,633, 11,391) | 11,393 (11,746, 11,273, 11,393) | −2.1% | 99,513 rows both; 854,567 `lists_pkey` probes in the reverse join, same nodes |
| (d) list 23473, limit 10,001 | 10,586 (10,586, 10,635, 10,103) | 10,320 (10,320, 10,293, 11,944) | −2.5% | 10,001 rows both; buffer hits 6.33M vs 6.31M |
| (d') list 19587, limit 10,001 | 7,323 (7,323, 7,352, 6,940) | 7,060 (7,060, 6,941, 8,523) | −3.6% | 10,001 rows both; buffer hits 5.25M vs 5.24M |
| (f1) `resolveTradeSides` lists, user with 94 | 0.54 (0.52, 0.54, 0.54) | 0.56 (0.56, 0.55, 0.64) | +3.5% (19 µs) | 89 vs 88 rows; 416 vs 413 buffers |
| (f2) `computeHaveIndex` | 0.148 (0.147, 0.204, 0.148) | 0.141 (0.139, 0.141, 0.157) | −4.7% | 33 vs 27 rows; 60 vs 56 buffers |
| (f3) `mutualPartnerIds` candidate read, 20 partners | 442 (442, 654, 400) | 544 (295, 544, 567) | +23% | 4 rows both; 19,269 vs 19,265 buffer hits, no reads |

(f3) crosses the 10% line on its medians, but both sides did the same work: same plan, the same rows, buffer hits 4 apart, all from cache. A 4-buffer difference cannot cost 100 ms, and the runs overlap (old 400 to 654, new 295 to 567; warm 408 vs 273), so the gap is noise on a CPU-bound 0.3 to 0.7 s read. Each of (d) and (d')'s slowest run was the last new run, with about 1,900 and 1,400 more disk reads than the old run before it: cache churn, not the predicate.

Existing cost, the same old and new (a lead, not investigated): the pairs query takes 8 to 12 s per batch. In (c)'s plan the planner estimates `cand` and its joins at 1 to 108 rows where they carry 6,448 to 854,567, so it nests loops throughout. The reverse join takes about 9.3 of 11.4 s: 6,448 want entries meet 854,567 offer entries by slug, each probed on `lists_pkey` (2.56M buffer hits, about 3.4 s to the hash), then the per-row hidden-partner and partner subplans in the outer filter cost about 5.7 s on 157,148 rows. The `want_alert_sent` anti-join runs only after that, on 161,213 pairs.

## Local proof

Run 2026-12-12 for tasks 4.1 on the local stack, with two local accounts (`localtest1` the recipient, `localtest2` the lister) and the worker's want-alerts job run by hand between steps, at this change's working tree on `02a4ea25`. Row and notification ids below are local ones, not production's.

Safety gate: the main database, Redis and Centrifugo were local; the indexer database was production, read-only; S3, mail and analytics were overridden to dead values in each process's environment. No `.env` file was edited.

| Step | Result |
| --- | --- |
| A draft, and a post taken off Trade, holding what `localtest2` lists and wants | No `want_match` and no `have_wanted` for `localtest1`, in either direction |
| An ordinary want list in no post, off Trade | Alerted, as before (notification 382636) |
| A followed list beside a silent own side, `localtest1` on Can swap, both orientations (Has follows, and Wants follows) | Each alerted under Any for a one-sided match (382651, 382654) |
| Post again | Off-period listings past the overlap did not alert; entries on a recheck list from the 24 hours before the return alerted once (382657, 382658); new listings alerted within one run |
| `localtest2` takes its listing's post off Trade and posts it again | No alert for `localtest1`: the return's own scan had already alerted `localtest2` in reverse for those pairs, spending the shared key (Decision 3). Matches `web-notifications` The other list comes back on Trade as corrected |
| For you, Compare with, Browse rings, a post `localtest1` hid, the offer builder's Only what I want and its wanted marks | Each left the silent lists out; the hidden post stayed hidden |
| The Not on Trade hint | The right line per case, in en, ko and ja |
| `bun run check` at the root | 27 of 27 tasks pass |

Not provable locally: an off-period entry dropping off a recheck list after 24 hours.

Two observations, both `main`'s behaviour and not this change's: Post again alerts other users about the post's own entries (the source scan, Decision 3); and a post taken off Trade and put back between two job runs is never re-scanned, since `state.discoverable` never saw it leave (`index.ts:80-81`).

The local rows were left in place. A cleanup draft (not run), the step log and the throwaway proof scripts are kept outside the repository's tracked files, in the git-excluded folder `.claude/worktrees/prototypes/off-trade-local/` of the checkout that ran the proof.

## Open Questions

None. The one question, Decision 4's wider effect, was answered by the owner on 2026-12-12 (Decided by the owner).

## As built: the check after the deploy

The owner deployed worker and web by hand at about 01:19 UTC on 2026-12-12 (the worker container's start time). Tasks 5.2's check ran read-only on 2026-12-13 at 17:11 UTC, about 40 hours after, in read-only transactions with a 30 s statement timeout.

| Direction | Alerts to a silent list since the deploy | In the 24 hours before the deploy |
| --- | --- | --- |
| Forward ("Someone has what you want") | 0 | 860 |
| Reverse ("Someone wants what you have") | 0 | 104 |

- A silent list is `post_only AND NOT discoverable`; 305 existed at the read, 113 of them want lists. A row counts when its recipient list was already silent when the row was written (`updated_at < created_at`).
- Plans. The plain joins planned a sequential scan of `want_alert_sent`, so they were not run. The forward count ran from the silent want lists' ids into the primary key (index scan on `want_alert_sent_pkey`, 1.7 s). The reverse count went from the silent have and sale lists' entries (1,358 entries, 1,033 collections, 77 lists) to every list holding the same collection, then looked up the full key in the primary key. As one statement it passed the 30 s limit and was cancelled; split into eight batches by list id it ran each batch well under the limit, over 134,662 keys in all.
- Limits. The reverse count misses an alert whose want entry was removed since. Both counts read today's silent lists, so a list that was silent then and is on Trade now is not counted, on either side of the deploy. The before numbers are a comparison, not the total of wrongly sent alerts.
