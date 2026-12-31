# Trade

Part of `packages/api/AGENTS.md`, which points here.

## Trade matching

### Can swap and Open to

- `trade.people`'s chips read the one matching pipeline (`personMatches` over `recountPartners`), so a change to matching rules lands in one place.
- A post's own (post-only) list off Trade is left out of every read of the owner's lists: `resolveTradeSides` and `fetchViewer` for matching, `wantSlugsOf` for the offer builder, and the recipient's want lists in `fetchOffers` (Not on your wants) and `givesWanted` (chat requests), each judging it by `ownMatchListSql` (`ownMatchList` is its Drizzle form) or its pure twin `inOwnMatches`. A new read of the owner's lists goes through one of them.
- A Sell only sale list never counts toward Mutual, though it counts toward the one-way counts.
- A want list's Open to is two booleans: Swaps only is `match_have` true and `match_sale` false, Swaps or buying both true, Buying only `match_have` false and `match_sale` true.
- A have list counts only against a want list with `match_have`, a sale list only against one with `match_sale`.
- `candidates.ts` CTEs keep row estimates the planner can trust: read the real `list_entries`, take the viewer's own lists (`my_lists`) and union flags by `LEFT JOIN`, and match no side to its post through a two-column `IN`. A CTE estimated at one row turns the joins after it into nested loops, which took production's main database down on 2026-11-21.
- For you's ranking has two starts, chosen by `startsFromCollections` (`lib/trade-rank.ts`). Up to 1,000 collections it reads the entries that share one of the viewer's collections; above that, and for named people (`ownerIds`), it reads the partner lists' entries. The first start runs with `enable_nestloop` off, because the planner misjudges those entries: left free, 6 of 40 viewers took over 6 seconds. Time a change to either start on several sizes of viewer, and compare the answers inside one snapshot.
- For a viewer with thousands of collections, the ranking's cost is what it does with the matched entries (up to 137,000), not reading them. So `grouped` sorts once, by the slug's `place` in place of the slug, and sends the entries as plain columns that `toCandidate` puts back together. An object built per entry, a `DISTINCT` on one, or an `ORDER BY` that is not a start of `entryOrder` adds a second sort and about doubles the time. Named people (`ownerIds`) sort by the slug itself: ranking the viewer's collections first took the alert job longer than it saved.
- A read about named posts limits `on_trade` through `postsCteFor(onTrade)`, as `alertPostsSql` does with `onTradeRowsSql(... AND tp.id = ANY(...))`, and one about named people through `postsCteOfOwners(ownerIds)`; neither filters `posts` afterwards: `on_trade` is referenced three times, so Postgres materializes it over every post on Trade. `fetchFeedOwners` still filters afterwards: it asks about hundreds of people at once, and limiting it first was not clearly faster.
- A test on each post reads its sides from the `posts` row, never by joining back to `on_trade`: a CTE has no index, so that join scans every side on Trade once per post.

### Versions

Which version a want asks for is in `docs/lists.md` (Wants of one version). On the Trade path:

- `recount` (`lib/trade-rank.ts`) runs per want key and merges the results into one `Match` per slug. A want with no copy that fits gives no match and no `Dropped`, so nothing hints at the other version. `swapPairs` says which lists of a match fit which: Can swap pairs posts through it, never through every list of one side with every list of the other.
- The viewer's indexes are keyed by match key. Look an entry up with `listsFor` (`lib/trade-viewer.ts`), never with `index.has(entry.slug)`; `matchIndexOf` gives the plain slugs that SQL takes.
- A cached post entry stays undecided until its cache ends, up to 15 minutes past the 25. That can cost a match and never makes a wrong one.
- The worker passes its own `undecidedSince` to `mutualPartnerIds`, so that an alert and Can swap agree on a copy just marked.
- The feed's `version` filter runs in stage 2: `keepsVersion` (`lib/trade-feed.ts`) alone says what Original and RS keep, and a copy whose version is not known shows under neither. `reprintSides` (`services/trade/feed/reprints.ts`) only gives stage 1 a wider set for RS, so that pages fill. A change to what `keepsVersion` keeps under RS needs `mayHoldReprint` and `matchesIndex` (`feed/query.ts`) to stay as wide. With a version chosen, WTS keeps a post by its sale side alone and WTB by its want side (`askedSideOf`).

### Caches and Redis

- Every Redis read on the Trade path goes through `redisFailOpen` (`services/redis.ts`), so an outage costs the cache, not the feed.
- The ranking caches (`trade:*`) carry a version; bump it when the cached value changes shape or meaning, including a count read through post keys.
- Under Any, For you takes its Mutual people from the One way ranking (`getOneWayPeople`), which holds them all, since the candidate cut keeps Mutual people first (`ORDER` in `candidates.ts`). `getMutualPeople` reuses that ranking while it is cached, and doesn't cache what it takes from it, since a second five minutes would put Mutual up to ten behind. Otherwise it ranks only the Mutual people: ranking everyone checks the ownership of several times as many objekts, and the user menu, Can swap alerts and the pages of lists that match both ways open or count Mutual alone.
- A write that can change who matches (a list, a post, a bump, a hide, a block, a sanction, a Cosmo link) bumps the person's `tradeVersionKey` after it commits, through `touchList`, `bumpTradeVersions` or `bumpSafetyVersions`. It drops their cached matches, and the worker tests a waiting want alert again only when it moved. The worker's rule refresh alone uses `bumpRuleVersion`, which has it test fewer (`apps/worker/docs/want-alerts.md`, Want alerts); every other write keeps to the three above.
- The stored people order (`trade:people-order`) keeps a scroll steady while the rankings refresh separately. Its first read can't tell that a filter leaves a Can swap person no WTT post, so `sectionOf` decides from the posts kept, `orderReader.toOneWay` moves that person to their place in One way (`rank`), and the page stores the changed order under a new token. When that order is lost mid-scroll (its hour is over, or a deploy), it is built again without those moves, so one moved person can be skipped, or some shown twice, until the feed is opened again. `readBudget` caps extra reads per request so sold-out people cannot chain recounts.

