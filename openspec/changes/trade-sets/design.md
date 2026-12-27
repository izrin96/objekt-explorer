# Design

Line numbers are at `cf4087b8`. `api/` is `packages/api/src/`, `web/` is `apps/web/src/features/`. `buy-on-sale-posts` (change 1) and `offer-shows-the-ask` (change 2) ship first and move code in `web/offers/`: find it by name.

## Context

- `list_entries` holds one row per objekt: 1.65M rows, 157 MB of heap, 186 MB of indexes. Entries on a bound list always name a token.
- `computePostEntries` (`api/services/trade/feed/entries.ts`) already drops entries the owner can't trade. Every reader that shows a post goes through it. One does not: `computePostCounts` (`feed/counts.ts`), the "N posts have" counts in the objekt drawer, reads `list_entries` itself.
- A list's type and its binding can't change after it is made (`editListInputSchema` has neither), so a set never meets a type switch. Copy is the only way to another type.
- Drizzle runs all pending migrations in one transaction, so `CREATE INDEX CONCURRENTLY` is impossible.

## Goals / Non-Goals

**Goals:** one place that decides "missing"; no join added to a hot read; reading a list with no set costs nothing new; the builder and the server work out the same totals.

**Non-Goals:** see proposal.md.

## Where each choice comes from

**Owner decisions:** sets inside a post; set objekts leave Market; the number wanted is shown, never enforced; any one objekt of a set matches; a set missing an objekt is hidden from visitors; one price per set; no number wanted on a sale list's set; the owner's own counter may split a set; Discord text, CSV and changelog stay as they are.

**Defaults, open to change:**

- Have and sale lists bound to a profile only; 2 to 200 objekts; one set per entry; no note on a set.
- Copies carry a set only when all of it is copied.
- The refusal has its own code. "Missing" is decided in one place.
- No change to matching, want-alert or ranking SQL. A hidden set can still count in a match chip.
- After the owner's look on 2026-12-25: the set's name and label, a question before Ungroup, and the seven points under "After the owner's look".
- Added here: a price on sale lists only and a number on have lists only (Decision 1); removing an objekt leaves the set missing one (Decision 2); at most 500 sets a list; labels that avoid the verb "Set" (Decision 8).

## Decisions

### 1. Storage

```ts
export const listBundle = pgTable("list_bundle", {
  id: serial("id").primaryKey(),
  listId: integer("list_id").notNull().references(() => lists.id, { onDelete: "cascade" }),
  size: smallint("size").notNull(),
  price: numeric("price", { precision: 12, scale: 2, mode: "number" }),
  asks: smallint("asks"),
  createdAt: timestamp("created_at", { mode: "string", withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  unique("list_bundle_list_id_id_uniq").on(t.listId, t.id),
  check("list_bundle_size_range", sql`${t.size} BETWEEN 2 AND 200`),
  check("list_bundle_price_min", sql`${t.price} >= 0`),
  check("list_bundle_asks_range", sql`${t.asks} BETWEEN 1 AND 200`),
  check("list_bundle_one_term", sql`${t.price} IS NULL OR ${t.asks} IS NULL`),
]);
```

And on `list_entries`:

```ts
bundleId: integer("bundle_id"),
foreignKey({ name: "list_entries_bundle_fk", columns: [t.listId, t.bundleId], foreignColumns: [listBundle.listId, listBundle.id] }),
index("list_entries_bundle_idx").on(t.bundleId).where(sql`bundle_id IS NOT NULL`),
```

- **The composite foreign key** makes "every entry of a set is on the set's list" true in the database, whichever writer runs. With `bundle_id` null it checks nothing.
- **`NO ACTION` on delete.** Ungroup clears the entries, then deletes the row, in one transaction. Deleting a list cascades to both tables; the check runs after both. Task 2.2 proves that on a local copy. A plain `SET NULL` would also clear `list_id`, which is not nullable.
- **The unique constraint** serves the foreign key, the read by list and the cascade from `lists`.
- **A price on sale lists, a number on have lists.** Ratios don't exist on sale lists, change 2 shows no number on a sale post, and whether a sale list takes swaps is a setting of each post. A second term there would show nowhere. The service refuses the wrong one; the database refuses both.
- **`numeric`, not `real`**: an exact price needs no repair in the sum. Zero is allowed, as on an entry.
- **Not `list_set`:** `list_rule.kind = 'set'` means something else. The word "bundle" stays in the database; code and screens say "set".

*Rejected:* one entry row for a whole set (breaks every reader of `objekt_id`); an array of entry ids on the set (no foreign key, and every reader has to unpack it).

### 2. `size` is fixed when the set is made

`size` is the number of members at that moment. Only making a set, and Keep as a set of N, write it. Whatever makes an entry leave, the set then has fewer members than its `size`, and that is what "missing" means. So no deleting writer has to know about sets, not even one from an old build.

| Writer of `list_entries` | What it does to a set |
| --- | --- |
| `insertTokens`, `insertCopyRows` (Add, Copy, import) | Inserts loose rows. A copy then groups them (Decision 7) |
| Wants: `entries.ts:136, 179`, `received.ts`, `rules/` | Want or unbound lists, which have no sets |
| `setEntryPrices`, `setEntryRatio` | Change the entry's own value, hidden while a set replaces it |
| `setEntryCount` | Want lists only |
| `removeEntries` | Deletes; the set is missing one. The dialog says so first |
| Drain, `cleanupProfileListEntries` and `cleanupStaleListEntries` | Deletes sold or unlinked entries; the set is missing them |
| Cascades from `lists` | The sets go with the list |
| `profile-move.ts` | Changes the list's address only; sets stay |
| New: `writeSets`, `keepSet`, `ungroupSets` (`api/services/list/sets.ts`) | The only writers of `bundle_id` |

- **Unlinking a profile:** no linked address holds the entries, so every set on the list is missing its objekts and hides, as loose entries do. Linking it again brings them back, unless the drain ran.
- **Hide serials:** the set stays. Only how it is asked for changes (Decision 4).
- **An empty set** (all sold) leaves a row that no read shows. `writeSets` and `ungroupSets` delete such rows of the list they lock.

*Rejected:* shrinking the set when the owner removes an objekt. "$9.00 for 4" would silently become "$9.00 for 3", and an old build would not do it.

### 3. "Missing" is decided once

New pure module `api/lib/list-sets.ts`:

```ts
export type SetRow = { id: number; listId: number; size: number; price: number | null; asks: number | null };
export type SetState = SetRow & { left: number; missing: number; gone: ReadonlySet<number> };
export function settleSets<E extends { id: number; setId: number | null }>(
  rows: readonly SetRow[], entries: readonly E[], tradeable: (entry: E) => boolean,
): Map<number, SetState>;
export const isWhole = (set: SetState) => set.missing === 0;
export const needsFix = (set: SetState) => set.missing > 0 && set.left > 0;
```

`tradeable` means held by one of the owner's linked addresses and transferable, as `fetchUntradeable` decides it. `gone` holds the ids of the entries still on the list that are not.

An objekt reserved by a trade is not missing: it is still the owner's until sent. It disables the tile in the builder instead.

| Reader | How it gets the state |
| --- | --- |
| Feed, "+N" sheet, near matches, chat post card | `computePostEntries` has the entries and `fetchUntradeable`'s answer. It calls `settleSets`, drops every entry of a set that is not whole, and puts `set: { id, size, price, asks }` on the entries that stay. The cached shape gains one optional field. All readers follow |
| "N posts have" counts | `computePostCounts` selects `bundle_id`. Only when a row has one, `fetchListSets` by set id, and a row of a set that is not whole does not count |
| List page, composer, `/api/v1` entries | `buildListEntries` puts `set` with `missing` on each entry, from `fetchListSets` by the set ids its entries carry, and `gone: true` on the ones in `gone` |
| Your posts, drafts | `fetchListSets` by list id, since these reads hold no entries, counted with `needsFix` |
| Builder | `resolveTheirItems` already holds each token's owner and `transferable`; it calls `settleSets` |
| Offer check | Needs no tradeability: too few members on the list is refused by `checkSets`, and an objekt that can't be sent by `checkItems` |
| Copy | Compares the rows added with `size` |

`fetchListSets` (`api/services/list/sets.ts`) takes set ids or list ids. With no id it reads nothing. It reads the `list_bundle` rows, and only when it finds one, all members of those sets and `fetchUntradeable` for them. A set is therefore settled whole, even when the caller's entries were filtered. `fetchUntradeable` moves out of `feed/entries.ts`, which imports Redis, into `api/services/trade/untradeable.ts`.

The list page hides a broken set from visitors in the web, by `set.missing`. The entries stay in the response, as copies that can't be transferred do today.

The cache key goes from `trade:post:4` to `trade:post:5`, as `packages/api/docs/trade.md` asks when the cached shape changes. So the new build never reads an entry that an old build wrote without its set. Making a set touches the list, which also changes the key. The counts are kept for a minute and need no new key.

### 4. What counts as asking for a set

New pure `checkSets` in `api/lib/offer-sets.ts`. It runs right after `placeAsks`, on the list `placeAsks` chose (`chosen`), and before every slower check.

```ts
export function checkSets(i: {
  asks: readonly { collectionSlug: string; objektId?: string; setId?: number; kept: boolean }[];
  entries: readonly { collectionSlug: string; objektId: string | null; setId: number | null }[];
  sets: readonly SetRow[];
  hideSerial: boolean;
}): { ok: true; setIdByAsk: (number | null)[] }
  | { ok: false; objektIds: string[]; collectionSlugs: string[] };
```

`setIdByAsk` holds one entry per ask, in the order of `asks`; null means a loose ask.

`kept` means the partner put that objekt up in the offer being countered. `placeAsks` works this out (its `keptObjekt`) but does not return it: its `row.kept` is true only for an objekt that no list entry fits, and an objekt of a set always fits one. So each row gains `keptFromOffer`, and `checkSets` gets that. `createOffer`'s `keptIds` reads the rows no entry fits, whose `listId` is null.

