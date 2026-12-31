# Design

## Context

See proposal.md for why. What the code has today, on `ef991a560`:

- A feed read has two stages. Stage 1 is SQL that picks the people and posts that can match (`feedWhere`, `services/trade/feed/query.ts`). Stage 2 reads each post's entries from a cache and narrows its sides (`assemblePost`, `lib/trade-feed.ts`).
- A cached entry (`trade:post:8`) already has all this filter needs: `reprint` on a marked copy, `undecided` on one too new to have a mark, `version` on a want for one version, and `covered` on a rule's Any that an exact want on its list replaces. It has no season or artist, only the slug.
- Have and sale sides on Trade are always bound to a profile, and a bound list never stores a version. So no sale entry on Trade can name its own version: `computePostEntries` drops nothing that this filter could use.
- `/trade` and `/trade/for-you` already parse `version`, since their search schema extends `filterSearchSchema`. Nothing reads it.
- The marks are in the indexer's database and the lists in the main one, so stage 1 cannot join them.

## Goals / Non-Goals

**Goals:**

- One rule, in a pure function, for what a version keeps.
- With All chosen, the same SQL text, cache keys and answers as today.

**Non-Goals:**

- No new control, message key, column or job.
- No change to matching, rankings or alerts.

## Decisions

### 1. The rule is a filter of stage 2

`PostFilter` gains `version: { chosen: ObjektVersion; reprintable: ReadonlySet<string> } | null`. `keepsVersion(role, entry, version)`, in `lib/trade-feed.ts`, answers in this order:

1. `covered`: no. It asks for nothing.
2. The entry says a version (`entry.version`, or `reprint` on a copy): yes when it is the chosen one.
3. The collection is not in `reprintable`: yes for Original, no for RS.
4. A want, so for Any: yes.
5. A copy that is named and not `undecided`: yes for Original.
6. Otherwise the version is not known: no.

`isRelated` calls it beside the tests for `slugs` and `slug`. Stacks, marks, sets (`keptWhole`), rule tiles, the shown count, "See all N", "none match" and dropped posts then follow with no change. `narrowed` in `loadPosts` is also true while a version is chosen.

**Why step 3 is there:** a collection of a season never sold again is surely Original. Without the step, Original would hide a list entry that names no copy, and every copy minted in the last 25 minutes, of collections nobody could doubt.

**Why Any shows under RS only for `reprintable`:** a want for Any of a season with no reprints can't be met with one. Showing it would keep nearly every want list.

### 2. A sale entry's own price version is not read

Only a list not bound to a profile stores one, and such a list can't be on Trade. There is nothing to count, so there is no code for it. An entry of an older list that names no copy has no version and shows under All only.

### 3. For you asks for the viewer's copy in that version

On For you, a tile on a want side stands for something the viewer can give. With RS chosen, a ringed tile that only their Original can meet would mislead. The viewer's have index is already keyed by `wantKey`, so the test is one lookup and reads nothing new: when `onlyMatches` is on, the role is want and the collection is in `reprintable`, `isRelated` tests `index.has(wantKey(slug, chosen))` in place of `listsFor`.

A viewer's copy too new to be marked has only the plain key, so it answers neither version, as Version not known on Trade says. On a have or sale side `listsFor` is already strict.

**Alternative:** only narrow, and show the want for either copy. It saves one line and makes the RS view hold wants the viewer can't meet with RS.

Browse keeps every want, since there the filter is about the post, not about the viewer.

**Can swap** does not change. Who can swap and the score come from the rankings, which no filter touches today (Mutual count ignores filters). A swap of a reprint for an original is a real swap, and rin.trades stays listed for the side that shows.

### 4. Stage 1 knows which lists hold a reprint

Without this, picking WTS and RS would read the feed 48 people at a time (`EXTRA_PEOPLE_READS`) and keep one or none. The browser would ask again and again and reach the rate limit of 60 a minute (120 signed out). So a new file, `services/trade/feed/reprints.ts`, holds two reads:

