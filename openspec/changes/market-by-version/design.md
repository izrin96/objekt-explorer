# Design

## Context

See proposal.md for why. What the code has today, on `b14a1c92c`:

- `countedListings` (`packages/api/src/services/market/aggregate.ts`) decides what is a listing. The summary, the stats, the listing table and the hourly record all use it. The first three show in the web; the last is a worker job.
- A listing is an entry of a discoverable sale list, and only a list bound to a profile can be discoverable (`canBeOnTrade`). So every listing names a copy. On the local copy all 112,974 do. `list_entries.version` is never set on a bound list (`packages/api/docs/lists.md`, Versions).
- The mark that says RS is in the indexer's database (`objekt_variant`), the listings are in the main one. No statement can join them.
- The listing table already shows the RS chip on a row, and `fetchListedKeys` already gives Show my matches the versions for sale.
- `/market` already parses `version`, since it extends `filterSearchSchema`. Nothing offers it, and a link with it shows an empty grid today: `filterObjekts` asks the tile for a version it does not have.

### How much it touches

From the local copy, taken on 2026-12-19, **before the reprint sale opened**. It holds no marked copy, so it can't say how many collections have both versions for sale: its answer is none. What it can give is the most it could be:

| Local copy | Collections | Listings |
| --- | --- | --- |
| All of Market | 14,179 | 112,974 |
| Can be a reprint | 4,803 (34%) | 32,326 (29%) |
| of those, First and Double, which were sold | 4,041 | 27,495 |

A collection that can be a reprint has 5 listings at the median, 32 at p99 and 53 at most.

On production, 2026-12-31 06:24 UTC, four days after the sale opened:

| Production | Collections | Listings |
| --- | --- | --- |
| All of Market | 14,644 | 119,560 |
| Can be a reprint | not counted | 31,382 |
| With an RS for sale | 227 | 359 RS |
| of those, both versions | 210 | |
| of those, RS alone | 17 | |

3,019 copies that can be a reprint were listed since the sale: 2,638 Original, 381 RS, none too new. In 10 collections the RS floor is below the Original's: those show a wrong Original price today.

## Goals / Non-Goals

**Goals:** one place that says which listings are RS; the figures for both together unchanged to the last digit; a collection with no RS costs and shows what it did.

**Non-Goals:** no version stored on listings; no new job; no second tile; no change to matching.

## Decisions

### 1. The version of a listing comes from the copy's mark, at read time

`services/market/versions.ts` has one read, `listingVersions(executor, slugs, undecidedSince)`, for the hourly record. The stats and the listings of one collection use its first step, `recentlyListed`, and its marks. The summary gets its recent listings from its own statement (Decision 2) and reads only their marks.

1. **Recent listings.** Entries of discoverable sale lists, of the collections in `slugs`, created since `REPRINT_2026.opensAt`. An entry is never older than the copy it names, and neither `created_at` nor `objekt_id` is ever changed, so an older entry is an original. `reprintSides()` on Trade rests on the same fact.
2. **Their marks.** `versionsOfCopies` in the indexer. It gives RS, Original, or null for a copy minted since `undecidedSince`. A token the indexer lacks counts as null.

It returns two arrays, every token read once and its `reprint`, `original` or `unknown` (`listingMarks` in `lib/listing-versions.ts`). `slugs` are the collections that can be a reprint. The web passes `reprintableSlugs()`, which is cached. The worker can't load Redis, so it reads them with `fetchReprintableSlugs()`, from the indexer with the same facets; an empty answer throws.

**`undecidedSince`.** The web's live reads take 25 minutes ago, as Trade does (`web-trade-browse`, Version not known on Trade). The record is permanent, so the worker takes the earlier of that and the reprint job's decided point, `decidedSpan(decidedUntil, cursor)` as in the want alerts, read before any mark. The cursor alone can move back, so it stands in only when the stored point is missing or unreadable: more copies then count as unknown, and none wrongly as Original.

**Why too new is its own answer.** Counted as Original, an RS bought and listed within 25 minutes would set the Original's floor, which is the fault this change repairs.

*Alternative: store the version on `list_entries` for bound lists.* One statement would then do. But the marks change after the fact, for up to 25 minutes and later when Cosmo's answer wins, so a job would have to copy each change across databases, after a backfill. Every reader that takes a version on an entry as the owner's word would also need a second look.

### 2. One statement gives both, and what it costs

**The summary** keeps today's statement and gains one group key: the copy, when it was listed since the sale opened.

```sql
CASE WHEN list_entries.created_at >= <opening> THEN list_entries.objekt_id END AS recent_copy
...
FROM (<today's listings, with recent_copy> OFFSET 0) AS l
GROUP BY l.slug, l.recent_copy
```

