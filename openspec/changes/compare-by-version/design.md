# Design

## Context

See proposal.md for why. What the code has today, on `b29d29d4d`:

- `compareLists` (`packages/api/src/services/compare.ts`) builds the source list's entries, reads the target as a set of collection slugs (`fetchHeldSlugs` for a profile, `fetchListSlugs` for a list), and filters by `slug`.
- `fetchListSlugs` also serves `compare.listSlugs`, which is Market's compare with one of your lists. `fetchHeldSlugs` also serves `heldSlugs` (Market) and `linkedHeldSlugs` (the composer).
- The source leaves out entries a rule added (`fetchListWithEntries`); the target list keeps them.
- What says a version: `list_entries.version` on a want or an unbound sale entry, and the mark in the indexer for a copy. `versionsOfCopies` (`services/objekt/reprint.ts`) gives a copy's version, or null while it is too new. `canBeReprint` says which collections have two versions. `lib/exact-wants.ts` says that an exact want covers an Any on its list.
- The grid already shows the chip on a reprint and the version on a want, and the Version filter already works on a comparison's result.

## Goals / Non-Goals

**Goals:** one pure rule for whether two entries match; no added read where no version is in play.

**Non-Goals:** no change to the request, the response, the dialog or the banner. No change to Market's three reads.

## Decisions

### 1. One rule, in `lib/compare-version.ts`

Each side of a comparison is a collection and one of four words:

| Word | Who has it |
| --- | --- |
| `any` | an entry with no copy and no version, and everything in a collection `canBeReprint` refuses |
| `original`, `reprint` | an entry's own version, else its copy's |
| `new` | a copy whose version is null in `versionsOfCopies`, or that the indexer lacks |

They match when the slug is the same and either is `any` or the words are equal. The target becomes a set of keys, `slug` for `any` and `slug#word` for the rest, plus the set of its slugs. So a source entry costs one or two lookups, and `any` goes by slug alone.

`wantKey` and `copyKeys` alone are not enough. They ask whether a want fits a copy, so one side is always a want. Here a have list can meet a have list, and both sides can be exact. The keys keep their spelling (`slug#original`), so there is one format.

**Why no version means either, also for an unbound sale entry.** On Trade such an entry would answer Any only, but it can't be on Trade. Most of these lists are older than versions: on the local copy all 47,507 of their entries have none. Read strictly, every season 01 objekt on them would turn "missing" from every profile overnight.

**Why a new copy is not `any`.** It has a version that we don't know yet. Saying that it meets a want for RS would be a guess, and Trade doesn't make it (`web-want-versions`).

*Alternative:* match a new copy with everything for 25 minutes. It hides an objekt from "Show unowned" that may still be missing, which is the fault this change repairs.

### 2. The source

Versions come from the raw entries of the source list, not from the built `ListObjekt`, which has no mint time when the list hides serials. `versionsOfCopies` gets the copies whose collection `canBeReprint` takes. The answer is joined to the built entries by `entryId`.

### 3. A list as the target

`fetchListSlugs` becomes `fetchListObjekts(slug, ownerId?)`, which returns `{ slug, word }[]`; `listSlugs` maps it to slugs, so Market gets what it gets today. For a bound list the one indexer statement also selects `isReprint`, the mint time, and the collection's artist, season and type. For an unbound want list, the entries pass `isCovered` first, so an Any beside an exact want is left out. That drops no slug, so Market's answer does not change.

### 4. A profile as the target

`fetchHeldSlugs` stays as it is, and answers for `any`. A second read runs only when the source has an entry with another word: the versions held of those collections by that address.

```sql
SELECT c.slug,
       bool_or(<isReprint>)                          AS reprint,
       bool_or(NOT <isReprint> AND o.minted_at < $t)  AS original,
       bool_or(NOT <isReprint> AND o.minted_at >= $t) AS new
FROM objekt o JOIN collection c ON c.id = o.collection_id
WHERE o.owner = $1 AND c.slug = ANY($2)
GROUP BY c.slug
```

`$t` is one moment for the whole comparison, passed to `versionsOfCopies` too, so a copy can't be `new` on one side and `original` on the other.

The Cosmo spin account is left out: every collection it holds is `any`, as today. It has about 7.6 million copies, and the second read took 11.5 s on production for 200 collections, against 1.7 s for `fetchHeldSlugs`.

*Alternative:* read the versions of everything the profile holds. A large profile holds tens of thousands of copies, and most sources ask about none of them.

### 5. The screen

Nothing new is drawn. A missing compare with a profile that holds only the Original:

```
Showing objekts missing from target               [ Cancel ]
Target: mia (Profile)

  ┌────────┐  ┌────────┐
  │RS      │  │Original│
  │  photo │  │  photo │
  └────────┘  └────────┘
  JiWoo 107Z  SeoYeon 104Z
```

On a linked have or sale list, an Original has no label. An owner who holds the RS then sees a plain JiWoo 107Z as unowned, with nothing that says why. No text is added for it: the RS tile beside it, or the Version filter, tells. It is listed under Risks.

## Risks / Trade-offs

- [Someone who treats both versions as one objekt sees more under "Show unowned"] → A want for Any still counts either, and Any is the default. Only bound lists change without the owner having chosen a version.
- [A plain tile under "Show unowned" while the profile holds the RS looks like a mistake] → No text for now. If people ask, one line in the banner is the fix.
- [Up to 25 minutes of a copy reading as missing] → It compares right after that, with nothing to do.
- [The second read of a profile was not timed when this was written] → It reads one owner's copies of the named collections. Task 2.3 has it timed with the owner's go-ahead.

## Migration Plan

Deploy the web. There is no migration and no order. An old tab sends the same request and gets the new answer. Rollback is the earlier image.

## After the deploy

- On production, only looking: compare a public list that holds a reprint with a profile that holds only the original of it, in both modes.