- **`reprintableSlugs()`**: the collections `canBeReprint` takes, through `resolveFilterSlugs`'s own read and cache (`trade:filter-slugs:1`), with the artists, seasons and online type of `REPRINT_2026` as facets. Used for Original and RS.
- **`reprintSides()`**: `[listId, slug]` pairs of the marked copies on have and sale lists bound to a profile. Used for RS only. It does not ask whether a list is on Trade, so that one put there a moment ago shows at once (Freshness). It reads, in the main database, the entries of lists that pass `boundOfferList` that name a copy, are in `reprintableSlugs()` and were created since the reprint sale opened. It passes their tokens to `reprintsAmong`. Cached for everyone as `trade:reprint-sides:1` for 60 seconds, which keeps to Freshness (1 minute).

The date is sound because an entry can't be older than the copy it names, and nothing changes an entry's `created_at` or `objekt_id`. It keeps the number of tokens sent to the indexer small. The opening time is now a constant of the worker (`lib/reprint-rule.ts`). It moves to `REPRINT_2026` in `packages/lib/src/reprint.ts`, and the worker reads it from there.

`resolveFeed` then returns, for RS:

- `slugs`: the facets' slugs that are also in `reprintableSlugs()`, and only `slug` when that is set. An empty list returns the empty feed, as facets do today. So RS with only idntt chosen reads no post.
- `reprints`: the pairs whose slug is in `slugs`.

`FeedQuery` gains an optional `reprints`. When it is set, `feedWhere` puts this in place of the `slugs` test, where `$lists` are the lists of those pairs:

```sql
(posts.id = ANY($lists) OR EXISTS (
  SELECT 1 FROM list_entries e
  WHERE e.list_id = CASE WHEN posts.type = 'want' THEN posts.id ELSE posts.partner_id END
    AND e.collection_slug = ANY($slugs)
    AND e.version IS DISTINCT FROM 'original'
))
```

With WTS the first half stands alone and with WTB the second, since stage 2 keeps the post by that side (Post type under Version). It lets through every post stage 2 keeps, and few others: a copy sold since, a set missing an objekt, a rule's Any beside an exact want. On For you it is joined with the test for the viewer's lists by AND. That is not enough alone: a list with a reprint of one collection and an original of the one the viewer wants passes both, and stage 2 then empties it. On production this gave one account 4 people for 93 queries (tasks.md 3.1). So under RS the test for the viewer's lists asks for the match itself to be a reprint: `matchIndexOf` gives it only the viewer's marked copies and the wants a reprint fits, a have or sale side matches when `reprints` holds a pair of that list and a wanted slug, and a want side matches through an entry that is not for the original.

**Original needs nothing in stage 1** but the side WTS or WTB asks about, for the facets, `slug` and the viewer's lists. Nearly every post holds an original.

**Alternatives:** a bigger read budget, which multiplies the slowest part of the page; a mark on `list_entries`, which needs a migration, a backfill and a worker job for one filter.

### 5. The control

- `BrowseFilters` passes `VersionFilter`, the dropdown list pages use, as an extra: to `FilterSheet`, and to `ExtraFacetControls` right after `FacetControls`. That is where `FilterBar` puts it on a list page, and there too it is not a quick control, so below `md` it is only in the sheet, which counts it. `useDeclaredFacets("inline", …)` gets the key as well, or the parity check logs an error.
- `useActiveChips` gets `version` in `only`. `collectionFiltering` in `browse-view.tsx` becomes true with a version, which gives Reset, "No posts match the filters" on For you and "No posts" on Browse with the texts they have (`trade_browse_no_filter_title`, `trade_browse_empty_title`, `trade_browse_empty_hint`).
- `toBrowseInput` passes `version`.
- **Hidden where it can do nothing.** `offersVersion(selectedArtistIds, search)`, a pure function in `browse-search.ts`: true when a selected artist is in `REPRINT_2026.artists`, when `slug` is set (it ignores the selection), or when a version is chosen. The last keeps a shared link's choice visible where the viewer can change it. The `artist` parameter does not count, or the dropdown would come and go while the viewer uses the Artist filter.

### 6. The sheet, the counts and the drawer's link

