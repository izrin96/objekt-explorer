# Lists

Part of `packages/api/AGENTS.md`, which points here.

## Lists

`prepareList` runs outside any transaction: its validation and partner reads use the pool, so a transaction waiting on them would hold a connection.

`bumpPerson` takes `lockTradeLists` alone; every pair writer takes `lockPosts` then `writePosts` (`docs/trade.md`, Trade posts). Any other order deadlocks against them.

A bound have or sale list takes only copies whose `objekt.transferable` is true: every add and copy path runs its held copies through `keepTransferable` (`lib/list-transferable.ts`), but import, whose planner keeps the rest to report them by row, and `addToList` counts the rest as `untransferable`, apart from `skipped` (duplicates) and `unowned`. An untransferable entry already there is marked on the list and removed only by its owner; nothing removes it automatically.

`planCopy` checks that the caller owns the target profile before reading its holdings, so `list.copyPreview` cannot read another user's holdings.

`list.addCandidates` (the composer's Add objekts) pages a bound list's holdings through the offer picker's `ownedGroupPage` (`services/offer/picker/shared.ts`), so a change to its paging, order or filters changes Add objekts as well as You give. `first`, which puts some collections ahead of the sort, is You give's alone. With `extrasOnly` the page still holds the bound profile's copies, but `isExtra` counts over all the owner's linked profiles.

Nothing that matches, counts, ranks posts or alerts reads a trade ratio (it only moves a tile inside its strip). A new offer on a post with a ratio of its own must meet it (`docs/offers.md`, The post's ratio at Send), own ratios and set numbers counted in. On a post without one, they are only shown. An entry's or rule's own ratio replaces what it would follow: its post's ratio, else the list's Ratio for all (`lists.ratio`). An own 1 ("one for one") counts only beside a ratio it replaces, so read it through `ownRatioOf`. A rule's `ratio` sits beside its definition, never in `ListRuleDef`, so expansion and the worker cannot read it.

While a list is on Trade in a post that says its ratio, its own Ratio for all sleeps (`docs/trade.md`, A post's ratio). Take a list's ratio from `listRatioInForce`, and what its entries follow from `followedRatio` (`schemas/trade-ratio.ts`), never from `lists.ratio`: `toPublicList`, copies, the CSV and the import all do. The `post` they need comes with `findOwnedList`, `findHeldList` and `fetchListWithEntries`. The number is not cleared when a post takes the list: the owner typed it, and it applies again once the list leaves the post. A copy takes the entries' own ratios, never the post's. A new list also takes the number in force; a copy into another list does not, since its rows follow the target.

A want list's `remove_on_receive` (each delivered copy lowers the want count by one) is the owner's own setting, returned only by `list.find`, never on the public list.

`list.edit` on a post-only list keeps its `name` and never generates a profile slug, which `lists_post_only_no_profile_slug` would refuse.

`writeCopyInto` locks the target's `lists` row `FOR NO KEY UPDATE`, the lock Add rule queues on, so two copies, or a copy and Add rule, cannot pass the 20-rule limit or add a row twice. A collection entry has no unique key, so its skip is `withoutHeld`'s, not `onConflictDoNothing`'s.

Import (`list.importPreview`, `list.importEntries`) plans the preview and the save with one planner, `planImport` (`lib/list-import.ts`), so a rule about rows belongs there. On a bound list, a row that names no copy uses up a listed copy of its collection before it takes a free one, or a second import of the same file would add more copies. The dialog saves the token ids the preview chose, for rows with a serial as well: serials repeat and estimates move, so a planner left to choose again could add a copy the preview never showed. The save reads the list's own entries again under `lockList`, for the reason `writeCopyInto` does; the indexer reads stay outside the transaction.

## Sets

A set is a `list_bundle` row (`size`, `price` or `asks`) and the `list_entries` rows whose `bundle_id` names it; only the schema says "bundle". Only a have or sale list bound to a profile holds sets (`canHoldSets`), and a price goes on a sale list's set, a number wanted on a have list's.

`size` is how many objekts the set was made with, and only `writeSets` and `keepSet` write it. No deleting writer knows about sets: whatever makes an entry leave (a removal, the drain, an unlinked profile's cleanup), the set then has fewer members than its `size`. A set never shrinks on its own, since its price or number was for all of it. A set whose entries are all gone is a row no read shows; `writeSets` and `ungroupSets` delete such rows of their list.

The only writers of `bundle_id` are `writeSets`, `keepSet` and `ungroupSets` (`services/list/sets.ts`). `writeSets` also holds the limit of 500 sets a list: it writes the groups that fit and returns how many, so `list.makeSets` rolls back and a copy leaves the rest loose. A copy keeps a set only when the target takes the same copies and every objekt the set was made with is really inserted (`setsCarried`, `lib/list-copy.ts`). Its price goes along from sale to sale only, its number wanted from have to have.

Whether a set is missing an objekt is decided once, by `settleSets` (`lib/list-sets.ts`): a member counts while it is on the list, held by one of the owner's linked addresses and transferable. `fetchListSets` settles over all of a set's members, however few the caller read. Don't test this another way in a reader. `list.listEntries` marks each member that doesn't count with `set.gone`, for the owner's Fix sets. An objekt that left the list has no entry to mark, so `missing` can be more than the marks.

Every set write to an existing list runs under its row lock (`lockList`), taking the list's row before any `list_bundle` or `list_entries` row. The drain takes no list lock and updates the same entries in no shared order, so make, edit, ungroup and keep turn a deadlock into `list_set_changed`; a copy that writes sets does not. `keepSet` asks the indexer which members can be traded before its transaction, then compares the members again under the lock. The writers leave `touchList` to their route, which keeps `sets.ts` free of Redis for a module the worker bundles to import.

## Versions

`list_entries.version` is `original`, `reprint` or null. A hand-added entry has one on a sale list not bound to a profile (what it sells, null when nobody said) and on a want list (the only version wanted, null being Any). A rule's entry has the one its rule wants it in (Want-list rules, below). `holdsVersion` (`schemas/list.ts`) names both kinds of list, `takesVersion` the sale lists alone, and `canBeReprint` (`@repo/lib/reprint`) the collections that have a reprint. A bound list never stores a version: its copies have their own mark in the indexer.

On a sale list a collection has two sides, the `reprint` rows and all the others, and every row of a side has the same price or QYOP and the same note. A null row is on the Original side but is never called Original. The rules are in `@repo/lib/list-version`, which the import preview uses too. Add, import and both forms of Set price write through `services/list/version-asks.ts`. A copy skips what the target already has and carries the rest as it is, and rows older than versions, or priced one by one (`list.updateEntryPrices` without `everyCopy`, which older tabs send), can differ. Such a side becomes one ask the next time one is written to it.

Every writer of a side takes `lockList` before it reads the rows, or two adds at once each keep their own price. No index can hold the rule: several rows of a side are several copies for sale, so a unique key would forbid the second copy, and a check sees one row at a time.

### Wants of one version

- **Match keys** (`@repo/lib/reprint`): a want asks with `wantKey`, the slug alone for Any and `slug#original` or `slug#reprint` for a version. A copy answers with `copyKeys`, the slug and its own version's key. A want fits a copy when the copy's keys hold it. Compare keys, never slugs and versions apart, since that forgets the copy with no version yet.
- **A new copy has no version** for `UNDECIDED_MS` after its mint, because the worker has not marked it: it answers Any only. An entry that names no copy also answers Any only.
- **An exact version beats Any on its own list.** `list.setVersion`, `setCount`, `addToList`, import and copies never leave the two side by side, but an Any rule still adds its rows beside an exact version by hand. So a read of wants takes them through `wantedVersions` or `isCovered` (`lib/exact-wants.ts`), which leave an Any out beside an exact version. Other lists are not affected.
- **The large joins stay on the slug**, as a superset, since their text is tuned for the planner. `fetchExactWants` (`services/list/exact-wants.ts`) then says which of the wants name a version, from the partial index `list_entries_version_idx`, and the ranking reads marks only for collections in its answer. The viewer's have index and a post's cached entries carry every copy's version, since they are kept for wants not known yet.
- **A rule with a version steps back:** it has no entry for a collection the list wants by hand, in any version, or through an Any rule. So an exact version never narrows an Any someone else put there, and no read has to ask who wrote an entry. An Original and an RS rule both keep theirs, which wants both.
- **`dropCovered`** (`services/list/wants.ts`) keeps that true. `addToList`, import, both copies, Turn into objekts and the sync of an Any rule (`addRule`, `updateRule`, the worker's refresh) call it, under `lockList`, after they write. **A new writer of entries by hand on a want list must call it too**, unless the collection is already there by hand. One that forgets makes the list miss matches until the next refresh, never match a wrong version.
- **Set version changes rows in place** (`versionChange`, `lib/want-count.ts`): a new id would count as a new want and alert sellers again.
- Nothing shown to either side says that the other version was left out.
- **Compare has its own rule** (`lib/compare-version.ts`), since either side of it can be a have list. An entry with no version matches either there, also on an unbound sale list; a copy too new to be marked matches only such an entry, or another copy as new.

## Notes

`list_entries.note` is the owner's words on one entry, on a list of any type. Nothing may decide by it: matching, alerts, ranking and offers never read it. A rule's row holds none.

On a sale list it is part of the ask, so only the writers of an ask set it (Versions, above), and `list.setNote` refuses a sale list. On the other types only `list.setNote` and Set version change one that is there; an import sets it on the entries it adds and never on one already listed.

On a want list the note belongs to the tile, one collection in one version, though every row holds it. So whatever adds a row to a tile gives it the tile's oldest note (`lib/want-count.ts`), and `setEntryNote` writes the whole tile, not only the ids sent. The rows of a tile can still differ, after Set version made two tiles one or from before this: the tile shows each, and no writer picks a winner. A row that Set version moves from one version's tile onto the other's takes that tile's note, none included.

A copy of a list carries notes between all types (`buildCopyRows`, `lib/list-copy.ts`). Where several entries become one, or share a want tile or an ask, only a note they all had goes along: "small dent" is about one copy and must not come to describe the others.

## Want count

"Want 3" of a collection is three hand-added `list_entries` rows of it on the want list: same `list_id` and `collection_slug`, same `version`, null `objekt_id` and `rule_id`. No column holds the number, so matching, alerts, Trade tiles, the CSV and `/api/v1` read it as they read any rows. The most is `WANT_COUNT_MAX` (20), over a collection's versions together. A rule's row for the same collection adds nothing to the number, and nothing sets or lowers it.

The arithmetic is in `lib/want-count.ts`. Every write that can change a count holds the list's row lock (`lockList`, `services/list/lock.ts`), so two at once cannot both read the old number: `list.setCount`, `list.setVersion`, `addToList`, Copy into, Turn into objekts, import (`saveImport`), a verified delivery (`removeReceived`) and Remove what I get in trades (`dropReceived`). Removing entries needs no lock, since it deletes every row it names. A write that also locks a trade row takes the trade first.

`list.setCount` takes collections and a target number, never a difference, so sending it twice ends in the same state. A row it adds copies the collection's newest `created_at`: the want is not new, and the want-alert query reads an entry newer than a hide as a reason to alert past that hide (`apps/worker/src/job/want-alerts/pairs.ts`).

`addToList` with `topUp` raises wants to a number instead: each slug is sent as many times as the list should want it, and only the repeats above what the list already holds of that version are added. It counts what is held after an exact version has turned the Any rows, and before it adds, so the same add twice changes nothing. It never lowers a want, keeps the limit of 20 over both versions and adds no Any beside an exact version; `skipped` counts a collection once, when it gained nothing. A want list only. It runs under the same `lockList` as every add. It is not `list.setCount`, which sets an exact number, so would lower a want of 5 to 1, and takes only collections already on the list.

## Want-list rules

A rule's collections are ordinary `list_entries` rows with `rule_id` set, so matching, the feed and alerts read them unchanged. `syncRuleEntries` inserts and deletes, never rebuilds, so entry ids survive and `want_alert_sent` keeps a wanted-again collection from alerting twice. A rule has no size limit; a list holds 20 rules.

A rule wants Any, Original or RS (`list_rule.version`), and `expandRule` says in which version it wants each collection:

- **Original** asks Any of a collection that can't be a reprint, since only its original exists.
- **RS** wants only collections with a copy marked as a reprint. That read (`reprintedSlugs`) takes seconds, so the worker's refresh makes it and keeps it in Redis (`lib/reprinted-slugs.ts`), and the API reads it there (`keptReprintedSlugs`). It makes the read itself only when Redis has none. An empty answer means the marks are being rebuilt: the refresh then leaves RS rules as they are, and the API refuses to save one.
- **Skip ones I own** counts a copy only in the version wanted (`heldInVersion`). A copy with no version yet counts for Any alone.

An entry by hand or an Any rule decides over a rule with a version (Wants of one version, above). Taking that entry off brings nothing back by itself: the next refresh does. A change of a rule's version updates its entries in place.

Every write of a rule or its entries takes `lockList` first, then the rule's row. The indexer is read before the lock.
