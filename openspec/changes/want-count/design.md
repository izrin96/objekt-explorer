# Design

## Context

See proposal.md for why. The owner settled every question on 2026-12-22 (Settled answers, below).

**What several rows mean today.** The unique index on `list_entries` covers only non-null `objekt_id` (`packages/db/src/schema.ts:197`), and a want entry leaves it null. So a want list can already hold several hand-added rows of one collection.

| Reader | With 3 hand-added rows of one collection |
|---|---|
| Matching, Mutual, For you, near matches | one match: `GROUP BY`, `DISTINCT` or a `Set` by slug (`services/trade/matches/candidates.ts:88`, `lib/trade-rank.ts:260`, `lib/trade-person.ts:98`) |
| Trade post tile and its "+N" sheet | one tile with the number 3 (`stackEntries`, `lib/trade-feed.ts:81-105`) |
| List page | 3 tiles, or one reading 3 with Combine duplicates on |
| Composer preview and All objekts | 3 tiles |
| List rows on `/list` and the profile, `GET /api/v1/lists/previews` | the newest five rows, so 3 of the five artworks (`fetchListPreviews`, `services/list/read.ts:240`) |
| Discord text | `(x3)` with Show count on, otherwise one mention |
| CSV, `GET /api/v1/lists/{slug}/entries` | 3 rows |
| Closed-post check | a set of slugs, no count (`wantedOn`, `services/offer/picker/shared.ts:207`) |
| `removeReceived` | all 3 deleted by the first delivered copy (`services/list/received.ts:12`) |

**Other code that deletes entries.** `syncRuleEntries` (`services/list/rules/expand.ts`) deletes only rows with a `rule_id`. `apps/worker/src/job/drain.ts` deletes only from profile-bound lists, by objekt id. Neither reaches a hand-added want row. `detachRule` deletes the rule's row when the collection is also there by hand, so the count survives Turn into objekts.

**Production, read-only, 2026-12-22.**

- 3,079 want lists hold 286,517 hand-added rows and 571,015 rule rows.
- 1,311 collections on 32 want lists have several hand-added rows. 15 of those lists are on Trade. One list off Trade holds 12,288 rows of one collection. The next highest is 12.
- 11,263 collections on 119 want lists are wanted both by hand and by a rule.
- 902 want lists have "Remove objekts I get in a trade" off, 442 of them on Trade.
- 420 of 35,483 trade sides hold 2 or more copies of one collection.

## Goals / Non-Goals

**Goals:**

- Readers that already understand several rows keep working unedited.
- Every write that can change a count holds the list's row lock: Set count, adding, Copy into, Turn into objekts, a verified delivery and Always remove. Remove needs none, since it deletes every row it names.
- Two deliveries at once lower the count by two.

**Non-Goals:**

- No change to any matching query, ranking cache or alert.
- No check of a count when an offer is sent.

## Decisions

### 1. A count is that many rows

"Want 3" is three `list_entries` rows with the same `list_id` and `collection_slug`, and null `objekt_id` and `rule_id`. There is no migration.

*Alternative: a `want_count` column.* It needs a migration, a new factor in every reader in the table above, a new CSV column and a new API field. Until each reader is changed, it shows 1. Rows cost disk and row reads instead, which the limit of 20 bounds.

### 2. The rules live in one pure module

`packages/api/src/lib/want-count.ts`, with no database import, so `bun test` covers it. `WANT_COUNT_MAX = 20` sits in `packages/api/src/schemas/list.ts`, where the web reads it too.

- `countChange(rows, slugs, count)` returns `{ missing, removeIds, add }`. It keeps the oldest rows. A row it adds copies the highest ratio and the newest `created_at` of the collection's rows.
- `fitWants(slugs, held, skipDups)` returns `{ add, skipped, overLimit }` for an add. Each row it adds to a collection already there copies that collection's highest ratio.
- `receivedRows(legs, rows)` returns the ids that deliveries take (Decision 4).

