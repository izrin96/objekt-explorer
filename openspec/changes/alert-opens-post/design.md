# Design

## Context

Read on 2026-12-12 at `a9e30a42`, the branch of `alerts-when-a-deal-can-happen`, which carries `off-trade-posts-stay-silent` and `alerts-when-a-deal-can-happen`, built, with neither archived. No database was read for this design.

**What the bell opens today.** `ListItem` (`apps/web/src/features/notifications/notification-items.tsx:255-312`) is one `Link` to `/trade/for-you` with `match` (`payload.match ?? "any"`) and `list` (`payload.list.slug`) (`:270-271`). See matches is a label inside that link (`rowAction`, `sections.ts:13-17`), not a control of its own, so the row and See matches always go to the same place.

**What the payload holds.** `alertPayloadSchema` (`packages/api/src/schemas/notification.ts:42-48`): `list`, `count`, `latest` (at most 3 of `collectionSlug`, `partnerName`, `sourceListSlug`, optional `reason`) and optional `match`. No post. `mergePayload` (`lib/notification-group.ts:15-27`) adds counts and keeps the newest three, so after the third match the payload no longer knows where every match came from.

**Whose post the job knows.** `pairsSql` (`apps/worker/src/job/want-alerts/pairs.ts:43-52`) reads new entries only from `cand`: list sides inside a listed post (`listed_posts`, `services/trade/feed/query.ts:55-61`), and `p.post_id` is that side's `trade_post` row (`onTradeRowsSql`, `lib/trade-sql.ts:59-70`). A forward pair's `cand` is the other account's have or sale side (`pairs.ts:72`); a reverse pair's `cand` is the other account's want side (`:86`). So in both directions `postId` is the other account's post, and it always exists. The recipient's own list may be in no post, but that side is never `cand`. `judge` groups pairs by direction and alert key (`want-alert-match.ts:70-83`); a group holds more than one `postId` only when the source list is in two rows. `Alert` carries no post today (`:40-47`).

**How a post is addressed.** `/trade/@<handle>/<slug>` (`routes/(container)/trade/@{$handle}/$slug.tsx`). The handle is the owner's default profile's nickname, else its address (`tradeHandle`, `schemas/trade-person.ts:16-21`); a nickname that is no longer anyone's handle is a 404 (`@{$handle}/route.tsx:17-25`). The slug is the post's anchor list, its first side in the order have, sale, want (`slugTarget`, `features/trade/person-page.ts:28-37`); another side's slug redirects to the anchor. List slugs are fixed at creation (`nanoid(9)`, `services/list/create.ts:140`). A post keeps its row id while it stays one post, even when an edit changes its lead (`packages/api/docs/trade.md`, Trade posts). So the handle and the anchor can change after an alert is stored; the row id cannot. One `trade_post` row is two Browse posts when its lead takes no swaps (`postsCte`, `query.ts:18-46`); the post page shows posts that pass `feedWhere` with `skipHiddenPosts: false` (`query.ts:109-129`), and says "no longer on Trade" for any other slug (`person-page-view.tsx:86-109`).

**Precedent.** The bell already reads current data for stored rows: `withCurrentPartner` (`services/notifications.ts:149-163`). Chat post cards store a post id and resolve the post live (`schemas/chat.ts:107-113`, `:294-331`).

## Goals / Non-Goals

**Goals:** a row whose matches all came from one post opens that post; any other row, and every row stored before, opens For you as today; no migration; old and new web and worker mix safely in either order.

**Non-Goals:** which matches alert, grouping, labels, the For you page, the post page itself, the by-id post page (parked by the owner), and offer or trade notifications.

## Decisions

### 1. The payload names one post, or says there is none

`alertPayloadSchema` gains `post: z.number().int().nullable().optional()`: the `trade_post` id every match merged into the notification came from. Three states:

| `post` | Meaning | Row opens |
| --- | --- | --- |
| a number | every match came from that post | the post, when Decision 4 finds it |
| `null` | matches from two or more posts | For you |
| absent | stored before this change, or by an older worker | For you |