- **"+N" sheet:** the whole list, with the line it already shows under any filter (`trade_side_unfiltered`). The other filters work this way, and a version alone in the sheet would need a parameter on `sideItems` and a second meaning for that line.
- **Counts by `slug`** (`trade:counts`): not changed. The drawer opens a collection, not a version.
- **`slug` link:** opens under All. The viewer can then choose RS, since `slug` shows the dropdown.

### 7. Cache keys and stored values

| Key | Change |
| --- | --- |
| `trade:post:8` | None. The filter runs after it, and the entries have all it needs. |
| `trade:filter-slugs:1` | None. One more set of facets. |
| `trade:people-order:3` | No bump. `ordersFingerprint` takes `version`, left out of the JSON when none is chosen, so orders stored before the deploy stay good for All. |
| Rankings, `trade:have-lists`, `trade:mutual-*`, `trade:counts` | None. |
| `trade:reprint-sides:1` | New, 60 seconds. |

### 8. The public API

`browseFiltersSchema` is the input of `GET /api/v1/trade/people`, so `version` shows in the document by itself, with the description it gets there. An unknown value is a 400, as for `type`. The page's schema turns one into All before it asks. `sideItems` gets no parameter.

### 9. "Filters" is added to, not modified

The requirement "Filters" of `web-trade-browse` is far over the 500 characters `openspec validate --strict` takes, so a MODIFIED copy fails the check. Splitting it is a change of its own. Version narrows a post says that Version counts as one more collection filter there, and the other new requirements name each place where it differs.

## Risks / Trade-offs

- **`reprintSides()` is slow on production** → It is timed before the release (tasks.md 3.1). It took 1.9 s from a laptop, with 170 to 640 ms on the server for its main statement, at most once a minute. If it shows as slow a day after the release, start from the marks instead: read the marked tokens and look them up through `list_entries_objekt_idx`. Two requests at once share one read (`getCache`). Outcome on 2026-12-31, read-only: it is slow, and stays as it is with the owner's agreement. In 27 hours its main statement ran 35 times, about 10 of them for our own timing, with 1.1 s on average and 7.9 s at worst on the server. It reads every entry that names a copy to keep 12,192. Starting from the 83,660 marks gave the same 2,269 pairs, slower: 1.7 to 15 s in five rounds, against 0.7 to 1.5 s. An index on the entry's date would help less each week, with 77,655 of 427,830 entries newer than the sale already. It runs about once an hour on average and is shared for 60 seconds.
- **RS is still broad on want lists.** Any is the default, so many wants for the five seasons show → It is what the owner agreed: such a want does take a reprint. Post type WTS narrows it to posts with a reprint for sale, and WTB to posts that want one (`askedSideOf`, both stages, for Original too). At first WTS kept a sale post for its want list too, as the other filters do: on production 25 of the first 41 posts under WTS and RS had no reprint for sale, against 2 of 47 under WTS and JiWoo.
- **Original hides a new copy on Trade and shows it on a list page** → A trader acts on what Trade shows, and an RS under Original costs them. The profile rule is left as it is, and `web-reprints` says both.
- **Make offer for this objekt can pick the Original.** It names the collection, and the builder takes the first copy that can be sent, also from an RS tile. The builder shows the copy with its serial and mark, and any copy where serials are hidden → Not part of this change. A version on that link changes `web-trade-offers`, and needs its own change.
- **A mark can show up to 20 minutes late**, since a cached post entry keeps `undecided` for up to 15 minutes → It leaves a copy out and never shows a wrong one.

## Migration Plan

1. Archive `want-a-version`.
2. Deploy the web. It holds the page and the API, so there is no order between them. There is no migration, and the worker needs no deploy for the moved constant.
3. During the swap an old web container may answer a new page. It ignores `version` and returns posts not narrowed, until the next load. An old tab sends no `version` and gets All.

Rollback: the earlier image. It ignores `version` in links and in stored orders, which it builds again.

## After the deploy

- On production, signed out and signed in with the smoke account, only looking: RS and Original on Browse and For you, with WTS, and with a `slug` link.
- `/api/v1/spec.json` lists `version` on `GET /trade/people`.
- A day later, read-only: Sentry is clean, and no slow statement comes from `reprintSides()`. Done on 2026-12-31: Sentry has nothing from this change; the statement is slow and accepted (Risks).