A raised count copies `created_at` because it is the same want, not a new one. The want-alert query treats an entry newer than a hide as a reason to alert past that hide (`pairs.ts:106`), and a count must not do that.

### 3. `list.setCount`

Input `{ slug, collectionSlugs (1 to 500), count (1 to 20), removeOnReceive?: true }`. In one transaction, it:

1. locks the `lists` row `FOR NO KEY UPDATE`, the lock Copy into and Add rule already queue on;
2. reads the hand-added rows of those collections;
3. refuses `list_count_entry` and writes nothing if a collection has none;
4. applies `countChange` in one delete and batched inserts;
5. with `removeOnReceive`, turns the switch on.

It then calls `touchList`. It takes collections and a target number, not entry ids and a difference, so sending it twice ends in the same state. It refuses any list type but want with `list_count_list_type`. It shares the `list-add` limit of 60 a minute.

### 4. Received copies lower the count under the list's lock

`removeReceived(tx, legIds)` keeps its name, callers and transaction. Inside, it:

1. locks the receivers' want lists that have the switch on and hold one of the collections, in id order, `FOR NO KEY UPDATE`;
2. reads the legs and the hand-added rows in a new statement, with both times as epoch microseconds;
3. asks `receivedRows` which rows to take, and deletes them by id.

`receivedRows` works per list and collection. It takes the legs from the earliest `verified_at`, and each leg takes the oldest row still there that was created before it. A leg with no such row takes nothing. It ignores ratios: every write that adds a row copies the ratio, Set ratio writes every row, and no duplicate on production had mixed ratios on 2026-12-22. So the rows left carry the same one. This keeps "Added back after the trade" and "Switch turned on later" true.

*Why a lock.* Two trades that deliver the same collection at once would both pick the oldest row. The second delete would find it gone, and the count would fall by one instead of two. `FOR UPDATE SKIP LOCKED` on the rows avoids the wait, but it also skips rows that Set ratio holds at that moment, and then the delivery is lost.

*Lock order.* `confirmLeg`, `acceptCopy` and the verifier's settle all lock the trade row first. Checked on 2026-12-22: no code locks a list and then a trade.

### 5. Always remove takes the trade

`list.dropReceived` gains an optional `tradeId`. With `always` and `tradeId`, one transaction:

1. locks the trade row with `lockTradeRow`, as every verification does;
2. turns the switch on only where it is off, and stops if it was on already;
3. runs Decision 4's steps for that list, with the trade's verified legs to the caller, limited to the collections sent.

The flip in step 2 makes a repeated request safe: the second one finds the switch on and lowers nothing. The lock in step 1 covers a leg being verified at that moment. Either the verifier commits first, and step 3 sees its leg, or it waits, and then finds the switch on. Without the lock, that leg would lower the count in neither place.

It returns `left`, the collections of those still on the list, so the page can say whether the pressed line's collection left the list or its count went down.

Without `tradeId`, a tab from before the deploy gets today's behaviour. Remove (`always` false) is unchanged and deletes every hand-added row of the collection. It cannot lower by one, because nothing records that it was pressed: the line would come back and a second press would lower the count again.

`stillWantedOn` returns the number of hand-added rows, as `wantedOn[].count`. It counts them in a subquery of its own, because its main query joins legs to rows (two legs and 3 rows would give 6) and leaves out rows added after the leg, which Remove would delete.

### 6. Adding

- **`addToList` on a want list** moves its read of what is held into the insert's transaction, under the list's lock. Several rows now mean something, so two tabs adding at once must not make "want 2". With `skipDups`, it adds only collections not on the list by hand. Without it, it adds one row per slug sent, up to 20 a collection, and returns the rest as `overLimit`. General, have and sale lists keep today's path.
- **Copies** (`buildCopyRows`, mode `rows`) keep at most 20 rows of a collection when the target is a want list, and count the rest as left out. `withoutHeld` already skips a collection the target holds, so the target's count stays.
- **Turn into objekts** (`detachRule`) locks only the rule today. It takes the list's lock first, so an add, or a second rule that overlaps, cannot leave a collection wanted twice.