The inner statement is there for the planner. With the key in the open it expects a group for each copy, some 47,000 locally, which passes its memory for grouping: it then sorts every listing on disk. Production did, and took 39% more than today by the clock. Behind `OFFSET 0` it expects one group per collection, as today. Locally the open key sorts at a `work_mem` of 2 MB, and the inner statement only at 1 MB.

So a collection comes back as one row for its older listings and one for each recent copy. The marks of the recent copies are then read in the indexer, and `summaryEntries` (`lib/listing-versions.ts`), a pure function, adds the rows up: all of them for the figures of today, and those of each version for `versions`. Count, lowest price, any QYOP and newest listing can all be added up from parts. A copy without a mark is `unknown`. The listings are read once and before their marks, so none can be missed in between.

A row gets `versions` when its collection can be a reprint and at least one of its recent copies is not an original.

**The stats and the hourly record** have medians, which can't be added up from parts. They read the recent copies and their marks first, take them into the statement as a join, and give each figure a filtered twin:

```sql
LEFT JOIN unnest($slugs::text[]) AS r(slug) ON r.slug = list_entries.collection_slug
LEFT JOIN unnest($tokens::text[], $versions::text[]) AS v(token_id, version)
       ON v.token_id = list_entries.objekt_id
...
-- <version>
CASE WHEN r.slug IS NULL OR list_entries.created_at < <opening> THEN 'original'
     ELSE coalesce(v.version, 'unknown') END
...
min(<usd>)                                        AS floor,
min(<usd>) FILTER (WHERE <version> = 'original')  AS original_floor,
min(<usd>) FILTER (WHERE <version> = 'reprint')   AS reprint_floor
```

A listing added between the two reads has no `v`. It is `unknown`, as is any recent listing of `slugs` that the first read did not return, so no clock has to be compared. It is a join because `objekt_id = ANY($tokens)` took 8.2 s where the join took 1.8.

**Why the summary is not a join too.** It was built that way first. On production it took 31% more than today's (tasks.md 1.5), over the limit of 15%: the filtered twins and the second read of the listings cost most of it. On a local copy with 13,488 recent copies, medians of 9 runs or more, by the clock:

| Summary statement | Time |
| --- | --- |
| Today | 321 ms |
| With the group key | 309 to 326 ms |
| The same, asking in SQL which collections can be a reprint (`= ANY($slugs)`) | 1,471 ms |
| Every figure of today, with the recent listings as `json_agg` | 533 ms |
| Every listing as a row | 337 ms |

The group key can grow to one group per listing, once every listing is newer than the sale. With 103,657 groups, grouped in memory at a `work_mem` of 4 MB as on production, the read took 954 ms against 838 for today's: 14% more, with under 4 MB written to disk. These are times without `EXPLAIN`: its timers hid the difference between the second and the fourth line.

- **How often:** the summary is built at most once a minute for everyone and the record once an hour, as today.
- **One collection** (`stats`, `listings`): 1 to 3 ms today. Its recent copies are one read by collection. When it finds nothing, there is no indexer read.
- **Growth:** the number of marks to read grows with time. Locally about 7,200 listings that can be a reprint were added in the four weeks to 2026-12-18. If it passes some 50,000, keep the answers in the process: once a copy's 25 minutes are over, its mark rarely changes.
- **Payload:** a collection with RS adds about 180 bytes to its row of `/market`, before compression. If all 4,041 had one, that is 0.7 MB on about 1.3 MB.

*Alternative: a second statement for only the collections with RS.* It took 0.4 s more, and two statements can disagree about a listing sold in between.

### 3. The cache

`market:summary:2` becomes `market:summary:3`, so an old and a new web don't overwrite each other during the swap. A ban still drops it through `market:v`. A new mark shows within the minute the summary is fresh.

When the indexer is down, a rebuild fails. The stored summary is served for up to 15 minutes, as when the main database is slow, then `/market` fails. The page's collections come from the indexer already, so mostly API clients notice, and a browser that still holds the collections. The stats of a collection with a recent listing that can be a reprint fail with it too. Answering without `versions` would say that everything is an original.

### 4. The tile

One tile, two lines. `ObjektCard` already draws `priceLines` with a version, for sale lists with both.

```
  Both for sale        Only RS            Only Original (as today)
  ┌──────────┐         ┌──────────┐       ┌──────────┐
  │          │         │          │       │          │
  │  photo   │         │  photo   │       │  photo   │
  │17        │         │3         │       │8         │
  └──────────┘         └──────────┘       └──────────┘
   JiWoo 107Z          SeoYeon 104Z        Lynn 101Z
 Original $5.00+       [RS] $3.00+          $4.00+
   [RS] $2.00+
```

