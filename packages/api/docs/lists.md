# Lists

Part of `packages/api/AGENTS.md`, which points here.

## Lists

`prepareList` runs outside any transaction: its validation and partner reads use the pool, so a transaction waiting on them would hold a connection.

`bumpPerson` takes `lockTradeLists` alone; every pair writer takes `lockPosts` then `writePosts` (`docs/trade.md`, Trade posts). Any other order deadlocks against them.

A bound have or sale list takes only copies whose `objekt.transferable` is true: every add and copy path runs its held copies through `keepTransferable` (`lib/list-transferable.ts`), and `addToList` counts the rest as `untransferable`, apart from `skipped` (duplicates) and `unowned`. An untransferable entry already there is marked on the list and removed only by its owner; nothing removes it automatically.

`planCopy` checks that the caller owns the target profile before reading its holdings, so `list.copyPreview` cannot read another user's holdings.

`list.addCandidates` (the composer's Add objekts) pages a bound list's holdings through the offer picker's `ownedGroupPage` (`services/offer/picker/shared.ts`), so a change to its paging, order or filters changes Add objekts as well as You give.

A trade ratio is display only: nothing that matches, counts, ranks or alerts reads it. A rule's `ratio` sits beside its definition, never in `ListRuleDef`, so expansion and the worker cannot read it.

A want list's `remove_on_receive` is the owner's own setting, returned only by `list.find`, never on the public list.

`list.edit` on a post-only list keeps its `name` and never generates a profile slug, which `lists_post_only_no_profile_slug` would refuse.

`writeCopyInto` locks the target's `lists` row `FOR NO KEY UPDATE`, the lock Add rule queues on, so two copies, or a copy and Add rule, cannot pass the 20-rule limit or add a row twice. A collection entry has no unique key, so its skip is `withoutHeld`'s, not `onConflictDoNothing`'s.

## Want-list rules

A rule's collections are ordinary `list_entries` rows with `rule_id` set, so matching, the feed and alerts read them unchanged. `syncRuleEntries` inserts and deletes, never rebuilds, so entry ids survive and `want_alert_sent` keeps a wanted-again collection from alerting twice. A rule has no size limit; a list holds 20 rules.