### 7. The builder's mark

`offer.candidates` (side `mine`) gains an optional `wantCounts: Record<slug, number>`. It is present only when the request names a `wantList` that `giveNarrowing` accepts: the partner's, a want list, and on Trade. It counts hand-added rows, for the collections on the returned page. `wantListOf` already reads every row of that list, so it selects `rule_id` as well and adds no query.

`giveWantedOptions` returns the counts beside the ids. `giveMarks` walks the picks in order, those the recipient asked for in a countered offer first, and marks each pick past the count `{ kind: "overCount", count }`. Picks the recipient asked for take up the count but never carry the mark. "Not on their Want" wins where both could apply. The mark is a warning at every level, so it never disables Send.

An offer on no post names no want list, so it has no counts and no marks. A collection wanted only through a rule has none either.

### 8. One tile per collection

- **List page:** on a want list `grouped` is always true, in the filters given to `ObjektVirtualGrid` and `NearMatches`. `CombineDupsToggle` is not offered, and `use-active-chips.ts` shows no `grouped` chip there, because sorting by duplicates and old links still set it. Selection holds one id per collection, its lowest entry id: Select all stores every row's id today, so unticking a tile would leave its other rows selected, and Remove would then take the whole collection. Remove from the select bar uses the expanded `targets`, as Set ratio does. Today it gets only the selected entry, which would lower a count instead of removing the collection. The total keeps counting copies.
- **Composer:** the pure `wantTiles(entries)` (`features/list/want-tiles.ts`) folds entries by slug for the Wants preview and All objekts. The preview slices tiles, so "+N" counts collections. `ObjektCard`'s existing `qty` shows the number, bottom-start, clear of the ratio chip. Ticking a tile ticks all its copies, and the numbers count copies, as Add objekts' tray does.
- **List rows:** `fetchListPreviews` reads want lists apart, up to 100 newest rows each (five collections at the limit of 20), and keeps the first five different collections. Its count stays the number of rows.
- **Trade tiles:** unchanged.

### 9. The dialog

`SetCountDialog` (`features/list/set-count-dialog.tsx`) follows `SetRatioDialog`: the same props, footer and focus handling, opened through `useEntryDialogs`. It uses the vendored `NumberField`. `CopyStepper` does not fit, because it is tied to the offer picker's captions and allows 0. The dialog starts at the highest count among the targets, at most 20.

It reads the switch from `list.find`, which only the owner can call. With the switch on, one line says the count goes down as trades deliver. With it off, the line says the count stays, and the switch is there to turn on for the whole list. Save sends the count and the switch together.

### 10. Rules

The hand-set count is the only number. A rule's row for the same collection adds nothing, and it is never counted, lowered or marked. When the hand-added rows are gone, the rule still wants the collection on its own terms.

### 11. Other open changes

- **`whole-post-ratio`** (not started) plans terms such as "all 4 of mine for any 3 from my Want", where N counts different collections. A give of 3 copies of a collection wanted 3 times would count as 1. Recommendation: copies up to the want count should each count toward N. The change that ships second settles it. Its planned `trade_post.want_count` column means N, not this count.
- **`slim-list-entries`** (not started) returns one row per entry, so it fits rows as counts. Both edit `list-view.tsx` and `preview.tsx`, so the second one rebases.

## Risks / Trade-offs