1. **By token:** an ask naming a member's token belongs to that set, whatever `setId` it sends. Skipped on a list that hides serials.
2. **By name:** an ask with no token and a `setId` that is a set of this list belongs to it. An unknown `setId` is ignored: the set was ungrouped, and the ask is a loose one.
3. A set with at least one ask that is not kept must be covered: its members on the list number `size`, and each is asked for by token, or by one ask that names the set and the member's collection. An ask that names the set and covers nothing is a failure.
4. An ask with no token and no set reaches loose entries. If a collection has more of these than loose entries, and a set on the list holds that collection, it fails. Without such a set, `checkItems` refuses it as today.

`allowedEntries` gains one column, `bundle_id`. Only when an asked entry on `chosen` is in a set does a second read run: all entries of that list, as the picker reads them, and its `list_bundle` rows.

`getItemInputSchema` gains `setId: z.int().positive().optional()`. The builder sends it on every pick of a set.

| # | List holds | Asks | Result |
| --- | --- | --- | --- |
| 1 | S = {a, b, c, d} | a b c d by token | ok |
| 2 | S | a b c | refused: a b c |
| 3 | S, loose e | e | ok |
| 4 | S, T = {e, f} | a b c d e | refused: e |
| 5 | S, loose copy a2 of a's collection | a2 by token | ok |
| 6 | S with d deleted (`size` 4, 3 rows) | a b c | refused |
| 7 | S | a b kept, nothing new | ok |
| 8 | S | a b kept, c new | refused: c |
| 9 | S | a b kept, c d new | ok |
| 10 | S, hidden serials | A B C D, `setId` S | ok |
| 11 | S and loose a2, hidden serials | A, no `setId` | ok |
| 12 | as 11 | A twice, no `setId` | refused: A |
| 13 | as 11 | A twice, one with `setId` S, and B C D with it | ok |
| 14 | S holds two copies of A, hidden serials | A once, B, C with `setId` | refused |
| 15 | S, serials shown | A as any serial, no loose copy | refused: A |
| 16 | nothing grouped | a, with an old `setId` | ok |
| 17 | S, hidden serials | A B C D, and A again, all with `setId` | refused: A B C D |
| 18 | S, loose e | a b kept, e new | ok |
| 19 | S, hidden serials | a b kept, A B C D with `setId` S | ok; `checkItems` then needs a second copy of A and of B |
| 20 | S, hidden serials | a b kept, C new, no `setId` | refused: C |
| 21 | S and loose a2, hidden serials | a by token, not kept | `placeAsks` refuses `not_listed`, naming the token sent |
| 22 | as 21 | a2 by token, not kept | the same answer as 21 |

Rows 7 to 9 and 18 to 22 run through `placeAsks` and `checkSets` together: the first alone knows what was kept.

**A list that hides serials.**

- **A known token can't take part of a set.** A buyer can know a member's token from an earlier offer. Sent as a new ask, it never reaches `checkSets`: `entriesFitting` matches no token to an entry of a list that hides serials, so `placeAsks` refuses it as `not_listed`. The answer is the same for a member, a loose copy and a copy on no list, and names only the token the buyer sent. That holds today and must stay so.
- **A kept token says nothing about the set.** With rule 1 skipped, a kept member and a kept loose copy give the same result, and a refusal names collections only.
- **One copy can't go twice.** A kept token is taken off the copies left (below), as it is today. If the list holds one copy of A and that is the kept one, A can't be asked for again, set or no set. The builder never sends this: adding a hidden set drops the kept picks of its collections (Decision 5).

**How many copies are left.** An accepted any-serial ask reserves no token. It becomes a trade leg that promises one copy of the collection, counted by `openAnyCopyLegs`. New pure `shareCopies`, also in `api/lib/offer-sets.ts`, is the one place that shares out the rest, for the picker and for Send:

```ts
export type SetNeed = { id: number; needs: ReadonlyMap<string, number> };
export function shareCopies(
  left: ReadonlyMap<string, number>,
  sets: readonly SetNeed[],
  asked: ReadonlySet<number>,
): { open: ReadonlySet<number>; keptBack: ReadonlyMap<string, number> };
```

- `left`, per collection: the copies the list names, members included, that the owner holds and can send, not reserved and not named in this offer, minus the promised ones. `anyCopyScope` therefore stays as it is, over all entries of the list.
- `needs`: how many copies of each collection the set takes. `asked`: the sets this offer names; the picker passes none.
- `open`: the sets whose every need fits `left`. Any other set can't be picked.
- `keptBack`: first the asked sets take their needs from `left`. Then each other set, lowest id first, that still fits keeps its needs back. A set that no longer fits keeps nothing. A loose any-serial ask may draw on `left` minus `keptBack`.
- On a list that shows serials, a set with a reserved member can't be picked, and one with a reserved or named member keeps nothing back: the caller leaves it out of `sets` (changed since, see "Review against the spec"). On a list that hides them the caller must not, since that would tell which copy is in the set. There only the counts decide.

| List that hides serials | `left` | Result |
| --- | --- | --- |
| S = {a, b, c, d}, accepted for buyer 1 as any serial | A B C D: 0 | S is not open. Buyer 2's tile is disabled |
| the same, and a2 loose | A: 2 − 1 = 1. B C D: 0 | S is not open and keeps nothing. Buyer 2 can ask for one A |
| S and a2 loose, nothing promised | A: 2. B C D: 1 | S is open and keeps one A. One loose A can be asked for |
| S and a2 loose, a2 accepted as any serial | A: 1. B C D: 1 | S is open and keeps the last A. No loose A is left |
| Two sets of A and B, and a3 loose; one set accepted | A: 2. B: 1 | One set still fits and keeps one A. One loose A is left |

At Send, `checkItems` counts the copies of every collection in the list's sets, not only of those asked for. It does so only when an ask with no token is for a collection that one of the sets holds. `refuseCopyShortfall` takes `keptBack` off before `anyCopyShortfall`, and refuses `not_owned` with collections, as today. Asks by token keep today's check. Accept passes no sets, so nothing is kept back there.

**Refusal.** `OFFER_REFUSALS` gains `set_partial`. Its detail holds `objektIds` for asks made by token and `collectionSlugs` for the others, so a list that hides serials names no copy: no ask by token belongs to a set there. An old tab does not know the code and shows its generic "couldn't send" text, with every pick kept.

**A counter.** The gives are the sender's own and are never checked. Accept checks nothing about sets: the owner is agreeing to it.

**200 a side.** Unchanged. A set holds at most 200, so any set fits an empty side.

*Rejected:* guessing the set from the number of asks on a list that hides serials. With a loose copy beside the set, the server can't tell which was meant.

### 5. The builder

**Data.** `resolveTheirItems` works on loose entries only, so `items`, `salePrices` and `perList` never hold a member, and even an old tab can't pick part of a set. The whole-list answer gains:

```ts
export type PartnerSet = {
  id: number; listSlug: string; size: number;
  price: number | null; asks: number | null;
  ownRatioSum: number;
  open: boolean;
  items: CandidateItem[];
};
```

`open` comes from `shareCopies`, worked out list by list. `suggestOffer` gains `sets: PartnerSet[]`, and each of its near groups too. A copy that is in a set on one list and loose on another stays in `items` for the other.

`items` holds one entry per member. **On a list that hides serials, a member carries neither its token nor its serial**: the partner's set must not reveal which copies are in it. Nor is one marked reserved there: `open` alone says the set can't be picked. `ownRatioSum` adds up the members' own ratios, counting 1 for one with none; it is for have lists only.

**The any-serial count.** `anyCopyItem` gets `promised` plus `keptBack`, so "N available" is what Send accepts. The picker's pages are for one list. The whole-list answer covers all of them, so for a collection that is in a set somewhere, its count is the most that any one list can spare. For every other collection nothing changes.

**Picks.** A set becomes ordinary `OfferPick`s with `setId`, so counts, limits, Send and drafts keep working. A member with a token keeps its key. One without gets `set:{id}:{slug}`, since `any:{slug}` may be a loose pick of the same collection. New pure `web/offers/set-picks.ts`: `picksOfSet`, `addSet`, `takeOutSet`, `askedThroughSets`. Adding a set takes over picks already there with the same key, a kept one included. On a list that hides serials the keys differ, so `addSet` drops every kept pick of the set's collections instead; the set asks for those collections anyway.

**A set is sent whole or not at all.** When one objekt of a picked set can't be sent, all its picks count as blocked. Otherwise a set of 4 would enter the total with 3 sendable copies.

**Tile.** `web/offers/set-tile.tsx`, over a shared `SetFace` in `web/list/`. `CandidateTile` does not fit: it draws a `CopyGroup`, copies of one collection with a serial dialog. Sets sit in a section above the grid and are not paged. They show when `candidateMatcher` or a filter passes any member.

**Matches.** Pure `chooseSets` in `api/lib/offer-prefill.ts`, per matched collection, on the lists the match allows:

1. If there is a loose copy that can be sent, it is a candidate.
2. Else take the lowest-id set that holds the collection, is `open` and has room. A set already taken covers it.
3. Drop the loose candidates whose collection a taken set brings.

`partnerEntries` (`picker/index.ts:393-413`), which tells the match which lists hold a copy, gets `isNull(listEntries.bundleId)`. Without it, a copy that is loose on "doubles" and in a set on "spares" would be added to an offer on "spares" as a loose pick, and Send would refuse it. `nearPicks` reads through it too.

`matched` still counts collections. `chooseSets` also returns `leftOut`: the matched collections with no room, loose or in a set. The added-matches line shows its "didn't fit" part when `leftOut` is above 0, with `matched` minus `leftOut` as its first number: "Only 20 of the 40 that matched fit on You get." The texts are today's.

**Links.** `OfferStart` gains `set`, sent with `ask` (its first collection) and `start`. A link with only `ask` goes through `askedThroughSets`: a loose copy on that list, else the first whole set there. The entry button on a set uses change 1's `buyLabel(price)`.

### 6. The two totals

Both changes left a place for this, and both fit.