`mergePayload` takes the batch's post as one more argument, from a pure `onePost(ids)` beside it: the id when every id in the batch is the same number, else `null`. The merge:

- no existing payload (a new notification): the batch's post;
- an existing payload with the same number as the batch: that number;
- anything else, including an existing payload with no `post` key: `null`, since its earlier matches' posts are unknown.

Alternative: a `postId` on each `latest` match, and the row opens a post when all three agree. `latest` keeps 3 of `count`, so a notification of 5 matches from two posts would claim one. Rejected.

### 2. The worker carries the group's post

`Alert` gains `postId: number | null`: the group's `postId` when all its pairs share one, else `null` (a source list in two rows). `judge` sets it; nothing else in the verdict reads it. `insertAlerts` (`record.ts:55-62`) collects each group's alerts' `postId`s and passes `onePost` of them to `mergePayload`. `pairsSql` is unchanged: it already selects `post_id`.

Alternative: the recipient's post. The row should open where the deal is, which is the other account's post; the recipient's list may be in no post. Rejected.

### 3. Store the id; find the address when the bell lists

The worker stores only the row id. `listNotifications` finds the current address for the heads on the page that carry a number and returns it on each such item as `postPage: { handle, slug }`, never stored. The web links to `/trade/@{$handle}/$slug` when `postPage` is present, else to For you exactly as today.

Alternatives:

- Store the handle and slug at write time. Both can change after the alert (Context), and a stale nickname is a 404, not a redirect. The row could also not tell that the post has left Trade, so it would open "no longer on Trade" instead of For you. Rejected.
- A by-id page, `/trade/post/<id>`, that redirects. It is the page the owner parked, and it decides only after the click, with the same dead end for a post that has left. Rejected.

### 4. Which post opens: the post page's own rule

The read is `postsCte` and `feedWhere` from `services/trade/feed/query.ts`, with `on_trade` limited to the page's post ids:

- `postsCte` becomes `postsCteFor(onTrade: SQL)`, and `postsCte` stays exported as `postsCteFor(onTradeSql)` with its rendered text unchanged, so the feed and the alert job (`pairs.ts` imports it) run the same statement. The read passes `onTradeRowsSql(sql\`${matchableListSql("l")} AND tp.id = ANY(${ids}::int[])\`)`. Every `on_trade` reference in `postsCte` joins within one row (`a`, `p` and `h` share `post_id`), so limiting the rows changes no row's result.
- Its `WHERE` is `feedWhere({ viewerId, type: "all", slugs: null, slug: null, matches: null, skipHiddenPosts: false })`, the predicates the post page's feed applies: listed (not idle), owner not trade-blocked, no block either way, owner not hidden by the viewer. A post the viewer hid still opens, as its page shows it (`web-trade-person-pages` Hidden post on the person and post pages).
- The side: a `want_match` row's source is the row's lead, so the Browse post whose `type` is `have` or `sale`; a `have_wanted` row's source is the row's want list, so the post whose `type` is `want` or whose `partner_id` is set. A side off Trade is not in `on_trade`, so it finds nothing.
- The slug is that post's anchor, `lists.slug` of `posts.id`. The handle is `tradeHandle` over `fetchAddresses` of the owners, as `resolveTradePerson` does (`services/trade/person.ts:39-49`). An owner with no linked profile has no handle and gets no `postPage`.

Alternatives:

- Filter the existing `postsCte` by `posts.post_id`. `on_trade` is referenced three times, so Postgres materializes it over every post on Trade, on every bell page. That is the shape that took production down on 2026-11-21 (`docs/trade.md`, Can swap and Open to). Rejected.
- A small statement of its own on `trade_post` by id. It would restate idle, Trade state, the two-posts split and every partner rule, and drift from the post page. Rejected.