- **[The old worker deletes every row on the first delivery]** → The worker deploys first (Migration Plan).
- **[More rows on hot lists]** Matching joins `list_entries`, so 20 rows of a collection are 20 join rows before the `GROUP BY`. → The limit is 20 a collection and 500 collections a request. Task 8.3 times the matching reads locally at the limit, and tasks 9.1 and 9.4 compare production before and after, read-only.
- **[Accidental duplicates now read as counts]** → 15 lists on Trade already show the number. Their owners can now lower it. The 12,288-row list stays until its owner does.
- **[Raising a count moves its tile to the front of a Trade strip]** A strip orders by newest row id. → Accepted. A newly added want does the same.
- **[Raising a count makes the alert job read the collection again]** → `want_alert_sent` is keyed by want list, source list and collection, so nothing alerts twice.
- **[Two expiring trades between the same two people could deadlock]** `autoAccept` locks lists one leg at a time. → Postgres ends one transaction, and the worker's next run repeats it.
- **[One delivery can lower a count twice]** With the switch on, a delivery takes 3 to 2. If the owner then turns the switch off, that trade's page shows the line again, and Always remove takes 2 to 1. Nothing records that a leg has already lowered a count. → Accepted. It takes two deliberate steps, the line and the message both show the number, and Set count repairs it. A record per leg would need a migration.
- **[The sender ignores "They want 3"]** → Accepted by the owner. The recipient can decline.

## Migration Plan

There is no schema change and no data write.

1. Deploy the worker. It lowers by one per copy. With the old web, that changes only the 32 lists that hold several rows.
2. Confirm on the VPS that the worker runs the new image.
3. Deploy the web.

**Rollback.** The web can go back alone. Counts stay as rows, Trade tiles still show them, and a leg closed on the old web (marked received, or a different copy accepted) deletes the whole count. Do not take the worker back while the new web is live.

## Settled answers

Owner, 2026-12-22:

1. A count is rows, not a column.
2. A count never refuses an offer. Copies past it carry a mark.
3. The hand-set count wins over a rule on the same collection.
4. Matching counts collections.
5. Set count is an entry action. Adding again still skips.
6. The maximum is 20.
7. Existing duplicates stay and read as counts.
8. The Set count dialog offers the switch while it is off.
9. The trade page's Remove takes the collection off. Always lowers by what the trade delivered.
10. A count falls on delivery, not on accept.
11. Only the sender sees the mark. Prefill stays at one copy.
12. A want list always shows one tile per collection.
13. The "Nothing to add" message names Set count on a want list.

Chosen while writing, not asked:

- Set count takes at most 500 collections at once.
- An offer on no post carries no "They want N" mark.
- In All objekts, ticked numbers count copies.
- The double count after turning the switch off and on again is accepted (Risks).

## As built

Checked on 2026-12-22 against a throwaway copy of the local database, dropped afterwards. Service checks called the real services; browser checks used the dev server as the owner, another member and a signed-out visitor. Nothing was written to production.

### One fix the browser found

The list page's grid sorts a tile's rows with the page, newest first, while the select bar looks a tile up by its oldest row (`wantTiles`). A tile wanted several times was therefore ticked under an id the bar did not know, and Set count, Set ratio and Remove skipped it without a word. `oldestFirst` in `want-tiles.ts` now puts the oldest row first where the tile is drawn, with a test. The composer never sorts its entries, so it was not affected.

### Three fixes from the code review

- **Set count in Compare.** The page kept Compare's old rows after a list change, so Remove there took one row of a raised count. `useListInvalidation` now reloads Compare too. Checked in the browser on a public list with the save answered in the page: Compare reloads with the fix and does not without it.
- **An any-copy ask.** It freed every copy of its collection from "They want 1". `askedGives` now lets each ask cover one copy, the first added. "Not on their Want" still skips every copy of a collection they asked for, as before this change. Tests cover both.
- **The message after Always remove.** With two collections on one list it could say the count went down for one that had left. `left` now names the collections still on the list, and the message is about the line pressed. Tests cover it.

### Three more fixes, from a review of those fixes