A pure `marketFigures(entry)` in `features/market/` turns a row into what the tile and the filters need: the lines, the count, the newest listing, the floor to sort by, and the floors to test against a range. `filterObjekts` learns to test several floors. In release 3 it takes the version too, and `useMarketObjekts` applies it and takes it out of the filters it hands on, since a tile has no version of its own.

*Alternative: two tiles, as on a want list.* It doubles rows in the grid for one photo and one name, makes "1,204 objekts" a count of something else, and gives selection two tiles for one collection. The filter gives the single-version view to those who want it.

### 5. The Market tab

The Version dropdown is the one on the Serials tab beside it (`SingleSelect` with `versionOptions`), so the drawer has one control for one idea.

```
All (start)                              RS
 Version [ All      v ]                   Version [ RS       v ]
 Floor            Listings   Sellers      Floor    Listings  Sellers
 Original $5.00   17         9            $2.00    5         4
 [RS]     $2.00                           Median   Highest
                                          $2.50    $6.00
 [ History   Tracking since 13 Oct  v ]   [ History  Tracking since 14 Jan v ]
 Serial      Seller       Price           Serial      Seller       Price
 #1270 [RS]  rin.trades   $2.00           #1270 [RS]  rin.trades   $2.00
 #12         mia          $5.00           #904  [RS]  rin.t        $2.50
```

- **It starts on All.** The viewer sees every listing, as today, and both floors at once. Starting on Original would hide the cheaper copies of someone who takes either.
- **No Median and no Highest on All.** Either would mix the two again, and two lines in each is too much to read. One choice brings them back.
- `stats` answers with both versions at once, so changing the dropdown reads only the listings, with `version` on them. The version is asked for as in the stats (Decision 2).
- With no RS for sale and some listings too new, Floor, Median and Highest are the Original's, as the floor on the tile. Listings and Sellers count them all.
- Until release 4, the History row shows on All only, and with an RS for sale it shows no trend and no change there.

### 6. What the history stores

Six nullable columns on `collection_price_history`: `original_floor_usd`, `original_median_usd`, `original_listing_count`, and the same for `reprint_`. The columns there today keep their meaning, both together. The job always fills the two counts. For a collection that can't be a reprint, the Original's figures are copies of the row's own.

`original_listing_count IS NULL` therefore means one thing: recorded before the split.

| The day | All | Original | RS |
| --- | --- | --- | --- |
| Before 27 December 2026 | the record | the record | nothing |
| Since then, not split | the record | left out, and named | left out, and named |
| Split | the record | its floor, or no record when it has none | its floor, or no record when it has none |

A copy counts in neither version of a record until the reprint job has passed its mint, however long that takes. A later recording of the same day repairs it; the last record of a day does not change.

27 December 2026 is the UTC day the sale opened, so that day's record can hold an RS already. For a collection that can't be a reprint, Original is the record on every day.

**Why the days in between are left out.** Their floor is at or below the Original's, and nobody can say on which of them. Drawn as the Original's, a chart would show the very fall that made us split. All still shows them whole. The line under the chart says why there is a gap, once.

*Alternative: draw them under Original with a note.* It keeps the line whole, and the trend and the percentage under Floor would then start from a price that may be an RS's.

*Alternative: a table with a row per version and day.* It can hold no "not recorded" without a third kind of row, and doubles the rows of the busiest collections. A version column in this table is worse: the primary key would change, which breaks the old worker's upsert, and the old web would read two rows a day as two points.

### 7. The migration, and why it is safe with the old web running

```sql
SELECT set_config('lock_timeout', '2s', true);
ALTER TABLE "collection_price_history" ADD COLUMN "original_floor_usd" real;
ALTER TABLE "collection_price_history" ADD COLUMN "original_median_usd" real;
ALTER TABLE "collection_price_history" ADD COLUMN "original_listing_count" integer;
ALTER TABLE "collection_price_history" ADD COLUMN "reprint_floor_usd" real;
ALTER TABLE "collection_price_history" ADD COLUMN "reprint_median_usd" real;
ALTER TABLE "collection_price_history" ADD COLUMN "reprint_listing_count" integer;
```

- Nullable with no default: a change to the catalogue only, no rewrite of the table (72 MB locally, 617,870 rows).
- The web running now names the columns it reads, and the worker running now names those it writes. Neither sees the new ones, before or after.
- It needs the table for a moment. The hourly job holds it from :05 past the hour, so run it between :10 and :55. When it can't get the lock in 2 seconds it gives up, and can be run again.
- No `ANALYZE` is needed: nothing filters or joins on these columns.
- **Order:** migration, then the worker (release 2), then the web that reads them (release 4). Release 1 needs none of it.

The job's `setWhere` must compare the new columns too. Otherwise a row whose joint figures did not move keeps the versions of an hour ago.