| Set | Number: a unit in `askOfPicks` | Money: an `AskPart` |
| --- | --- | --- |
| Have list, with a number | `{ copies: 1, ratio: asks }` | |
| Have list, without | `{ copies: 1, ratio: ownRatioSum }`: the same sum as one by one | |
| Sale list, with a price | | `{ copies: size, totalCents: centsShown(price) }` |
| Sale list, without | | `{ copies: size, totalCents: null }` |

- **A set with no price has no price.** Adding up its objekts' own prices would use prices the page no longer shows, and fill an amount the seller never set.
- **A set at 0** is priced, and adds 0. As for an objekt at 0, `buyLabel` reads "Name your price", and `fillOf` leaves the amount blank when the whole total is 0. Its label shows the 0. Nothing here needs code of its own.
- **You give gains an objekt:** a filled amount goes, as change 1 does for any pick. Sets add no rule.
- **Why `ownRatioSum`.** Where serials are hidden, a member's own ratio can't be looked up by collection: `any` covers the loose copies. The server adds them up once, for the builder and for Send.
- **When the line shows:** also when a picked set has a number, 1 included, or when `ownRatioSum` is above `size`. Either counts as "They ask carries a ratio" for the rule about ratios on both sides.

`AskPick` gains `setId?`, and both kinds of `PostAsks` gain `sets?: Record<number, AskSet>`, where `AskSet` is `{ size, price, asks, ownRatioSum }`. One function, `setPart(set, currency)` in `api/schemas/asking-total.ts`, makes the money part.

| Where | Picks | `sets` |
| --- | --- | --- |
| Web, asking total and fill: `askParts` | picks with `setId` | `PartnerSet`s of the list under Offer on |
| Web, ask line: `askOfPicks` | the same | the same |
| Server at Send: `askOfPicks` in `createOffer` | the asks, each tagged by `checkSets`' `setIdByAsk` | the rows and members read for `checkSets` |

At Send the server therefore knows each entry's set from its own rows, never from `setId` alone. `ownRatioSum` comes from one pure `askSetsOf(sets, members, listRatio)`, used by the picker and by `createOffer`. No column is added to `offer`; `ask_count` is an integer and holds any sum of sets. The recipient's card needs no change.

### 7. Copies

Copies keep a set only in `tokens` mode: the same profile, bound to bound. `CopyRow` gains `sourceSetId`.

`writeCopy` and `writeCopyInto` insert loose rows as today, but return the ids that were really inserted. They group those by `sourceSetId`, and call `writeSets` for each group as large as the source's `size`. A row skipped by `ON CONFLICT` therefore never leaves a new set one short. The price goes only from sale to sale, the number only from have to have.

The target can come near the limit of 500 sets. `writeSets` then writes as many as fit, lowest source set first, and the rest arrive loose, counted in `loosened`.

The preview runs the same pure `setsCarried(rows, sets, room)`, where `room` is how many more sets the target can hold: 500 for a new list. `copyCountsSchema` gains optional `sets` and `loosened`. Cost: one read of `list_bundle` by list per copy, and nothing more when it is empty. It is cheap, so the contract's fallback is not needed.

A followed side is the list itself: nothing to do.

### 8. Making and changing sets

Four procedures in the `list` router, over `findHeldList` as the price update is:

| Procedure | Input | Does |
| --- | --- | --- |
| `list.makeSets` | `slug`, `sets: { entryIds }[]` (1 to 500 sets, 2 to 200 ids each), `price`, `asks` | One transaction under `lockList`: checks, `writeSets`, sweep of empty sets |
| `list.editSet` | `slug`, `setId`, `price`, `asks` | Updates the row |
| `list.ungroupSets` | `slug`, `setIds` | Clears the entries, deletes the rows |
| `list.keepSet` | `slug`, `setId`, `expectedLeft`, `price?`, `asks?` | Clears members that can't be traded, sets `size` to what is left, and the price and number when they are sent. Refused unless what is left equals `expectedLeft` and is 2 or more. Reads tradeability before the transaction |

All end with `touchList`. `writeSets` takes its ids from the sequence first, inserts all rows in one statement and updates the entries in one `UPDATE … FROM unnest(…)`. It then checks that it updated as many entries as asked. An entry that is gone, on another list or already in a set makes it fewer, and the transaction rolls back. The drain takes no list lock; a row it deletes first is simply not updated.

- **The limit of 500 sits in `writeSets`,** the one function that inserts sets. Under the list lock it sweeps empty sets, counts the rest, writes only the groups that fit and returns how many. `makeSets` refuses `list_set_many` and rolls back when that is fewer than asked. A copy leaves the rest loose (Decision 7).
- **`keepSet` reads the indexer first.** Which members can be traded comes from the indexer, and `packages/api/docs/lists.md` keeps such reads out of a write's transaction, where they would hold a connection and the list lock. So it reads the members and their tradeability, then locks the list, reads the members again, and refuses `list_set_changed` when they differ or when what is left is not `expectedLeft`.
- **Deadlock.** The drain deletes many entries in one statement and the set writers update many, in no shared order, so each can hold a row the other needs. Postgres then ends one with SQLSTATE 40P01. The set writers turn that into `list_set_changed`, which tells the owner to refresh and try again; the drain runs again by itself.

New `LIST_REFUSALS`: `list_set_list` (wrong list or wrong term), `list_set_entries`, `list_set_many` (over 500 on the list), `list_set_changed`.

**One set per member** is a pure function in the web, `splitByMember` (`web/list/split-sets.ts`). The server only takes explicit groups, so the preview is exactly what gets written.

The dialogs that make sets leave out ticked objekts that can't be transferred, and say how many: such a set would be hidden the moment it is made. An objekt reserved by a trade can still be grouped.

> The ticked loose objekts are split by artist and season. In each part, kinds are its distinct collection numbers. Under each member, copies of a kind are ordered by serial, then entry id. The k-th set of a member takes the k-th copy of every kind of the part, for as long as every kind has one. All others stay loose. A part with fewer than 2 kinds or more than 200 makes no set.

| # | Ticked | Sets | Loose |
| --- | --- | --- | --- |
| 1 | Lynn 101Z to 104Z | 1 of 4 | 0 |
| 2 | Lynn and Mayu, 101Z to 104Z | 2 of 4 | 0 |
| 3 | as 2, Mayu without 104Z | Lynn's 4 | 3 |
| 4 | Lynn, two copies of each | 2 of 4; lower serials first | 0 |
| 5 | Lynn, two copies of 101Z, one of the others | 1 of 4 | 1 |
| 6 | Lynn 101Z five times | none: one kind | 5 |
| 7 | Lynn 101Z 102Z, Mayu 103Z 104Z, one season | none: no member has all four | 4 |
| 8 | 101Z and 101A | two kinds: online and offline differ | |
| 9 | Lynn 101Z of two seasons | none: one kind in each | 2 |
| 10 | hidden serials, or equal ones | by entry id | |
| 11 | one of them is already in a set | it is skipped, neither used nor counted | |
| 12 | 24 members, the same six numbers each, and one 201A | 1 of 7 | 138 |
| 13 | three members, 101Z to 104Z in two seasons each | 6 of 4 | 0 |
| 14 | two artists, one member each, 101Z to 104Z | 2 of 4 | 0 |
| 15 | one member of an artist with 101Z 102Z, one of another with 103Z 104Z | 2 of 2 | 0 |
| 16 | YeJoon 101Z to 109Z, EunSoo 101Z to 104Z | YeJoon's 9 | 4 |

- **Why by artist and season.** The first build compared the numbers of everything ticked. Rows 13 to 15 then gave 3 sets of 8, none and none.
- **One stray tick** can turn 24 sets into one, as in row 12. The rule stays, and the dialog explains the result. `splitByMember` also returns `drop`: in one part, the number that the fewest members have, with how many have it and how many sets there would be in all without it. On a tie it takes the number whose removal makes the most sets, then the lowest. `drop` is there only when leaving that number out makes more sets, also when no set can be made as ticked, and for the one part where it makes the most. Row 12 reads "Fewest members have 201A: 1. Sets without it: 24." A number carries its season when two ticked seasons share it.

*Rejected:* taking the kinds of each member alone. A member short of one number would get a set of 3 at the price for 4. In row 16 EunSoo's four stay loose and are named, so they are grouped next, at a price of their own. Of 142 groups of several members in sellers' own notes, 97 hold members with different numbers.

**One button.** Group by member had the name of a filter ("Group by · Member") and did something else, so it goes. `SetDialog` has two modes, make and edit. In make, a radio group offers One set and One set per member.

- It shows when `splitByMember` makes any set other than one of all the ticks, or returns `drop`. Otherwise One set is the only way and nothing is asked.
- One set is picked at first. With more than 200 usable ticks it is disabled, with `list_set_max`, and One set per member is picked instead.
- Below stand the sets it will make, each with its name and the label it will have, in a scrolling list, then what stays loose: the first 12 objekts by name and a count of the rest, then `drop`, then what was left out.
- The button says "Make 1 set" or "Make 43 sets". That number is the check that the choice was the right one.

**The name.** Made from the whole set's objekts, in two pure steps. The owner asked for it after seeing a post where every tile read "Set of 4 for 4".

> Sort the objekts by member, then season, then number. A run is one season's consecutive numbers with the same letter: 101Z and 102Z are one, 101Z and 101A are two. A run is written as its first short number, "–" and its last number: "W26 101Z–104Z", "E317Z–320Z". A season is written once for the runs that share it. Second copies are never in a run.
>
> 1. **One member:** the member, then the first two runs.
> 2. **Members who all have the same kinds, in one or two runs:** `list_set_name_members`, with those runs.
> 3. **Otherwise:** the first objekt's own name.
>
> Then "+N", where N is the set's objekts on the list that the name does not cover, left out at 0.