- **An ask for several any-copies.** A counter merges "any copy" picks of one collection into one pick with a count, and the first fix counted that pick as one copy, so the second copy they asked for could read "They want 1". `askedOf` now adds up the counts, and `askedGives` and `giveMarks` count a pick still waiting for its copies in full. Tests cover both.
- **New page, old server.** While the web is being swapped, or after a rollback, `dropReceived` answers without `left`, and the page said "Couldn't remove it" after the entries were gone. `droppedText` now reads a missing `left` as removed, which is what that server does. A test covers it.
- **Compare after a rule change.** Adding, editing, deleting or turning a rule into objekts left Compare's old rows. `RULE_KEYS` now includes Compare.

### The two buttons on the trade page, reworded

With a count, Remove took off all 3 while Always remove from this list took off only the copy received, so the stronger words did less. Owner, 2026-12-23: Remove reads "Remove all 3", and the other button "Remove what I get in trades", with a line under it and a second line in its message that later trades do the same. Since 2026-12-24 the line under it also says "this list", because the switch belongs to one list. What the buttons do is unchanged. This document still calls the second one Always remove.

### Service checks

| Area | Result |
| --- | --- |
| Set count | 1 to 3, 3 to 1 (the oldest row stays), the same request twice, four requests at once, the switch turned on with it. A collection only a rule wants is refused and nothing is written |
| Add | Skip on and off with ratio 2 kept, over the limit at 20, three adds at once end at 1, general lists as before |
| Copy | 25 rows become 20 with 5 left out. A copy into a list keeps that list's own counts |
| Turn into objekts | Two overlapping rules at once, five rounds: a hand-set 3 stays 3, the others are wanted once |
| List rows | Six collections with the newest at 6 show five artworks and count 11. 300 lists each of want, general, bound have and bound sale, and all 267 unbound sale and 101 unbound have lists, read the same as with the committed code |
| Deliveries | One leg, two legs in one call, two trades at once (five rounds, 3 ends at 1), more legs than rows, a rule's row kept, the switch-off list kept, Mark as received through its route |
| Always | 3 to 2 with the switch on, a repeat and two at once lower once, a leg verified at the same moment (six rounds) also lowers, a request without a trade takes them all, a trade the caller is not in is not found |
| Still wanted | Three rows from before and one since give 4. Rows only from after the leg give no line |
| Want alerts | A raised count alerts nobody again, and does not pass a hide. A row dated now would |

### Browser checks

- **List page:** one tile per collection for owner, member and visitor, with Compare, with Show my matches, sorted by duplicates and from a `grouped=true` link. No Combine duplicates or its chip on a want list; both stay on a have list. Three tiles wanted 1, 2 and 5 times set to 2. Select all with one unticked left that one, still wanted 3 times.
- **Dialog:** the line for the switch on, the switch offered while off, saved both ways.
- **Requests:** 0, 21, 501 collections, a have list, a general list, another member's list, a collection not on the list and a signed-out caller are all refused.
- **Messages:** already in the list with and without Set count named, over the limit of 20, count lowered, removed.
- **Composer:** 22 tiles and "+3" for 25 collections, the count clear of the ratio chip, focus back on the tile after Set count and Cancel and on the next after Remove, "Remove 4" for one tile wanted 4 times, focus back on Set count (1280 px) and on Change (390 px), no Set ratio on a Buy post.
- **Builder:** the fourth of four reads "They want 3", the second of two "They want 1", a rule-only collection reads nothing, removing the first copy clears the mark, and a closed post still sends. In a counter, copies the recipient asked for carry no mark and one more does. A counter that asks for nothing new is on no post, so it marks nothing.
- **Trade page:** the line with its count, Remove, Always for two collections at once, and no line for the partner.

Not run end to end: a transfer verified by the worker, and a copy accepted at expiry. Both call `removeReceived`, checked above, in their own transaction.

### Timing (task 8.3)

A want list of 500 collections on Trade, raised from 1 to 20 each (10,000 rows), read by a viewer who holds 422 of them. Medians of repeated runs from the laptop, in ms, with the production indexer over the network:

| Read | At 1 | At 20 |
| --- | --- | --- |
| `candidates.ts`' query | 186 | 204 |
| For you, any match (two runs, cache bypassed) | 2,510 and 2,467 | 2,512 and 2,712 |
| For you, mutual (two runs, cache bypassed) | 954 and 963 | 1,024 and 1,458 |
| Browse | 370 | 397 |
| Builder's matches | 544 | 595 |
| Builder's picker | 744 | 696 |
| The list's own entries | 156 | 189 |

No read doubled. `EXPLAIN (ANALYZE, BUFFERS)` puts the query's cost in the sort and `GROUP BY` over matched rows, which grew from 17,105 to 25,123: 223 ms to 239 ms in total. Setting all 500 to 20 took 206 ms.

The list's entries grew from 478 kB to 9.6 MB of JSON before compression, because each row carries its whole objekt. The page still opened in 3.8 s on the dev server. That is the extreme case; `slim-list-entries` covers the shape of that read.

### Production baseline (task 9.1)

Read-only, 2026-12-22 03:37 UTC, before any deploy:

- 286,812 hand-added want rows, 570,995 from rules, on 2,836 want lists.
- 1,303 collections with several hand-added rows, on 31 lists, 14 of them on Trade. They hold 13,640 rows beyond the first. One collection is above 20 (12,288 rows).
- The switch is on for 2,177 want lists and off for 898.

Timings, read-only, 2026-12-22 13:29 to 14:30 UTC, on `f9bfbdd2`, which production runs. Each read started only with the server's load under 6 and no other query older than 2 seconds. Three members with want lists on Trade:

| Member (first list) | Want rows | Added by hand | Rows beyond the first |
| --- | --- | --- | --- |
| Most want rows, `_4RraU9u9` | 24,214 | 264 | 0 |
| Most added by hand, `2dPL5Qqrs` | 14,549 | 14,438 | 0 |
| Most repeats, `AhvWFdv_c` | 6,615 | 474 | 177 |

**Compare pages and data size in 9.4, not times.** Between runs of the same query they moved by under 1%, while its server time moved up to four times (1.1 to 4.3 s) at the same low load. Times from the laptop are worse still: the matching query sends back up to 12.9 MB, which takes about 5 s to arrive.

`candidates.ts`' query, `EXPLAIN (ANALYZE, BUFFERS, SERIALIZE TEXT)`, three runs:

| Member | Pages | Sent back | Server time |
| --- | --- | --- | --- |
| Most want rows | 72,613 | 6.4 MB | 2.1, 2.5 and 6.1 s |
| Most added by hand | 76,213 | 12.9 MB | 2.1, 4.0 and 6.0 s |
| Most repeats | 77,835 | 4.1 MB | 1.1, 1.4 and 4.3 s |

Whole reads through `peopleFeed`, cache bypassed: the sum over the main-database queries that took over 250 ms from the laptop. How many pass that line differs a little between runs, so these sums move by about 5%.

| Read | Most want rows | Most added by hand | Most repeats |
| --- | --- | --- | --- |
| For you, any | stopped by the 30 s limit | not measured | 254,264 and 266,627 pages, 14.6 MB |
| For you, mutual | 115,593 pages, 10.3 MB, 2.6 s | 135,381 pages, 11.6 MB, 4.1 s | 115,188 pages, 4.3 MB, 3.5 s |
| Browse | 22,271 pages, 2.2 MB, 0.5 s | not measured | 21,888 pages, 1.0 MB, 0.2 s |

For you, any, for the most repeats took 3.7 s on the server in one run and 29.6 s in another, 27.4 s of it in a single query that took about 1.1 s when repeated. All members' own calls show the same spread: in `pg_stat_statements` since 06:31 UTC For you's two main queries (one runs for both kinds of match, one only for any) average 5.0 and 5.3 s over 767 and 370 calls, a few of them this check's own, with the slowest at 70 s. That is before this change, so a slow For you after the deploy is not by itself a sign of it.