### Partner rules, hidden and idle posts

- A new Trade read that applies `tradePartnerSql` applies `hiddenRowsSql` too.
- A hide names a `trade_post` row and follows the row's lead through writes: `writePosts` applies the planner's `moves` before it deletes rows, since the `post_id` cascade would take the hides first.
- The feed tests hides as `post_id NOT IN (…)` over the viewer's set, hashed once per statement; a lookup per post costs about ten times as much for a viewer with hundreds of hides.

### Near matches

Near matches come only from the viewer index (`nearFor`) and never enter the recount, the rankings, their caches, alerts or chat cards.

## Trade posts

`trade_post` is the only place a pairing is stored: one row per post, its lead list and at most one want list, plus each side's Trade state, bumps and Open to. A post's id is its row id in every output.

Writers:

- `lockPosts` takes `lockTradeLists`, then reads the person's lists and rows in a statement of its own: the locking statement returns only the lists that existed when it began.
- `writePosts` runs the pure `planPostChange`, which plans only the rows the write names (its component) and leaves every other row as it is. A row a missed writer left wrong stays wrong until drift finds it (`apps/worker/src/script/trade-post-drift.ts`).
- A post keeps its row id while it stays one post: the planner changes a row's lead rather than deleting and re-inserting it.
- `savePost` finds the row it edits by `replaces` (the anchor's slug, among posts on Trade) or by `again` (the caller's id and the post's number, on Trade or not; Post again). A slug can't name a post off Trade: a list can be in two posts. With `again`, `planPost` takes the row's own lists as the post being edited (`postOfRow`), so sides the save drops leave as in Edit post. With neither, or a number that is gone, it is a new post, which lands on a row its lists lead.
- `saveChange` (`lib/trade-post-save.ts`) turns the plan into what `writePosts` writes; its tests hold the saves that must keep the row.
- `writePosts` writes `lists.discoverable` last ("on Trade in some post"); other writers leave it.
- `bumpPerson` bumps under `lockTradeLists`: its statement reads the snapshot it began with and would otherwise miss a row inserted while it waited.
- `list.edit` takes no Trade state. Off Trade, its Open to and `takes_swaps` writes are a `CASE` that keeps the stored flags if the list went on Trade, or was paired, since it was read.
- A side a save drops goes to `writePosts` as `removed`, never `off`: an off side would get a row of its own, and every insert spends a post number that never returns.

### A post's ratio

`trade_post.ratio_give` and `ratio_get` hold what a Swap post asks, any `give` of the owner's for `get` of the other's, as typed (4 for 4 is not 1 for 1). A new offer on the post must meet it (`docs/offers.md`, The post's ratio at Send); a post with only Wants has no list an offer asks from, so nothing is checked there.

- **Null, null:** the owner never said, and the post reads its lists' Ratio for all on each tile, as every post did before the columns.
- **1, 1:** the owner said it has no ratio, so it is never enforced. It is not the same as null, or removing the ratio would bring a list's back.
- **1, null:** 1 for 1. Every build from before it stores 1, 1 for "no ratio", so 1, 1 can't be read as a ratio; it reads a null as never said, and its saves write both columns. A query by hand for posts with a ratio must name this form.
- **`savedRatio`** (`lib/trade-post-save.ts`) alone turns a save into these. 1 and 1 in the input is 1 for 1 only with `typed`, which the composer sends with its ratio line; without it, as from an older tab, it is none.
- **`postRatioOf`** (`schemas/trade-ratio.ts`) is the only reader. It ignores the columns of a Sell or Buy post, whose deal is a price: a build from before the columns leaves them there when it changes a post's kind. `savePost` stores null for one, and keeps the stored pair when the input names no `ratio`, which is what an older tab sends. Saving a ratio bumps nothing.
- **An entry's own ratio and its list's stay apart in the cached entries.** `assemblePost` and `fullSide` put the list's on the tiles only for a post that never said its own, since the post's ratio is not in the cache.
- **Tiles with their own ratio lead their rank** (match, near match, the rest) in `rankedStacks`, or their chips would hide behind "+N". Not on a side whose list's ratio is on every tile.

### Reading posts

- **Posts are built per row**: a list in two rows is in two posts, each taking its row's Trade state and bump (`sideStateOf`, `sideStateSql`).
- **A read that names only a list takes the union** of its sides (`listTradeStateSql`); a read about a list as such stays on `lists`.
- **`fetchUntradeable` is `entryVerdict` in SQL**: what a post drops as gone is what For you calls not tradeable, so change both together.
- **A set shows whole or not at all.** `computePostEntries` drops every entry of a set the owner's tradeable entries don't fill up to its `size`, so no reader of a post's entries checks again. `computePostCounts` reads `list_entries` itself, so it alone settles sets too.
- **A set goes out as its name's parts and its slugs, matches first.** `rankedSets` (`lib/trade-feed.ts`) works out `name` from every objekt, because a feed post then keeps 24 slugs. `matched` counts the first slugs that match, or are near in a set with no match. `asks` is the number wanted as `wantsOf` gives it, so the set's own number and its objekts' ratios added up look the same, and an even swap has none. A side can hold 500 sets, so only the ones shown are named (`toTile`).
- **A side's `items` never holds a set's objekt**: the sets are in `sets`, and `copyCount` still counts their objekts. The chat card alone keeps them in its strip, with no price: it has no set tile, and none can be bought alone. The card's `versions` run beside its `items`, and are absent when no want on it names a version.