- **Parts, then text.** `setNameParts(slugs)` in `api/schemas/set-name.ts` (the browser may import only `schemas/` from the API) reads slugs alone, as every slug is season, member and number: how many members, the first slug, up to two runs as their first and last slugs, and N. `setName(parts, collection)` in `web/list/set-name.ts` writes them, and needs one collection, the first objekt's, for the member's spelling and the artist's way of writing a season.
- **The feed sends the parts,** as `name` on each set. It sends at most 24 slugs of a set, and a name read from those would call a set of 19 members "4 members". The list page, the composer and the picker hold every objekt, so they run the same function. An artist filter on the list page can hide part of a set: the owner's dialogs name it from the whole list's entries, as the Fix sets line counts from them.
- **Pictures in the same order.** The feed sorts a set's slugs with the comparator `setNameParts` uses, not newest first, so the front picture is the objekt the name starts with, and an opened set reads 101Z, 102Z, 103Z. A match goes before that order: see Decision 9.
- **Tried on real groups.** In the local production copy, 398 groups of 2 to 200 objekts share a list and a note that says "set". The rule names 203 (51%) as one member with every number, 43 (11%) as one member and "+N", 54 (14%) as several members with the same numbers, and 98 (25%) as a mix. Median length 19 characters, 95% within 31. Groups come from notes, so some hold several sets.
- **Two lines.** `SetFace` draws the name, and the label below it in the muted colour. The name comes first in the accessible name too.

*Rejected:* a name the owner types. It is one more field on 43 sets at once, needs moderation, and sellers' own notes already read as this rule writes: "selling in set (cc344-cc346)".

**An even swap is just "Set of 4".** A 1:1 ratio draws no chip on a loose objekt, so a number equal to the size draws nothing on a set. The number is still stored, still replaces the objekts' own ratios, and still shows in the offer page's ask line. What is lost: on a post, a set that wants 4 and one left blank look the same.

**A blank set wants what its objekts' own ratios add up to.** The offer page already asks for that sum (`ownRatioSum`), while the first build drew the highest of the ratios as a chip: "1:2" on a set for which the offer page said "They ask 5 for these". So one pure `wantsOf({ size, asks, ownRatioSum })` in `api/schemas/offer-ask.ts` gives the number to show: the set's own, else the sum, else none on a sale list. `setLabel` leaves it out at the set's size, and the chip goes from the post's tile, the preview, the list page and the picker. The database keeps `asks` null, so a later change of the list's ratio still counts. Edit this set says under the blank field what it wants (`list_set_asks_blank`), when that is not its size; the make dialog says it in the label of each set it lists.

**Ungroup asks first.** Select all, then Ungroup, took apart every set of a list and dropped every price, with no question and no undo. `ConfirmDialog` (`web/components/shared/confirm-dialog.tsx`) asks now, from the list page's bar, an opened set and the menu of its objekts, All objekts and a set's tile in the preview. It counts sets, not objekts. Fix sets keeps its one press, as each row shows its own set.

**Fix sets names what is gone.** The first build drew all that is still on the list alike. Now a row says which objekts can't be traded, from `set.gone`, with their pictures dimmed, and how many are no longer on the list: `missing` less the ones marked `gone`. Nothing stores which those were, so they are a number only. Beside Keep as a set of 3 stands the dialog's own price or number field, filled with what the set has now. A number equal to the old size is filled in as the new one: "Set of 4" for an even swap would otherwise become "Set of 3 · wants 4". `keepSet` takes `price` and `asks` as optional. A tab from before them sends neither, and the set keeps what it had. `findSetList` refuses the wrong one of the two, as for `editSet`.

**Labels.** The menus already use "Set" as a verb: "Set price", "Set ratio", "Set count". So the actions are Group as a set, Edit this set, Ungroup and Keep as a set of 3, and "Set" stays a noun.