### 8. The history read

`priceHistory` takes an optional `version`, and the server applies the table above, so the site and API clients get one answer. The output gains two fields:

- `tracking.hasReprint`: a record of this collection has counted an RS. It keeps the dropdown on the tab after the last RS is sold, and takes the trend off All.
- `mixed: { from, to } | null`: the days in the range left out because they were not split. Always null without `version`.

The cache key becomes `market:history:2:<slug>:<range>:<version or all>`. The key of before can't stay: for up to an hour after the deploy it holds answers without `hasReprint` and `mixed`, and the route checks its output, so those reads would fail.

Records have been kept per version since 30 December 2026, so the days left out are 27, 28 and 29 December.

### 9. The public API

| Read | Without the new parts | Added |
| --- | --- | --- |
| `GET /market` | `count`, `minPrice`, `hasQyop` and `listedAt`, over both, as today | `versions.original` and `versions.reprint`, each with the same four |
| `GET /market/{slug}/stats` | `total`, `floorPrice`, `medianPrice`, `maxPrice` and `sellers`, over both, as today | `versions`, each with the same five |
| `GET /market/{slug}/listings` | every listing, as today; `reprint: true` is there already | `version` |
| `GET /market/{slug}/history` | every point, as today | `version`, `tracking.hasReprint`, `mixed` |

A client that ignores unknown fields sees no difference. The descriptions of `minPrice` and `floorPrice` say from now on that they cover both.

*Alternative: `minPrice` becomes the Original's floor.* It repairs every client at once, without telling them, and leaves `count` and `minPrice` about different things. The owner allows breaks one by one (`notes/decisions.md`, 2026-11-21); this one buys little that `versions` does not.

### 10. The filter

`VersionFilter` goes into the extras of Market's `FilterBar`, beside the floor range. It hides where it can do nothing, by the rule Trade has (`offersVersion`), which moves to `features/filters/` and keeps its `slug` part in Trade. `/market` has the figures of both versions in the browser already, so choosing one asks the server nothing.

```
Artist  Member  Season  Class  Type  Version: RS  Floor price     Compare
[Version: RS x]
312 objekts · 540 listings
```

### 11. Texts

Two new strings, written with `better-writing` in en, ko and ja. Drafts: "Counts Original and RS together" under the chart on All, and "{days} left out: Original and RS were counted together" on a version, with the first and last day left out ("Dec 27 – 29"). An end date alone reads as if every day before it was mixed, while the days before the sale are the Original's. The rest exists: `filter_version`, `filter_all`, `objekt_original`, `objekt_reprint`.

## Risks / Trade-offs

- **[The gap grows daily until release 2]** The days between 27 December and the first split record can't be repaired. → Release 2 does not depend on release 1. Build and deploy it first or alongside, if the owner agrees to the migration.
- [Market's summary is already Market's slowest read] → Task 1.5 times it on production before release 1, with the owner's go-ahead.
- [The hourly record now needs the indexer] → A failed hour writes nothing and the next one repairs it. Only an outage over the last hours of a UTC day leaves that day with an older record. The run logs an error.
- [A mark can be wrong, or change later] → Live figures follow the next read. A past record keeps what was known, like a seller banned later.
- [Two lines make a tile taller] → Only where RS is for sale. The grid already holds tiles of three lines on sale lists.
- [Rolling back the worker after release 2] → The old job updates today's row and leaves its versions at the last split hour. The days after that have none and read as recorded together, which is true.
- [RS is not announced yet] → The chip is already on lists, profiles and Market rows. No changelog entry.

## Migration Plan

| Release | Deploys | Gives |
| --- | --- | --- |
| 1. Floors apart | web | right floors on Market and in the API |
| 2. Recorded apart | migration, then worker | stops the loss of history; nothing visible |
| 3. Version filter | web | Market for one version |
| 4. History by version | web, after 2 has run | chart and trend for one version |

1 and 2 can go in either order. 4 is worth it once some days are recorded; with fewer than 7, the tab shows no trend.

An old tab ignores the new fields. A new tab that meets an old web during the swap gets no `versions` and shows one floor, until it reads again. If its stats come from the new web and its listings from the old one, choosing a version lists both until then. Rollback of 1, 3 or 4 is the earlier image.

## After the deploy

- Release 1: on production, only looking, open a collection with both versions for sale: the tile, the tab on all three choices, and `/api/v1/market/{collectionSlug}/stats` agree. A day later, no slow statement comes from the summary, and Sentry is clean.
- Release 2: after the next :05, today's rows all have `original_listing_count`, yesterday's have none, and the log has no error. For rows with an RS, the Original and RS counts add up to no more than the whole.
- Release 4: Original's chart of such a collection has its gap, with the line that names the days left out.