Known limit: `feedWhere` does not read holdings, so a post whose objekts have all gone (the post page's "sold out") opens and says the post is no longer on Trade, above the owner's other posts. Reading holdings on every bell page costs an indexer read per owner; not done.

### 5. The fallback is For you, as before

When Decision 4 finds no post (taken off Trade, deleted, idle, blocked or hidden person, no profile), the row opens the For you target it was made with. The alternative, opening the post page anyway, lands on "no longer on Trade", while For you still lists who matches the list now.

### 6. See matches stays; no copy changes

The row and its label are one link, so the label goes where the row goes. The post page rings the user's matches on that post and lists them first on each strip (`web-trade-browse` Strip), so See matches still names what the user sees. No message key changes, so en, ko and ja are untouched; Discord format output, the CSV export and the changelog are outside this change.

Alternative: See post on rows that open a post. A label that changes with the post's state, and a new key in three languages, for a page that does show the matches. Rejected here; Open Question 1.

### 7. No highlight of the alerted objekt

The ring already marks it, first on its strip and in the "+N" sheet. A highlight needs a search parameter on the post page, carried through the anchor redirect, for one objekt of up to three named. Left out; Open Question 2.

### 8. Old and new, in any order

The web app serves `/rpc`, so "web" below means its API and its pages together; a tab opened before the deploy runs old pages against the new API.

| Web | Payload | Result |
| --- | --- | --- |
| old | with `post` | the old API's `notificationSchema` strips `post`; For you |
| old pages, new API | with `post` | the pages ignore `postPage`; For you until a reload |
| new | without `post` | no `postPage`; For you |
| new | with `post` | the post, or For you |

An older worker merging into a row with `post` writes a payload without it (old `mergePayload` builds a new object), and the new worker then treats that row as absent: `null`, For you. A rollback finds nothing it cannot parse. No migration: the payload is `jsonb`.

### 9. Cost

One extra statement per `notifications.list` call, only when a head on the page carries a post number: at most 20 `trade_post` rows by primary key, their lists by primary key, and the `feedWhere` `EXISTS` lookups; then one `fetchAddresses` for at most 20 owners. Before deploy, a read-only plan on production (tasks 6.1) must show index lookups only.

### 10. Tests

Lint bans database imports in `*.test.ts`, so the SQL is proved in the local run (tasks 5.1) and the plan on production (6.1). Pure tests:

- `packages/api/src/lib/notification-group.test.ts`: `onePost` and `mergePayload`'s rules in Decision 1, each row; a payload with `post` absent, `null` and a number parses.
- `apps/worker/src/lib/want-alert-match.test.ts`: an alert's `postId` is its group's post; a group whose pairs carry two posts gives `null`.
- `apps/web/src/features/notifications/alert-link.test.ts`: `alertLink` gives the post page with `postPage`, and For you with the stored `match` (or `any`) and the list's slug without it.

## Risks / Trade-offs

- [A new read on every bell open.] → Bounded by primary keys and the 20-row page; read-only plan before deploy; Sentry check after.
- [`postsCte` is on the hot feed and the alert job.] → Its rendered text must not change; tasks 2.1 diffs it before and after.
- [Specs that still say For you.] → Spec order, below.
- [A sold-out post opens its "no longer on Trade" page.] → Decision 4, known limit.

## Migration Plan

No migration, no backfill.

1. Read-only plan on production (tasks 6.1), with the owner's go-ahead.
2. Deploy worker and web from one commit (the owner's step). Either order is safe (Decision 8).
3. Check (tasks 6.2).
4. Rollback: revert and redeploy both. Rows with `post` parse in the old code; their rows open For you again.

## Spec order

The two siblings add requirements that are not yet in the main spec, and the validator compares with the main spec, so this change adds requirements only. After both siblings archive, tasks 7.1 adds MODIFIED deltas, copied whole from the archived spec, every scenario kept by name:

- **Alert reasons in the bell** (`alerts-when-a-deal-can-happen`). "See matches SHALL open the target Want-list alerts and Reverse-direction alerts give" becomes "See matches SHALL open what A list alert opens the other person's post says." "A sale alert", "A buyer alert" and "A Can swap alert" name one match, so each opens that person's post. "The latest match leads" gets its two matches from two people and keeps its For you outcome. "An alert from before" and "Labels follow the language" stay.
- **Alerts sent before a list went quiet** (`off-trade-posts-stay-silent`). "Its See matches SHALL open For you in the notification's match mode" becomes "Its See matches SHALL open what A list alert opens the other person's post says; where that is For you and the list is no longer a Compare with choice, ...". "Opening an earlier alert" and "After Delete post" name an alert whose matches came from two posts, and keep their outcomes.

The main spec's Want-list alerts and Reverse-direction alerts keep "The alert's target SHALL be For you". Their text runs far past 500 characters, so this change does not restate them. The ADDED requirement says the row opens the post "not the For you target", so their target sentences, and the scenarios that link an alert to For you ("New sale listing matches a want list", "Mutual match", "Unlinked want list under Can swap", "Opening the alert", "Unlinked have list under Can swap"), still state the target, which a one-post row passes over when opened. Open Question 3.

## Open Questions

1. **See post for a row that opens a post?** Recommendation: no. The page shows the match ringed, and one label keeps the row stable when the post leaves Trade. If the owner wants it: en "See post", ko "게시물 보기", ja "投稿を見る", beside the existing "See matches" (매치 보기, マッチを見る).
2. **Highlight the alerted objekt on the post page?** Recommendation: no, until users say they cannot find it; the ring and the order already lead with it.
3. **Restate the For you target in the main spec?** Recommendation: when the siblings archive, split "The alert's target" out of Want-list alerts and Reverse-direction alerts into a requirement of its own, under 500 characters, that names both targets. Until then the precedence sentence holds.

## Production plan

Read-only on production, 2026-12-14 about 06:30 UTC, before any deploy. The session had `default_transaction_read_only=on` (checked first) and `statement_timeout=5s`. The statement is the one `alertPostsSql` renders, with the 20 most recently bumped `trade_post` ids and the viewer who received the most of the latest 3,000 list alerts.

- Three runs of `EXPLAIN (ANALYZE, BUFFERS)`: execution 1.8 ms, 1.7 ms and 3.9 ms (median 1.8 ms); planning 6.3 ms, 6.0 ms and 13.4 ms. The limit was a median under 50 ms.
- `trade_post` is read through `trade_post_pkey` and `lists` through `lists_pkey`, in the limited `on_trade` and in the anchor join. No sequential scan of `trade_post`, `lists` or `list_entries`. 334 shared buffer hits, no reads.
- `on_trade` held 39 rows for the 20 posts; the statement returned 20 rows.
- One sequential scan, on `user_block` (316 rows, 5 pages), under the block filter of `feedWhere`. The feed runs the same condition. On a table of that size the planner prefers it to the index; it is not one of the three tables the gate names.

Passed.

## After the review

The review found one defect, fixed before the commit: post pages were kept by post id alone, so a "has what you want" row and a "wants what you have" row from one `trade_post` shared a result. With one side off Trade, or with a row that is two Browse posts, one of the two rows opened the wrong page. The side picking now lives in `packages/api/src/lib/alert-post-pages.ts`, keyed by alert type and post id, with tests for both cases.

## Local proof

Run 2026-12-14, 06:46 to 06:58 UTC, for tasks 5.1, on the uncommitted build in the `alert-opens-post` worktree (base `202ab09a`). The local dev server ran from the worktree. The worker's `want-alerts` job ran by hand once per step, 13 runs. `localtest1` was the recipient and `localtest2` the lister. The `LOCAL_TEST3` credentials sign in as a local copy of an existing account, which listed only in step 4. Lists, posts and entries were made through the dev server's API as each account. After each step the payload was read from the database, and `notifications.list` was read as `localtest1`, with the href that `alertLink` gives each row. Ids are local ones.

Safety. The main database, Redis and Centrifugo were local in every process. Each worker script refused to run unless the `DATABASE_URL` host was `localhost` and the database was `prodcopy`. The dev server held a local Postgres backend and a local Valkey client after its first request. The production indexer was read only for holdings, in sessions whose `default_transaction_read_only` was checked `on`. S3, mail, analytics and Sentry were overridden to dead values in each process's environment, which take precedence over `--env-file` (tested). Nothing was written to production.

Three states were set by SQL on local rows, because no API call makes them:

- Step 5 removed the `post` key from one unread notification, the shape the code before this change writes.
- The swap step set `want_on_trade` false on one row. `takeDownPost` takes both sides off, and `savePost` removes a dropped side from the row.
- The sale step set `takes_swaps` false on a Sell or swap row that has a want list. `savePost` refuses Sell with a want list unless the sale takes swaps, and the local copy of production holds no such row.

Results:

1. Has side. `localtest2` listed ChaeWon D2 307Z, which `localtest1`'s want list wants, on a have-only post (row 1002858). `want_match` 382716 stored `post` 1002858. The API returned `postPage` with the post's anchor slug. In the browser (during step 6), the row opened that post, outlined, with the objekts ringed. Pass.
2. Wants side. A want-only post (1002859) wanted a collection on `localtest1`'s have list. `have_wanted` 382717 stored `post` 1002859 and opened that post. Pass.
3. Same post, same day. A second collection on post 1002858 merged into 382716: one notification, count 2, `post` still 1002858. Pass.
4. Second lister. `localtest3` wanted a second collection of the same have list from its own post (1002860), which merged into 382717. `post` became `null`, there was no `postPage`, and the row opened `/trade/for-you?match=any&list=…`. Pass.
5. No `post` key. With the key removed from 382720 (`post` 1002861), the row opened For you. A new match from the same post then made `post` `null`. Pass.
6. Off Trade and back, block and unblock, hide, on 382716. Off Trade and blocked gave no `postPage` and opened For you. Back on Trade and unblocked opened the post again. Hidden kept `postPage`, opened the post, and its ⋯ menu offered Unhide post. Pass.
7. New lead. `localtest2` replaced the post's have list with another one. Row 1002858 kept its id. The row's `postPage` slug changed to the new list's slug before the job ran again, and stayed there after it ran. Pass.
8. Swap post (row 1002862, have and want). `want_match` 382724 and `have_wanted` 382723 both stored `post` 1002862 and both opened the post. With only the want side off Trade, `want_match` still opened the post, and `have_wanted` had no `postPage` and opened For you. Pass.
9. Sale post that takes no swaps, with a want list, in one row (1002863). `want_match` 382726 and `have_wanted` 382725 both stored `post` 1002863. The API gave `want_match` the sale list's slug and `have_wanted` the want list's slug, and each row linked there. On the sale slug's page, the h1 names the sale post, but the outlined card is the want post. `PersonRow` focuses the first post whose `id` equals the row id (`person-row-view.tsx:72`), and both Browse posts of this row carry that id. This is the post page, outside this change, and only rows `savePost` cannot make reach it. The links pass; the page fails.
10. Browser, en, ko and ja at 1280 px, en at 390 px. Every row of the proof showed See matches, 매치 보기 or マッチを見る. Rows with `postPage` linked to `/trade/@{handle}/{slug}`, and the others to For you. Clicked in en: the sale, want and off-side rows. At 390 px: one resolving row and one fallback row. Clicked in ko: a resolving row. Clicked in ja: a fallback row. Each landed on its href. Pass.

The handle is the owner's default profile, so the row's text can name another of the owner's profiles than the one in the link. This follows `tradeHandle`.

Not proved locally: production-scale data (the plan is in Production plan), the deploy checks in tasks 6.2, and a mix of old and new web and worker (Decision 8). The local rows were left in place. A cleanup draft (not run), the step log, the scripts and the screenshots are in the git-excluded folder `.claude/worktrees/prototypes/alert-opens-post-local/`.

### The sale post step, read against production

The one miss above is on a row shape the proof made by SQL: a sale list that takes no swaps with a want list in the same `trade_post` row. Read-only on production on 2026-12-14, no such row exists (0 of all `trade_post` rows, on Trade or off), and `savePost` cannot make one. The step was an extra the review asked for, not one of task 5.1's own; every step 5.1 lists passed, so 5.1 is ticked. The post page's card pick (`person-row-view.tsx`, by row id) is left as it is and noted for whoever first lets such a row exist.