| Key | en | ko | ja |
| --- | --- | --- | --- |
| `list_set_label` | Set of {count} | {count}개 세트 | {count}点セット |
| `list_set_label_price` | Set of {count} · {price} | {count}개 세트 · {price} | {count}点セット・{price} |
| `list_set_label_asks` (left out when {asks} is the size; the sum of the objekts' ratios with no number) | Set of {count} · wants {asks} | {count}개 세트 · {asks}개 희망 | {count}点セット・{asks}点希望 |
| `list_set_name_members` | {count} members, {numbers} | 멤버 {count}명, {numbers} | メンバー{count}人、{numbers} |
| `list_set_label_missing` | Set of {count} · {missing} missing | {count}개 세트 · {missing}개 없음 | {count}点セット・{missing}点不足 |
| `list_set_make` | Group as a set | 세트로 묶기 | セットにまとめる |
| `list_set_choice` (names the radio group) | How to group them | 묶는 방법 | まとめ方 |
| `list_set_choice_one` | One set of {count} | {count}개를 한 세트로 | {count}点を1組に |
| `list_set_choice_member` | One set per member | 멤버마다 한 세트 | メンバーごとに1組 |
| `list_set_make_one` (the button) | Make 1 set | 세트 1개 만들기 | セットを1組作る |
| `list_set_make_some` (the button) | Make {count} sets | 세트 {count}개 만들기 | セットを{count}組作る |
| `list_set_heading` | Sets | 세트 | セット |
| `list_set_heading_loose` | Loose | 개별 | 単品 |
| `list_set_show_all` | Show all {count} sets | 세트 {count}개 모두 보기 | {count}組のセットをすべて表示 |
| `list_set_part_of` (its name and label follow) | This copy goes only as part of a set. | 이 오브젝트는 세트로만 거래됩니다. | このObjektはセットでのみ取引できます。 |
| `list_set_edit` | Edit this set | 이 세트 수정 | このセットを編集 |
| `list_set_ungroup` | Ungroup | 세트 풀기 | セットを解除 |
| `list_set_ungroup_title_one` | Ungroup this set? | 이 세트를 풀까요? | このセットを解除しますか？ |
| `list_set_ungroup_title` | Ungroup {count} sets? | 세트 {count}개를 풀까요? | {count}組のセットを解除しますか？ |
| `list_set_ungroup_many` (the button, for two or more) | Ungroup {count} sets | 세트 {count}개 풀기 | {count}組のセットを解除 |
| `list_set_ungroup_desc` | The objekts stay on the list, and people can ask for them one by one. | 오브젝트는 목록에 남고, 하나씩 요청받을 수 있습니다. | Objektはリストに残り、1点ずつ希望を受けられます。 |
| `list_set_ungroup_prices` | Set prices are not kept. | 세트 가격은 저장되지 않습니다. | セットの価格は残りません。 |
| `list_set_ungroup_asks` | The numbers you want for them are not kept. | 받고 싶은 수는 저장되지 않습니다. | 希望する数は残りません。 |
| `list_set_keep` | Keep as a set of {count} | {count}개 세트로 유지 | {count}点セットとして残す |
| `list_set_fix` | Fix sets | 세트 고치기 | セットを直す |
| `list_set_desc` | They go only together. Nobody can ask for just some of them. | 함께만 거래됩니다. 일부만 요청할 수 없습니다. | まとめてのみ取引できます。一部だけを希望することはできません。 |
| `list_set_price_field` | Price for the whole set | 세트 전체 가격 | セット全体の価格 |
| `list_set_price_hint` | Leave it blank to let people name a price. Objekts in a set don't show in Market. | 비워 두면 상대가 가격을 제안합니다. 세트에 있는 오브젝트는 마켓에 표시되지 않습니다. | 空欄にすると相手が価格を提案します。セット内のObjektはマーケットに表示されません。 |
| `list_set_asks_field` | Objekts you want for it | 받고 싶은 오브젝트 수 | 希望するObjektの数 |
| `list_set_asks_hint` | People see this number. They can still offer fewer. | 이 숫자는 상대에게 표시됩니다. 더 적게 제안할 수도 있습니다. | この数は相手に表示されます。これより少ない提案も届きます。 |
| `list_set_asks_blank` (when the sum is not the size) | Left blank, it wants {count}: its objekts' own ratios added up. | 비워 두면 {count}개를 희망합니다. 오브젝트별 비율을 더한 수입니다. | 空欄の場合は{count}点を希望します。Objektごとの比率の合計です。 |
| `list_set_split_loose` (left out at 0) | Stays loose: {objekts} | 묶이지 않는 오브젝트: {objekts} | まとめないObjekt：{objekts} |
| `list_set_split_drop` | Fewest members have {number}: {members}. Sets without it: {sets}. | 가진 멤버가 가장 적은 번호: {number}, {members}명. 이 번호를 빼면 세트: {sets}개. | 持っているメンバーが最も少ない番号：{number}、{members}人。外した場合のセット：{sets}組。 |
| `list_set_left_out` | Left out because they can't be transferred: {count} | 전송할 수 없어 제외된 오브젝트: {count}개 | 譲渡できないため除外したObjekt：{count}点 |
| `list_set_split_none` (only above `drop`) | No member has every number you ticked. | 선택한 번호를 모두 가진 멤버가 없습니다. | 選んだ番号をすべて持っているメンバーがいません。 |
| `list_set_gone` | Can't be traded now: {objekts} | 지금 거래할 수 없는 오브젝트: {objekts} | 現在取引できないObjekt：{objekts} |
| `list_set_gone_mark` (on its picture) | Can't be traded now | 지금 거래할 수 없음 | 現在取引できません |
| `list_set_gone_off` | No longer on this list: {count} | 더 이상 이 목록에 없는 오브젝트: {count}개 | このリストから外れたObjekt：{count}点 |
| `list_set_missing_one` | 1 set is missing an objekt. People can't see it. | 세트 1개에 빠진 오브젝트가 있습니다. 다른 사람에게 보이지 않습니다. | 1組のセットにObjektが不足しています。ほかの人には表示されません。 |
| `list_set_missing_some` | {count} sets are missing objekts. People can't see them. | 세트 {count}개에 빠진 오브젝트가 있습니다. 다른 사람에게 보이지 않습니다. | {count}組のセットにObjektが不足しています。ほかの人には表示されません。 |
| `list_set_remove_one` | This leaves 1 set incomplete. People won't see it until you fix it. | 세트 1개가 불완전해집니다. 고칠 때까지 다른 사람에게 보이지 않습니다. | 1組のセットが不完全になります。直すまでほかの人には表示されません。 |
| `list_set_remove_some` | This leaves {count} sets incomplete. People won't see them until you fix them. | 세트 {count}개가 불완전해집니다. 고칠 때까지 다른 사람에게 보이지 않습니다. | {count}組のセットが不完全になります。直すまでほかの人には表示されません。 |
| `list_set_copy_kept` | Sets that stay together: {count} | 그대로 유지되는 세트: {count}개 | そのまま残るセット：{count}組 |
| `list_set_copy_loose` | Objekts that arrive loose out of a set: {count} | 세트에서 풀려 추가되는 오브젝트: {count}개 | セットから外れて追加されるObjekt：{count}点 |
| `list_set_refused_entries` | Some of these changed. Refresh and try again. | 일부가 변경되었습니다. 새로고침한 후 다시 시도하세요. | 一部が変更されました。再読み込みしてからもう一度お試しください。 |
| `list_set_refused_list` | This list can't hold sets like this. | 이 목록에는 이런 세트를 만들 수 없습니다. | このリストではこのセットを作れません。 |
| `list_set_refused_many` | A list can hold at most {max} sets. | 목록 하나에 세트는 최대 {max}개입니다. | 1つのリストに作れるセットは{max}組までです。 |
| `list_set_max` | A set holds at most {max} objekts. | 세트 하나에 오브젝트는 최대 {max}개입니다. | 1つのセットに入るObjektは{max}点までです。 |
| `trade_sets_more_one` | 1 more set | 세트 1개 더 보기 | ほか1組のセット |
| `trade_sets_more` | {count} more sets | 세트 {count}개 더 보기 | ほか{count}組のセット |
| `trade_set_offer` | Make offer for this set | 이 세트에 제안 보내기 | このセットにオファーする |
| `chat_post_card_set_one` | 1 set | 세트 1개 | セット1組 |
| `chat_post_card_sets` | {count} sets | 세트 {count}개 | セット{count}組 |
| `offer_set_only` | {name} only goes as part of this set. | {name}은(는) 이 세트로만 거래됩니다. | {name}はこのセットでのみ取引できます。 |
| `offer_set_changed` | This set has changed. Pick it again from {list}. | 이 세트가 변경되었습니다. {list}에서 다시 선택하세요. | このセットは変更されました。{list}からもう一度選んでください。 |
| `offer_set_no_room` | No room for all {count} | {count}개를 모두 넣을 자리가 없습니다 | {count}点すべてを追加する空きがありません |
| `offer_refused_set_partial` | Only goes as part of a set: {objekts}. Add the whole set, or take them out. | 세트로만 거래됩니다: {objekts}. 세트 전체를 추가하거나 빼 주세요. | セットでのみ取引できます：{objekts}。セット全体を追加するか、外してください。 |

### 9. Post, list page and composer

- `assemblePost` and `fullSide` (`api/lib/trade-feed.ts`) take entries with `set` out before stacking, and return `sets`, ringed ones first, then newest. In the feed a side carries at most 4 sets, each with at most 24 slugs in the order of its name (Decision 8), and `moreSets`. Each takes 4 places of the strip's limit. The sheet's first page carries every set with every slug: at most 500 sets, whose objekts are all distinct entries of one list.
- When a filter passes one entry of a set, all its entries count as related.
- `fullSide`'s `matched` counts ringed loose collections plus ringed sets. Otherwise the matched tab would load page after page, looking for objekts that are never in `items`.
- **The number.** A feed set's `asks` is the number its label shows: `wantsOf` of Decision 8, over all its objekts, left out when the set has none of its own and the sum is its size. There is no `ratio` on a feed set.
- **The match in front.** `rankedSets` puts the objekts that match first, or the near ones in a set that holds only those, both parts in the order of the name, then cuts to 24. `matched` says how many of the first `slugs` they are, counted before the cut and capped at it. `SetTiles` rings that many where the set is opened, with the ring of an objekt tile, and says it as one does. The first objekt's collection still comes with `name`, whose parts are worked out from all slugs in their own order.
- **An objekt opened from a set.** `SetTiles` calls `onOpen(objekt, set)`. `ObjektAsk` gains `set: { name, label }`, and `openFrom` in `post-block.tsx` then uses what `offerSet` does: the `OfferStart` with `set`. `ObjektOfferNote` shows `list_set_part_of`, the name, the label and the button of `setOfferLabel`. The list page's drawer shows the same note with no button. So a buyer who opens Lynn 101Z from a $9.00 set can't end up with the loose copy at $4.00.
- `SetTile` (`web/trade/set-tile.tsx`) follows `RuleTile`: a card that opens a popover. It goes in `PostStrip`'s `rules` slot, which only want strips fill today. `RuleTile` itself does not fit: it draws a rule's text.
- List page: `useListEntryActions` and `useEntryDialogs` gain the set actions, and the composer reuses the same dialogs through `use-side-dialogs.tsx`. With duplicates combined, a tile stands for several copies: the group actions and Ungroup work on `targets`, which holds every copy, never on `selected`, which holds each tile's lead entry. The Fix sets line and `setsBroken` read the whole list, never the filtered one. One new `SetDialog` serves make and edit; `FixSetsDialog` lists the broken sets with their two buttons.

**The list page's Sets block.** The first build left a set's objekts as cards among the others, each with "Set of 4 · $9.00" on it: one set could sit in four places, and nothing said which four belonged together.

- `web/list/list-sets.tsx` draws the block with `SetTiles`, between `CountBar` and the grid. A pure `splitSets(entries, passes)` in `set-entries.ts` gives the sets to show, whole, and the loose entries that pass. `passes` is a filter's answer for one entry, so the filters, the search and Show my matches all go through it. The grid, its sorting, Group by and Combine see loose entries only.
- **Eight, then a button.** `LIST_SETS_SHOWN = 8`; "Show all 170 sets" draws the rest in place. Without it the loose objekts would be far down: in the "+N" sheet, 169 sets take about 13,100 px on a phone. Tiles use `content-visibility`, as the picker's do. Sets come newest made first, those with a match first while Show my matches is on.
- **Ticks.** The store holds objekt ids, and a set's tile adds or takes out all of its set's. While selecting, the tile is the picker's toggle: `SetToggle` moves from `web/offers/set-tile.tsx` to `web/list/set-toggle.tsx`. Otherwise it opens. `selectable` is every entry of the sets that pass, shown or not, plus the loose ones, so Select all takes them. The drawer of an objekt in a set gets `selectable={false}`; its menu still removes that one objekt.
- **The total** counts entries, those of whole sets included. **Discord text** keeps reading what the filters pass, not the widened sets, so it writes what it did before.
- **Notes.** A seller's note sits on an objekt, and those of a set often hold its terms. On a sale list the opened set lists its different notes once each. Other lists show no notes, on loose cards either.
- **A set missing an objekt** stays in the block for the owner, with the gone objekt dimmed where it opens. Visitors get `wholeSetsOnly`, as before.
- A Compare's objekts carry no set, so it has no block. The combined tile that stood for a set's copy and a loose one, with a label and a price on it, can't occur any more, and its code goes.

**All objekts in the composer** gets the same toggles above its grid, from the same `splitSets`, all of them: it is opened from "165 more sets". A tick on a tile ticks the set, and Edit this set and Ungroup act on the ticks as today. Taking one objekt of a set out of the ticked tray takes out all of it.

**The picker.** With Only what I want on, a set's wanted objekts come first in its tile. A picked set that is gone, or no longer holds what was picked, reads `offer_set_changed` when any collection of it is still on that list, loose or in a set, and "Not on their lists" when none is. The same check covers an ask from a link whose set is gone (`pickProblem` in `builder/draft.ts`). The first build said "Not on their lists" for a set that its owner had only given a new price by grouping it again. A set that only lost an objekt still reads "Not on their lists", though the others are on the list: the picker's answer holds no broken set, and "Pick it again" would send the buyer to a set nobody can pick.

### 10. Market and the price record

`isNull(listEntries.bundleId)` joins `countedListings`, and `dup_entry.bundle_id IS NULL` joins the inner query of `cheapestOfCopy` (`api/services/market/aggregate.ts:64-88`). The second is the one that matters: without it, a copy stored cheaper inside a set would beat the seller's own loose listing and then be left out itself, so neither would show. Grid, stats, listing table and the worker's `fetchPriceSnapshot` all go through these two functions.

### 11. Hot reads

| Read | Gains |
| --- | --- |
| `computePostEntries` | One column. A read of `list_bundle` by primary key, only when an entry has a set |
| `computePostCounts` | One column. The sets and their members, only when a row of the collection is in one |
| `allowedEntries` (picker, Send) | One column. At Send, the list's entries and sets, only when an asked entry is in one. In the picker, `list_bundle` rows, only when an entry has a set |
| `checkItems` | Copies of the collections in the list's sets, only when an ask with no token is for one of them |
| `partnerEntries` | One null test |
| List entries, `/api/v1` | `bundle_id` is already read. A read of `list_bundle`, of the members and of their tradeability, only when an entry has a set |
| Your posts, drafts | One read of `list_bundle` by list, once for all their lists, since they read no entries |
| `countedListings`, `cheapestOfCopy`, `fetchPriceSnapshot` | Two null tests, no join |
| Post card price range, chat objekt card | One null test; one column |
| Matching, want alerts, ranking, near SQL | Nothing |

Task 11.2 times them read-only on production, after the migration and before the worker and the web. It also times one cold feed page: the new cache key makes every post on Trade cold once, right after the deploy.

## Specs

- **Modified,** because a sentence in each would become false: `web-market` One listing per copy per seller; `web-lists` Entries, Set ratio and Ratio on the list page; `web-trade-offers` Which copy a match adds and The added-matches line. No other active change modified any of them on 2026-12-24. Before archiving, look again and bring over what changed in the main spec since (tasks.md, Workflow follow-up).
- **An exception instead of a block:** `web-chat` Messages and objekt cards, and `web-trade-offers` Hidden serials stay hidden in offers. Their bodies hold over 2,600 characters in the main specs, and `openspec validate --strict` refuses a changed body over 500. So Objekt card of an objekt in a set and Copies a set needs are ADDED, and each names the rule it narrows. So are An objekt opened from a set, beside `web-trade-browse` Make offer for one objekt of a post, and Filters keep a set whole, beside `web-lists` Show my matches. The body of Entries was shortened to fit, with the same rules.
- **Left alone though this change may modify them:** Priced collection grid and Daily price history, and Checks before sending. Nothing in them becomes false once a set's objekt is "no listing", and the set check is one more check. The body of Daily price history is also far over 500 characters today. The new rules are ADDED: Sets stay out of Market, and Sets are asked for whole.
- **Extra rules beside requirements of the other two changes** are ADDED: A set in the asking total, A set's number in the ask line, Ask for a set, or for an objekt only in one.
- **`slim-list-entries`** is planned and adds a second entries read. If it ships first, its row carries `set` too (task 3.3).

## Risks / Trade-offs

- [An owner groups objekts and loses their Market listings] → The dialog says so. The owner of this product chose it for the first version.
- [A match chip counts a hidden set, and the post then shows less] → Accepted. Sold objekts do the same today, for up to a minute.
- [A set's own price is lower than its objekts' listed ones, and a buyer sees neither] → One price per set is the rule; the objekts' own prices come back on Ungroup.
- [An owner with 175 sets has several broken ones after a busy week] → One line counts them, and Fix sets lists them all.
- [Old web during the deploy lets a partial offer through] → Only for sets made in those minutes. The owner can decline. A rollback does much more: see Rollback.
- [Two sets on a list that hides serials need the same last copy, and a buyer picks both] → Each tile is enabled on its own. Send refuses, naming the collection.
- [Offer and trade cards list the objekts one by one, without the set's name] → Accepted: they are what changes hands. Naming the set there needs it stored with the offer, so a migration.
- [The "+N" sheet, the picker and All objekts show 170 sets before the first loose objekt] → Accepted for now; a Sets and Loose switch can follow. The list page stops at 8.

## Migration Plan

**Order: migration, timing, worker, web** (changed 2026-12-27; it was web, then worker). The new web selects `bundle_id` in most list reads, and the new worker in its price record, so both fail without the migration. The worker goes first because `sent-before-accept`, in the same release, needs it: the old worker would cancel a counter that keeps a sent objekt. With the old web there are no sets yet, so the new worker changes nothing here.

**The migration**, one generated file with `SELECT set_config('lock_timeout', '2s', true);` first:

| Step | Lock | Time |
| --- | --- | --- |
| Create `list_bundle`, then at once its key to `lists` | Share row exclusive on `lists` | Instant |
| Add `bundle_id`, nullable, no default | Access exclusive on `list_entries`, to the end | Instant: catalogue only |
| Build the partial index | Already held | One scan of 157 MB, giving an empty index: an estimated 0.5 to 2 s |
| Add the foreign key | Share row exclusive on both | A second scan. The new column has no statistics, so Postgres reads the whole table instead of the empty index. An estimated 0.1 to 1 s |

- **One statement to move:** the key from `list_bundle` to `lists`. drizzle-kit writes it after the changes to `list_entries`; it goes right after `CREATE TABLE list_bundle`. It already writes the index before the composite key.
- Reads and writes of `list_entries` wait for that whole time, because one transaction holds the first lock to the end. `NOT VALID` would save at most the last scan, and a `VALIDATE` in the same transaction gives it back.
- `lists` is locked before `list_entries`, as most writers do (`setEntryCount` does not). If a long read holds the table, the migration fails after 2 s with nothing changed. Run it again at a quiet time.
- Task 2.2 times it on the local production copy. If it takes over 3 s there, split it: the column first, then the index and key in a second release, under a lock that lets reads through.

**What each old build does with a set:**

| | |
| --- | --- |
| Old web | Shows the objekts loose, at their own prices. Takes partial offers. Removing an objekt leaves `size`, so the set reads as missing one later: correct |
| Old tab on the new web | Sees no sets and no members in the picker. Generic text on `set_partial` |
| Old worker | Counts set objekts in today's price record at their own price until it is rebuilt. The next hourly run corrects today's record; past days stay. Not met in the order above |

**Rollback:** the previous web image alone. Keep the new worker: the old one would cancel open counters that keep a sent objekt (`sent-before-accept`), and would put set objekts back in the price record. No down migration: the table, the column and the sets stay, unread, and work again after the next deploy. For as long as the old web runs:

- every objekt in a set is back in Market at its own old price, which its owner may not have looked at since grouping it;
- buyers can ask for part of any set, and an owner who accepts has split it;
- posts and list pages show the objekts loose, with no word about the set.

The old build reads its own `trade:post:4` entries, so it needs no cache to be cleared, and neither does the next deploy.

## Production timing

2026-12-27, tasks 11.1 and 11.2. The migration landed about two minutes after the push, seen at 06:04:53 UTC with every constraint and the index valid; its own running time was not recorded.

The first timing stopped the release: `market.summary` went from 1.9 to 4.0 s and the price record from 2.4 to 4.6 s, reading 976,415 pages where the old text read 49,010. Postgres had no statistics for the new column and took 8,433 of 1.69 million rows for `bundle_id IS NULL`. With the owner's go-ahead, `ANALYZE list_entries (bundle_id)` ran in 1.1 s, and the pages matched again. A migration that adds a nullable column its next release filters on needs that `ANALYZE` before the build that reads it.

`EXPLAIN (ANALYZE, BUFFERS)` after it, old text and new text in turns, medians. The server was under heavy outside load for part of the runs, so the pages and the plan say more than the clock:

| Read | Old | New | Pages, old and new |
| --- | --- | --- | --- |
| `market.summary` | 1,364 ms | 1,339 ms | 49,010 |
| Price record | 2,133 ms | 2,389 ms; fastest of 12 more: 1,754 against 1,837 ms | 49,010, same plan |
| Listing table, most listed collection (454) | 185 ms | 133 ms | 9,965, same plan |
| `allowedEntries`, 16,703 entries | 20.7 ms | 22.4 ms, before the load | 461, same plan |
| Entries of the 20 largest lists, 66,905 (before the `ANALYZE`; it doesn't filter on the column) | 217 ms | 155 ms | 3,605 |
| `list_bundle` by list | none | 0.2 ms | |

A cold feed page, signed out, from a laptop: 3.6 and 3.7 s; warm 1.8 and 2.0 s.

## Release checks

2026-12-27, tasks 11.3 and 11.4, at `f3bb69a3`.

- **Worker,** started 06:35:30 UTC: the hourly price record of 07:05 UTC held 12,046 collections, against 12,049 in the old worker's record of 06:05. Trades were checked and settled, with no error in the log.
- **Web,** both copies started by 06:39:22 UTC: a list, a post, Trade, Market and, signed in, the offer page loaded in a browser. No offer was sent and no set was made. Sentry showed no error in the two hours to 07:51 UTC, and no request to the site itself answered 5xx.
- **Speed,** from the proxy's log, 05:00 to 06:00 UTC against 06:50 to 07:51 UTC: `owned-copies` 90 and 98 ms at the median, 1,674 and 1,685 ms at p95. A list page went from 41 to 112 ms at the median and from 291 to 501 ms at p95, on 286 and 124 requests, while the server was busier. For the lists opened both before and after, the median went from 49 to 67 ms and p75 from 137 to 133 ms, on 120 and 49 requests.

## Open Questions

None. The owner settled the last one on 2026-12-24: a sale list's set carries no number wanted for now, since sale lists have no ratios either. Adding it later means dropping one check and showing a second field.

## After the owner's look

On 2026-12-25 the owner opened the build and asked what "Set of 4 for 4" and Group by member meant, and how to see a list's sets. Two reviewers then went through it as an owner and as a buyer. All of this was checked in the code or on a screenshot, and was built the same day (tasks, section 13). "As built" and "Local proof" below cover the build before it, except where they name section 13.

| What was wrong | Now | Where |
| --- | --- | --- |
| Tiles of the same size and price looked the same | A name made from the objekts | Decision 8 |
| "Set of 4 for 4" said nothing | An even swap is "Set of 4" | Decision 8 |
| Select all, then Ungroup, took every set apart at once | It asks first | Decision 8 |
| An objekt opened from a set was offered alone, and could bring the loose copy | It names the set and offers all of it | Decision 9 |
| The list page and All objekts showed no sets, only cards with a label, and Show my matches left one card of four | A block of sets, whole under every filter, ticked whole | Decision 9 |
| Group by member grouped by shared numbers across artists and seasons | One button, one set per member within each, named before it writes | Decision 8 |
| Fix sets did not say what was missing, or that the price stayed | It names it, with the price to keep or change | Decision 8 |
| The chip on a blank set showed the highest ratio, the offer page the sum | The label shows the sum, no chip | Decision 8 |
| A set grouped again read "Not on their lists" | "This set has changed. Pick it again from spares." | Decision 9 |
| Nothing showed which objekt of a set matched | It is in front, and ringed inside | Decision 9 |

Nothing here needs a migration or another read. New on the wire: `name`, `matched` and the sum in `asks` on a feed set, `gone` on a list entry's set, and two optional fields for `keepSet`.

## As built

**Before building (task 1.1), at `ba0a37cf`, 2026-12-25:**

- `buy-on-sale-posts` is merged and archived. `offer-shows-the-ask` is merged and live, but its specs are not synced: it is archived after `want-count`. This change's deltas name its requirements, so it still has to be archived first.
- Every function the plan names exists under that name. `fetchUntradeable` sat at line 108 of `feed/entries.ts`, not 115.
- `slim-list-entries` has not shipped: it is an uncommitted plan. Its row builder does not exist, so task 3.3 changes the one entries read there is.
- `services/list/sets.ts` also exports `fetchSetRows`, the plain read of `list_bundle` rows by set id or list id. The post's entries, the offer check and copies need the rows without their members.

**Local migration (task 2.2), on a throwaway clone of the local production copy, 1,569,099 entries, 132 MB of heap, two runs:**

| Statement | Time |
| --- | --- |
| Create `list_bundle` | 5 to 6 ms |
| Its key to `lists` | 1 to 2 ms |
| Add `bundle_id` | under 1 ms |
| Partial index | 64 to 85 ms |
| Composite key | 71 ms |

About 0.16 s in all, far under the 3 s limit, so it stays one migration. The whole `drizzle-kit migrate`, with three older migrations the clone lacked, took 0.7 s. The table was in memory; production's first scan reads from disk and takes longer.

In psql on the clone, each in a transaction rolled back: an entry can't take a set of another list (`list_entries_bundle_fk`); deleting a list with a set works, and so does deleting the account that owns it; deleting a set while entries point at it fails; a price with a number, a size of 1 and a price below 0 are refused.

**Changes from the plan, server side:**

- A feed side also carries `setCopies`, the objekts in any of its sets. The strip's "+N" counts loose copies, and the sets past the first four are only a number, so the web could not take their objekts off `copyCount`.
- `touchList` is called by the four routes, not by the writers, so `services/list/sets.ts` stays clear of Redis for the worker.
- A set id that is gone or on another list refuses `list_set_changed`. A set's price is at most 9,999,999,999.99, what the column holds.
- A copy names `sets` and `loosened` only where it takes the source's own copies. A copy to another profile, or to a list with no profile, adds collections or other copies, so nothing in it comes out of a set.
- The chat card has no set tile, so its strip keeps showing the objekts of whole sets, and only the count names the sets.
- `checkSets` runs only when an asked collection is in a set of the list the offer is on. The second read of that list's entries happens then, and never for a list with no set.
- An ask for any copy is also capped at the list's loose entries of that collection: the picker's "N available" would otherwise promise a copy that Send refuses. A loose copy asked for by token takes one of them.
- Where serials are hidden, a loose copy can hide from the count that a set's own copy is gone. So `refuseCopyShortfall` refuses a set asked for by name with `set_partial` when it no longer has every objekt, and such a set keeps nothing back.
- `askSetsOf` takes no list ratio: `allowedEntries` already puts it on each entry. `saleAsksOf` takes the members too, for their list's currency only, since a list of nothing but sets still has one.
- In the whole-list answer, the any item of a collection that is in a set names the list that can spare most. A match held to one other list can therefore get an any item that only this list can fill; Send refuses it and says why.
- `chooseSets` can add two sets that need the same last copy, as `open` is worked out for each set alone. Send refuses the second.
- `sets`, `leftOut` and the other new fields are absent when empty, so an answer about a partner with no set is the same as before.

**Changes from the plan, web side:**

- The preview lost its ticks in `rule-card-stack`, after this plan was written. So All objekts offers Group as a set, Group by member and Ungroup, and Edit this set when every tick is in one set. A set's tile in the preview holds Edit this set and Ungroup. The spec and task 8.3 say so now.
- With more than two extra actions the list page's select bar keeps them in its "…" menu below 1024 px: four buttons ran over the bar between 640 and 850 px.
- After Ungroup from that bar, and after each set fixed in Fix sets, focus goes to the list's title or to the next button; it used to fall to the page.
- A price or number dialog that would cover both sets and loose objekts counts objekts. A set's label never carries "≈". A combined tile of two sets shows both labels, and Edit takes the first. The Compare view has no set actions.
- A post shows four sets, then "N more sets", which opens the sheet. The sheet's "All" counts sets too. The chat card names its sets even with no price range. An objekt opened from a set's popover still has its offer button, which brings the set.
- An ask with no loose copy takes the first set that is open, or the first of all. A loose copy that is in a trade does not stop it from taking the set.
- After `set_partial` the builder fixes each ask to the copy shown, reads the partner's lists again, and has no "Remove it, then send again" button, since adding the whole set is the other way out. Adding it clears the red mark.
- Remove matches takes a set out whole. A near line counts and names every objekt of its sets.
- The picker filters sets in the browser (`set-view.ts`): the whole read already holds them all.
- An estimated serial in a set's tile reads "~#12", as on the rest of the offer page. Lists and posts mark no estimate anywhere, so sets there don't either.

**Left as it is:** a set's tile and card carry no "Also in your open offer"; the line "only goes as part of this set" is not announced; a refusal that names a collection picked both loose and in a hidden set outlines both; a counter to an offer from a list that hides serials opens on the partner's first post, as it does today.

**Comment pass (task 10.3), 2026-12-25:** 174 comments went, 274 lines in 70 files. Six stay: two on the locks in the migration, two on live regions, one on focus, one on `content-visibility`. Facts the code can't show moved into the docs of both packages. Of the code it condemned, this was fixed:

- After a failed Ungroup, from the list page's bar or in the composer, the page still waited to move focus, so a later untick could throw it to the title. A failure now ends the wait, and Ungroup from a card's menu never starts it.
- `placeAsks` rows have no `kept` any more: it was true exactly where `listId` is null, which `createOffer` now reads.
- `chooseMatchPicks` lost its get side, which `chooseSets` had replaced, and is `chooseGives`.
- `addSet` returns null when it adds nothing, instead of the same array.
- `FEED_SETS` and `SET_TILE_SLUGS` live once, in `schemas/trade.ts`, for the feed and the preview.
- `list.keepSet` takes `expectedLeft`. Other names now say what a comment said.

Left alone, with the reason: `sets` undefined means "not read yet" in `resolveGetAsks`, as every query's data does; `SetDialog` takes the objekts that were pressed in all three modes and finds the set from them; the list page and the composer each keep their own way to give focus back, since one watches the ticks (its button can sit in the "…" menu) and the other the pressed control; the `"a:1"` shorthand stays inside the test fixture.

**Review against the spec, 2026-12-25:** three edge cases, all fixed.

- On a list that shows serials, an ask for any copy could reach a set's own copy: with the set closed by a reserved member and the loose copy reserved too, the picker still read "1 available". Decision 4 had such a set keep nothing back. There every free copy of a set is now kept back, whatever state the set is in. A list that hides serials still goes by the counts alone.
- A link to a set that was gone could bring another set that holds the same objekt, at another price. It now brings the loose copy or shows an ask that can't be sent.
- The spec said a set missing an objekt is refused as part of a set. Asked for by serial it is refused for the objekt that can't be traded, which says more, so the spec now allows both.

**Review of section 13, 2026-12-25:** two reviews of the code. What they found, now fixed:

- **List page.** Add to list left out ticked near objekts, sets and loose; it now gets them, while Select all takes what it did. With artists chosen, sets could show an old price from the whole list as read before that: a query that is turned off still hands back its cache. Its data now counts only while it is on. For a visitor, a set missing an objekt no longer causes a read of the whole list.
- **Ticks after another tab groups.** Part of a set could stay ticked. When the entries change, the list page and All objekts drop the ticks of each set ticked in part (`partlyTicked`).
- **Fix sets.** Keep could write back a price or number that another tab had changed. A row now starts again when its set's price or number changes, and focus stays in the dialog.
- **All objekts.** One tick drew every set again, 170 of 170. It now draws one. The React Compiler skipped the ticked tray; it no longer does.
- **Posts.** The owner's own post ringed the objekts they want in their own sets. An objekt opened from a set gave the offer page the set's first objekt, which was wrong once the set had been ungrouped; it now gives its own.
- **Feed.** A side of a post named and sorted all its sets to show four. It now ranks them, then names the four. 204 answers were the same byte for byte.
- **Offer page.** Each reason in the red box has a line of its own. A picked set that changed under the same id keeps the name of what was picked, and says "Set of 4" with no price. A loose any-serial pick goes on Done when a set added there brings its collection and that list has no loose copy left.
- **Code.** `setListTerms` replaces five copies of the same object.

Left, with the reason:

- A link to a set knows one collection of it, so once the set is gone it can read "Not on their lists" while other objekts of it are still there. A fix would put every collection in the link, and the pick can't be sent either way.
- A loose objekt that was just sent away can still be grouped for up to about 2 minutes, until the drain runs. A check would cost an indexer read on every grouping, and Fix sets shows it.

**Comment pass on section 13 (task 13.13), 2026-12-26:** 70 comments went and one lost a sentence, in 33 files. Four stay: a paragraph can't hold a picture, a disabled query still returns its cache, what the React Compiler puts in one block, and what `content-visibility` clips. No lint or TypeScript rule is turned off in the section's code. Of the code it condemned, this was fixed:

- Three places that gave focus a new home when a control went away share `focusIfLost` (`lib/a11y.ts`), and so does the composer's. After Ungroup from the select bar, the title takes focus only if the dialog was opened from the bar, not whenever focus is in a toolbar.
- The list page's reads, with the whole list beside a chosen artist's part, are one hook, `useListEntries`.
- `SetListTerms` says which kind of list it is, sale or swap, where `swaps: null` had to be read as a sale.
- `UngroupDialog` takes whole sets (`setsOf`, which replaces `setMembersOf`), so it can't be handed part of one.
- `serialHidden` names the case in which only the collection can tell two copies apart. `wholeList`, `openedSetTile` and `withoutLooseInAddedSets` say what a comment said.

Left alone, with the reason: `matched` stays a count, as the feed sends it (Decision 9); a member with a token keeps its token as key beside loose copies (Decision 5), and `looseAt` checks for it; `Split` names an artist only where two of them share the number, which it knows from the ticks and its tests cover.

**AGENTS.md (task 13.14):** `apps/web/AGENTS.md` names the set files added in section 13 in the line that sends to `docs/trade.md`. `packages/api/AGENTS.md` did not change.

**AGENTS.md (task 12.2):** the read-first table of `packages/api/AGENTS.md` names the new Sets section, and that of `apps/web/AGENTS.md` sends the list page's set files to `docs/trade.md`.

## Local proof

**Server, 2026-12-25, on a throwaway clone of the local production copy**, over HTTP, with two test accounts holding 700 and 4 objekts. The statement log was on for the clone only.

| Part | Checks | Result |
| --- | --- | --- |
| Make, edit, ungroup, keep, limits, refusals | 32 | pass |
| Copies: new list, into a list, no profile, another profile, 499 sets there | 12 | pass |
| Entries: size and missing with and without an artist filter, statements | 4 | pass |
| Feed, sheet, counts, chat cards, a set broken by hand | 19 | pass |
| Offers, serials shown: cases 1 to 3, 8, 15, 16, 18, counters, accept | 20 | pass |
| Offers, serials hidden: cases 7, 10 to 12, 17, 19 to 22, a set or a loose copy accepted for another trade, a member gone | 25 | pass |
| Stored totals on sale lists: priced, unpriced, with a loose objekt, KRW | 10 | pass |
| Market: a copy at 3 in a set and at 7 loose | 3 | pass |

- 175 sets of 4 take 12 statements, as many as 3 sets do.
- With no set anywhere, 66 answers of the build before this change and of this one are the same byte for byte, but for Market's summary, whose rows come in no fixed order: feed, sheets, list entries, Market, post counts, `offer.candidates` and `offer.suggest`. A feed, a count, a list or an offer with no set reads `list_bundle` no time.
- On a list that hides serials, no answer held an id or a serial of a member, before or after a set was accepted, and a member's token and a loose copy's token got the same `not_listed`.
- The build before this change, on the same database, reads a list with sets, the feed, the picker and Market, sends an offer for one member of a set and removes a member. The new build then reads the set as 4 with 1 missing, and its owner can still accept that offer.

**Web, 2026-12-25, on the same clone**, in Chrome with the two accounts in contexts of their own, at 1440 and 390 px, mostly by script reading the page and with pictures of each screen.

| Flow | Result |
| --- | --- |
| Group, edit, price, remove from, ungroup and fix sets on a list; ungroup brings prices back | pass |
| Group by member, with sets to make and with none | pass |
| The same in the composer: All objekts, the preview's tiles, a side that follows a list, Fix sets | pass |
| Copy a list with a set, on the list page and into a new post's side ("Sets that stay together: 1") | pass |
| Your posts and the preview say "1 set is missing an objekt. People can't see it." | pass |
| Buy the set at $9.00 from its tile: the amount fills with 9, and the seller's card reads "Matches your price" | pass |
| Swap for "Set of 4 for 6" and a loose objekt, giving 2: the builder says 7, the owner's card "You asked 7, they give 2" | pass |
| Matches with a set in them, alone and with a loose objekt ($14.00); Remove matches and Undo | pass |
| An ask for an objekt that is only in a set brings the set and says so | pass |
| A list that hides serials: the owner counters with two of three, the buyer keeps them, then adds the set, and the two leave | pass |
| A set grouped while the offer page was open: refused, then the whole set added and sent at $10.00 | pass, after the fix above |
| A set in a trade in progress: its tile is off and says so | pass |
| 50 sets fill a side of 200; the next tiles say "No room for all 4"; taking one out frees them | pass |
| 170 sets in the "+N" sheet: about 1.6 s to open on the dev server, 12 ms a frame while scrolling, 125 ms at worst | pass |
| Keyboard only: a set's popover, the picker's tile with Space and Enter, focus after each removal | pass |
| Korean and Japanese at 390 px: list, dialogs, offer page, picker, no sideways scroll | pass |

**After the comment pass and the review, 2026-12-25**, on the same clone from fresh seeds: all 125 server checks passed again, the 55 on offers once more after the review's fixes, with 4 new ones for a list that shows serials whose only copy left is a set's own. The comparison of old and new builds was not repeated. In the browser again: Ungroup from the bar and in the composer, working and failing, a link to a set that is gone, the set's card and tile, 50 sets on a side, Fix sets, both copy dialogs, and grouping in the composer.

`bun run check` passes in every package (web 2,290 tests, API 1,870, worker 868), and web and worker build. The API's lint adds five advisory `no-map-spread` warnings to the three it had.

**Section 13, 2026-12-25**, by someone who did not build it, on the same clone, one fresh seed for each script. In Chrome as the owner, a buyer and signed out, at 1440 and 390 px, by script reading the page, with pictures of each screen.

| Part | Result |
| --- | --- |
| Server again from before: lists 32, copies 12, Market 3, posts 19, entries 4, Keep with a price or number and what is gone 25, offers 59 | pass; one check on posts had a list of allowed keys from before `name` and `matched`, and its answer was read by hand: no id, no serial |
| The build before, reading and writing a list with sets, 8 checks | pass |
| List page: names, labels, the Sets block, filters, Show my matches, notes, the objekt view, total, ticks, 170 sets and none | pass |
| A near set with one wanted objekt: one dashed ring, on that objekt, in front | pass |
| Group as a set: two seasons, two artists, a stray number, 43 sets, 700 ticks, one that can't be transferred is left out | pass, after fault 3 |
| Ungroup from a tile, the bar, the objekt view's menu, All objekts and a preview tile: cancelled, failed and confirmed; focus never on the page | pass |
| Fix sets on the list page and in the preview; a set changed in another tab | pass |
| Browse, a person's page, a post's page and the "+N" sheet: names, the match in front and ringed, near sets, all 36 of a big set, a set missing an objekt hidden | pass |
| An objekt opened from a set: note and button for a buyer, no button for the owner, the loose tile offers itself alone | pass |
| Composer: a side with its own objekts and one that follows a list, All objekts with 170 sets by keyboard and mouse, Copy, Keep a copy, Your posts | pass |
| Offer page: picker by keyboard, Only what I want, a set in a trade, 198 picked, links to a set that is gone | pass |
| A picked set grouped again at $12.00, ungrouped with its objekts still there, and gone with none left | pass, after fault 1 |
| Sent from the page: a buy at the price and below it, a swap for a number, a counter with part of a set and with all of it, a list that hides serials, a refusal | pass, after fault 2 |
| Korean and Japanese at 390 px: 19 screens each, no English set text left, no name or label cut, no sideways scroll | pass |
| `bun run check` (web 2,353 tests, API 1,893, worker 868) and `bun run build`, the build with addresses that reach nothing | pass |

**With no set anywhere, against the build before.** Of 242 answers, 222 are the same byte for byte. 18 of `offer.candidates` hold the same values with the keys of an item in another order. 2 of `trade.myPosts` gain `"missingSets": 0` on each post. 10 offers got the same answer and stored the same row. A feed, a person, a sheet, a count, a list, a picker and an offer read `list_bundle` no time. Five lists with no set drew the same text and boxes and sent the same requests as before, and seven lists with sets gave the same CSV. Discord text was the same in 7 of 8 cases; the eighth leaves out, for a visitor, an objekt of a set missing one, as the spec asks.

**Faults found.** Five were fixed on the same day, one commit each, and seen again on fresh seeds at 1440 and 390 px. The fourth stays as it is.

1. A picked set that its owner ungrouped said "Pick it again from Spares.", but the picker showed its objekts already ticked: the broken set's picks have their keys. Pressing one took it out, and the card still read "Set of 4 · $9.00" with three left. Fixed: a set's picks never tick a loose objekt, and picking a loose objekt or a set that shares an objekt with a broken set takes all of that set out (`picksBeside`, `setBroken` in `set-picks.ts`). Tokens decide where serials show; where they are hidden, the collection on that list does. A pick of anything else leaves the card alone.
   - Seen: Cancel and Done, serials shown and hidden, the dialog of a collection with two copies, a set grouped again at another price. With 200 of 200 picked and one of the 50 sets ungrouped, only its four objekts can be pressed.
   - Found beside it: after a link to a gone set, Done in the picker added the other set that holds the objekt now, against "Another set holds it". That ask now stays one that can't be sent, and goes when a set with its collection is picked.
   - Left then, and fixed in the review of section 13: on a list that hides serials, a loose pick whose owner grouped it stayed, blocked, beside the set added after it.
2. A loose objekt picked before its owner grouped it read "Not on their lists", though it is on that list, in the set. Fixed: its tile and the red box read `list_set_part_of`. Where serials are hidden the collection alone decides, so every serial gets the same answer.
3. With over 200 ticks and no member holding every number, One set per member was picked with "Make 0 sets". Fixed: neither way is picked (`startWay` in `split-sets.ts`), the notes still say why, and a button with nothing to make reads "Group as a set".
4. The two differences in answers above. **They stay.** The order of keys in `offer.candidates` means nothing to a reader of JSON, and `"missingSets": 0` says what is true of a post with no set.
5. Edit this set, after the set was ungrouped in another tab, kept Save on once refused. Fixed: Save is off when the list was read without the set, and stays on while the whole list is still being read. The name and pictures still go, as there is no set to draw.
6. A failed Ungroup from a list page tile, or from the select bar, put focus on the list's title. Fixed: focus returns to the tile or the bar's button, and moves to the title when the list is read again without the set. A set that was ungrouped in another tab leaves focus on the title too.

After the fixes, the scripts for the offer page, the list page, a failed Ungroup and All objekts passed again on fresh seeds, with web lint, typecheck and 2,375 web tests. One check in All objekts at 390 px still reports a cut line: that line is only for screen readers there, so nothing seen is cut.

Remove in All objekts is whole at 390 px in English, Korean and Japanese, with the count in its name. At 320 px Korean and Japanese are whole, but English cuts both Change and Remove. Left as it is.

After the comment pass of 2026-12-26 the scripts for focus after Ungroup, the unread list, the list page, its ticks and reads, Fix sets, All objekts, the composer and the offer dialog passed again on fresh seeds. In the first composer run one Ungroup meant to fail went through, since the script's block of the request did not hold; two more runs were clean, and why is not known. The server scripts were not run again, as no server code changed. `bun run check` (web 2,391 tests, API 1,893, worker 868) and `bun run build` pass.

**Not run.** A real phone, Safari or a screen reader (names were read from Chrome's accessibility tree); production timing (task 11.2); more than 170 sets in the browser; Korean and Japanese at 1440 px; signed out past the sign-in page, which returns to the post and not to the offer, by code this change leaves alone.
