# Design

## Context

Read on 2026-12-14 at `main` `32c5fad4`. Production was read only, as Measurements says.

**What "transferable" is.** `objekt.transferable` (`packages/db/src/indexer/schema.ts:117`), one boolean per token in the indexer database. The indexer sets it at mint from `isObjektTransferable` at the mint block, applies `batchUpdateObjektTransferability` calls from Cosmo's user operations in order, and reads it again at a re-mint (`apps/indexer/AGENTS.md`, Transferability at mint, Re-mints, User operations). Each change also lands in `transferability_update`. The worker overrides the chain only for gridded objekts, writing Cosmo's `false` when `COSMO_OBJEKT_WRITES` holds `untransferable` (`apps/worker/AGENTS.md`, Transferable guards), and `script/fix-transferability.ts` corrects drift. Two copies of one collection can differ: it is per token, never per collection.

**What a list holds.** `list_entries` (`packages/db/src/schema.ts:168-202`) has `collection_slug` and `objekt_id`. Only a have or sale list can be bound to a profile (`prepareList`, `services/list/create.ts:111`; `planCopy`, `services/list/copy.ts:37`), and only a bound one can be on Trade (`canBeOnTrade`, `schemas/list.ts:20-22`). A bound list holds tokens: every add path inserts `objekt_id` (`services/list/entries.ts:40-87`, `insertTokens`), and on production no bound entry lacks one (Measurements). An unbound list holds collections, with no profile to judge them by. Lists live in the main database and objekts in the indexer database, so no statement can join them.

**Where an untransferable have or sale entry is already left out.**

| Place | Shows it? | Code |
| --- | --- | --- |
| Browse feed, post pages, shared posts, near matches, post counts | No, to anyone | `fetchUntradeable` (`services/trade/feed/entries.ts:101-176`) via `fetchPostEntries`, `counts.ts` |
| For you, person pages, Find and Show my matches | No | `entryVerdict` (`lib/trade-rank.ts:120-138`) over `fetchHoldings` (`matches/holdings.ts:33-58`) |
| Want alerts | No | `collectionVerdict` in `apps/worker/src/lib/want-alert-match.ts:131-136` |
| Offers | Shown in the picker flagged Not transferable; `createOffer` refuses it | `lib/offer-rules.ts:156-165`, `features/offers/pick.ts:50` |
| Composer preview | Counted in "N of these won't show on Trade", with unowned ones | `trade.unshownEntries` (`feed/unshown.ts`), `composer/preview.tsx:549-551, 728-740` |
| List page `/list/<slug>` | Yes, to everyone, unmarked | `buildListEntries` (`services/list/entry-view.ts:36-107`); entries carry `transferable` unless the list hides serials (`:69`) |
| Discord format, list page button | Yes | formats the page's `filtered` objekts (`features/list/list-view.tsx:293`) |
| Discord format, profile and account menu | Yes | `fetchPartialOwnedListCollections` (`entry-view.ts:109-150`) reads tokens with no `transferable` check |
| CSV export | Yes, with a `transferable` column | `lib/list-csv.ts:17, 63` |

**How entries get in.** Every path checks ownership; none checks transferability.

- `list.addToList` (`services/list/entries.ts:40-124`), used by the Add to list dialog (`features/list/add-to-list-dialog.tsx`, every objekt grid's card menu and selection bar, and a list's own entries) and by the composer's Add objekts sheet (`features/trade/composer/add-objekts.tsx`). For a bound list, `collections` expands to every copy the profile holds (`ownedCopiesOf`, `:30-38`), so adding a whole collection takes the gridded copies too; `objekts` and `list` take the named tokens it holds.
- `list.copy` and `list.copyInto` (`services/list/copy.ts:36-99`, `lib/list-copy.ts:24-116`): to a bound list, `tokens` mode keeps the tokens still held and `expand` mode takes every held copy of each collection.
- Want-list rules (`services/list/rules/expand.ts`) fill want lists only. There is no import.

**What removes entries today.** The worker's `drain` deletes a bound list's entry when its token leaves the profile (`apps/worker/src/job/drain.ts:114-140`), and the weekly `cleanupStaleEntries` (Mondays 04:30, `apps/worker/src/index.ts:123`) sweeps every bound entry for the same reason (`drain.ts:185-235`). Neither reads `transferable`.

**"Unobtainable" today.** `apps/web/src/lib/unobtainables.ts` holds 82 hand-kept collection slugs, shown as the Unobtainable badge in the objekt drawer and left out of profile progress. Nothing on the server reads it.

## Measurements

Read-only on production on 2026-12-14. Every session set `PGOPTIONS='-c default_transaction_read_only=on -c statement_timeout=20s'` and checked `current_setting('default_transaction_read_only')` returned `on` first. Bound have and sale entries (369,031) were copied out of the main database by list-id range, their 238,580 distinct tokens looked up in the indexer by primary key in chunks of 20,000 (`EXPLAIN`: index scan on `objekt`'s primary key, memoized `collection`), and joined locally. Scratch scripts are in the gitignored `apps/worker/tmp/`.

**Have and sale lists** (measured):

| | Entries | Lists | Users |
| --- | --- | --- | --- |
| Bound have and sale, all | 369,031 | 2,864 | 1,065 |
| of those, not transferable | 12,603 (3.4%) | 313 | 224 |
| not transferable, list on Trade | 6,277 | 184 | 146 |
| not transferable, have list | 6,323 | 191 | |
| not transferable, sale list | 6,280 | 122 | |
| not transferable, post-only list | 2,076 | | |
| not transferable, list hides serials | 1,095 | 33 | |
| owner is not the list's profile | 4 | 4 | 3 |

- Unbound have and sale lists: 394 lists, 52,815 entries, all collections, none on Trade.
- Per affected list: median 3 untransferable entries, largest 1,446; 21 lists hold nothing else.
- By class: First 11,512, Basic 544, Double 294, Welcome 118, Event 67, Special 67, Zero 1. Welcome is not a never-transferable class: 853 of the 971 listed Welcome tokens are transferable.

**When they closed** (measured, times approximate). Each untransferable token's last `transferability_update` to `false` was compared with its entry's `created_at`. Base heights convert exactly (2-second blocks); Abstract-era heights were interpolated between weekly `vote` samples of height and time, so an entry within about a week of its token's change may be misfiled.

- 8,704 (69%) were already untransferable when added;
- 3,271 (26%) have no update row and so have been untransferable since the earliest record (inferred: minted that way);
- 628 (5%) closed after being added, 368 of them on lists on Trade.

So about 95% were added already untransferable: the add paths cause the problem, not later changes.

**Reopening** (measured). Of the 238,580 listed tokens, 10 have a `false` followed by a later `true` in `transferability_update`, and 1 of them is transferable now. The listed tokens' history holds 5,716 `false` rows and 65 `true` rows.

**Want lists** (measured unless marked). 716,700 entries, 17,383 distinct collections, 455,444 of the entries from rules.

- A collection-wide check for "no transferable copy outside the spin address" (`EXISTS` per collection over `idx_objekt_collection_serial`) timed out at 20 s for artms alone (1,906 collections), so it was sampled: of 400 want entries drawn at random (seed 20261214), 2 point to such a collection, `divine01-hyerin-312z` and `divine01-shion-312z`, both on the hand-kept list.
- The hand-kept list's 82 slugs: 48 have no transferable copy outside the spin address; 34 do, so a collector could still be sent one.
- Want entries on the hand-kept list: 1,401 (0.2%; 977 from rules, 424 by hand), in 253 lists of 173 users, 166 of those lists on Trade.

**Cost of an owner-only read** (measured, for Decision 3). `fetchUntradeable`'s token statement over the largest bound list (15,127 tokens) ran in 5.2 s cold and 0.58 s and 0.43 s warm (`EXPLAIN ANALYZE`, 0.33 ms per primary-key lookup cold).

## Goals / Non-Goals

**Goals:** a bound have or sale list never takes a copy that can't be transferred; such entries already there are visible as such and can be removed in one step by their owner; the Discord format, which advertises what an owner can trade, leaves them out; no migration, no new query on a hot path, nothing deleted without the owner.

**Non-Goals:** want lists (Decision 7); deleting or auto-removing existing entries (Open Questions 1 and 2); unbound and general lists; the CSV export; Trade, For you, alerts and offers.

## Decisions

### 1. Judge by `objekt.transferable` of the entry's token

The rule is the column Trade already reads, per token, for bound lists only. Ownership stays the drain's job: a token the profile no longer holds is removed by `drain`, so this change judges only transferability, and the words on screen name only that. On production 4 entries are held by another address; they are left to the weekly sweep.

Alternative: Trade's full rule (`fetchUntradeable`: held by any linked address and transferable). It needs the owner's linked addresses, it would call a whole list unsendable after the owner unlinks the profile, and a Remove action on that would empty the list. Rejected.

### 2. Adding skips them, through one pure helper

`packages/api/src/lib/list-transferable.ts` exports `keepTransferable<T extends { transferable: boolean }>(copies: T[]): { kept: T[]; untransferable: number }`. Every bound add and copy path runs its held copies through it before inserting:

- `ownedCopiesOf` (`services/list/entries.ts:30`) also selects `objekts.transferable`; so does the token lookup in `addEntries` (`:72-78`) and the one in `planCopy` (`services/list/copy.ts:70-77`).
- `addEntries` for a bound list inserts only `kept` and returns `untransferable` beside `rows`, `skipped` and `unowned`. `unowned` keeps counting what the profile holds no copy of; `skipped` keeps counting duplicates only, so a collection whose held copies are all untransferable is counted in `untransferable`, not in `skipped`. `list.addToList` returns `{ entries, skipped, unowned, untransferable }`.
- `planCopy` passes only `kept` to `buildCopyRows`, so an untransferable copy counts as left out: one entry in `tokens` mode, and in `expand` mode a collection with no transferable copy. `buildCopyRows`, the copy preview's shape and its "Left out" copy are unchanged.

The web's `addedToast` (`features/list/add-to-list-text.ts:41-68`) adds the reason "{count} not transferable" after the unowned one; a result without the field reads as 0.

Alternatives:

- Warn and add anyway. Every list type that holds tokens is a have or sale list, Trade hides the entry, and an offer refuses it; nothing would use it. 95% of today's cases came in this way. Rejected; Open Question 4 if the owner wants a choice.
- A separate "not transferable" count in the copy form. A new field and new text in three languages on a rare path, for what "Left out" already covers. Rejected.

### 3. The mark reads the entry payload, not a new read

`mapOwnedObjekt` already sends `transferable` with every bound entry. A hidden-serial entry (`overrideCollection`, `entry-view.ts:69-71`) gains `transferable` too. `listObjektSchema` is a union whose second member strips unknown keys (`schemas/list.ts:127-130`), so its hidden-serial member is extended with `transferable: z.boolean().optional()`, and `ListObjekt`'s type follows. The boolean names no serial and no token.

The web reads `objekt.transferable === false` through one pure helper, `features/list/untransferable.ts`: `untransferableOf(objekts)` (the entries to mark and remove) and `withoutUntransferable(objekts)` (for the Discord button). A grouped tile (combine duplicates) is marked only when every copy in it is untransferable; the drawer already lists each copy with Transferable yes or no (`objekt/drawer/owned.tsx:136-138`).

`ObjektCard` gains `untransferable?: boolean`, drawn like its `unobtainable` badge (`objekt-card.tsx:237-241`) with the existing "Not transferable" text (`offer_flag_not_transferable`; ko 전송 불가, ja 送付できません). Every viewer sees it.

Alternative: `trade.unshownEntries`. Owner-only, mixes unowned with untransferable, and costs an indexer round trip of up to 5.2 s cold on the largest list (Measurements) where the payload already holds the answer. Rejected.

### 4. One step to remove them: on the list page and in the composer

- **List page.** On a bound list, its owner sees, under the filter bar and while not comparing, "{count} of these can't be transferred, so they can't be traded." (one: "One of these can't be transferred, so it can't be traded.") with a "Remove the ones that can't be transferred" button. The count is over the whole list (the unfiltered entries, fetched for the owner only when an artist is selected), not the filtered view. The dialog stays mounted until it closes and returns focus to the list's title.
- **Composer.** Post-only lists have no list page (`web-lists` List addresses) and hold 2,076 of the entries. Under a have or sale side, when its entries include untransferable ones, the existing "won't show on Trade" note is followed by the same button. The note is unchanged: it also counts unowned entries, which the button does not touch.
- Both open `RemoveFromListDialog` (`features/list/remove-from-list-dialog.tsx`) with exactly those entries. The dialog gains optional `title` and `description` props, here "Remove what can't be transferred?" and "They leave this list and stay in your Cosmo profile."; its default text is unchanged. It calls the existing `list.removeObjektsFromList`, which checks ownership (`findOwnedList`). No new procedure.

Alternative: a filter "Not transferable" in the list's filter bar, then select all and Remove. Three steps for the one case the owner needs, and the list's long-tail filters hold only edition and colour. Rejected.

### 5. The Discord format leaves them out

The Have part advertises what the owner can trade.

- List page: `GenerateDiscordButton` gets `withoutUntransferable(filtered)` on a bound list (`list-view.tsx:293`).
- Profile header and account menu: `fetchPartialOwnedListCollections` adds `eq(objekts.transferable, true)` to its bound-list token read. A collection with one transferable copy among several stays.

The output's text is unchanged and stays English.

### 6. The pickers show them

- Add to list (`add-to-list-preview.tsx:49-61`): a copy chip whose `transferable` is false is disabled, unpressed, struck like an unpicked chip, and named Not transferable to assistive tech, when the target is a bound list. `toSource` (`add-to-list-source.ts`) leaves it out of `tokenIds`; the dialog counts it as not picked.
- Composer Add objekts (`OwnedGrid`, `add-objekts-grids.tsx:29-44`): `TickTile` gets the `untransferable` badge and does not tick for such a copy. The grid only serves bound have and sale lists.

The server's skip (Decision 2) holds whatever a client sends.

### 7. Want lists: left out

The data has no cheap, stable meaning for "can't be obtained":

- A never-transferable class: none. Welcome copies are mostly transferable on chain, and Cosmo's app sends them (`apps/worker/AGENTS.md`, Transferable guards).
- No transferable copy outside the spin address: 0.5% of sampled want entries, both on collections still on the hand-kept list, and new drops pass through this state before copies spread. Checking every collection timed out at 20 s per artist; it would need a per-collection count kept up to date by the indexer.
- The hand-kept `unobtainableSlugs`: web-only, and 34 of its 82 collections still have a transferable copy outside the spin address, so marking a want on it would tell people not to want what someone can still send them.

Trade never matches a want no one can send, so no alert, For you row or offer suggests one. The cost of leaving want lists out is 1,401 entries (0.2%) of clutter on hand-kept slugs. Open Question 5.

### 8. Old and new, in either order

The web serves `/rpc`; worker and indexer are untouched.

| Pages | API | Result |
| --- | --- | --- |
| old | new | adds skip untransferable copies; the old toast shows the right added count without the reason; hidden-serial entries carry a field the old pages ignore |
| new | old | `untransferable` absent reads as 0; hidden-serial entries show no mark until the API is new |

### 9. Cost

No new statement. `ownedCopiesOf`, the two token lookups and `fetchPartialOwnedListCollections` select or filter one more column of rows they already read by index; `buildProfileListEntries` already selects the whole `objekt` row. No hot read is rewritten, so no production timing gate applies.

### 10. Tests

Lint bans database imports in `*.test.ts`. Pure tests:

- `packages/api/src/lib/list-transferable.test.ts`: `keepTransferable` keeps order, counts untransferable, handles an empty input and an all-untransferable input.
- `apps/web/src/features/list/untransferable.test.ts`: `untransferableOf` on owned, hidden-serial (with and without the field) and collection entries; a group mark only when every copy is untransferable; `withoutUntransferable` keeps a collection with one transferable copy.
- `add-to-list-text.test.ts`: the reason appears with its count after unowned and before duplicates, and not at 0 or when absent.
- `add-to-list-source.test.ts`: `toSource` leaves untransferable copies out of `tokenIds` for a bound target.

## Risks / Trade-offs

- [A wrong `transferable` value blocks an add or shows a wrong mark.] → Both recover when the value is corrected; nothing is deleted except by the owner. Auto-removal would turn such an error into lost entries (Open Question 2).
- [12,603 existing entries stay until owners act.] → Trade already hides them; the mark and the one-step removal make them visible. Open Question 1 if the owner wants them gone.
- [A hidden-serial list reveals which of its entries are untransferable.] → A boolean per entry, no serial or token; the same fact Trade acts on.
- [A copy that reopens can't be re-added by itself.] → It can be added again once the indexer reads it as transferable; 10 of 238,580 listed tokens ever reopened.

## Migration Plan

No migration, no backfill, no worker change.

1. `bun run check`, then the local proof (tasks 6.1).
2. Deploy the web (the owner's step).
3. Check (tasks 7.1).
4. Rollback: revert and redeploy the web. Entries added in between are all transferable; nothing to undo.

## Local proof

Run 2026-12-14, about 09:45 to 11:30 UTC, for tasks 6.2, on the uncommitted build in the `unsendable-objekts` worktree (base `32c5fad4`). The local dev server ran from the worktree; `localtest1` owned every list, and `localtest2` and a signed-out isolated browser context were the visitors. Lists were made through the dev server's API, entries through the app or the API. Ids are local ones.

Safety. The dev server's only Postgres peer was `[::1]:5432` and its only Redis peer `[::1]:6379` (`lsof` on its process, before any write and again after a restart); the local-only `@local.invalid` accounts signed in through it. The production indexer was its third peer; the same `INDEXER_DATABASE_URL` opened a session reading `default_transaction_read_only` `on`, and nothing in this change writes to the indexer. S3, mail, analytics and Sentry were overridden to dead values in the process environment. Nothing was written to production; no migration was needed (the local database holds the worktree's newest, `20261205022151_retire_user_offer_rules`, and one later).

Data. `transferable` comes from the production indexer, read only, so no objekt was changed. `localtest1` already had two real addresses linked locally: `0x6021…fe13` (`user_address` 17407216; 90 copies, 45 untransferable, e.g. SoHyun C2 105Z #2490, #2869 transferable and #2491 not) and `0xa027…6b6b` (17407218; 5,742 copies, 1,235 untransferable, tripleS and ARTMS). No `user_address` row was added. Entries that the new code refuses ("existing" ones) were inserted into the local `list_entries` by SQL in `insertTokens`' shape (`list_id`, `objekt_id`, `collection_slug`, then `updated_at = now()` on the list): 11 rows into "utl exist P2" (bound have, 9 entries, 6 untransferable: 3 ARTMS, 3 tripleS) and "utl hidden P2" (hides serials, 1 of 2), and 5 into a post-only have side made by `trade.startSide`.

Results, en at 1440 px unless stated (measured; the evidence lines are in the proof folder's `steps.log`):

1. Chips, three copies with one untransferable, bound have list: #2491 disabled, unpressed, struck, named "#2491, Not transferable"; "Adding 2 of 3 copies"; hint "1 not transferable · Untick a serial to leave that copy out."; clicking #2491 changed nothing; the request sent the two transferable token ids; toast "2 objekts added to list" / "1 not transferable"; the list held #2490 and #2869. Pass.
2. Only an untransferable copy (SoHyun C2 101Z #2602): chip shown disabled, "Adding 0 of 1 copies", hint "1 not transferable" with no untick hint, Add disabled. The same collection sent as `collections` by hand: `untransferable` 1, nothing added. Pass.
3. By collection: from the objekts index, ChaeWon A2 310Z to a bound list of `0xa027…6b6b` sent `collections`; the server added #136 and returned `untransferable` 1; toast "Atom02 ChaeWon 310Z added to list" / "1 not transferable". Pass. The profile page's Combine path with a partial page set (sent as `collections`) was not reached: filtered to one collection the page held every copy, so it took the chips path (#718 refused, "Adding 1 of 2 copies").
4. Hand-sent `list.addToList` as `localtest1`: token 27173939 (#2491) → `entries` [], `untransferable` 1; the same token twice → `untransferable` 2 (each sent id counted, as `tokenAddCounts` documents); with `skipDups` false → 1; the list stayed empty. Pass.
5. Sale list: the same chips and toast; by hand, the token → `untransferable` 1, the collection → `skipped` 1, `untransferable` 1. Want list and unbound have list: no chips, request `collections`, `untransferable` 0, toast with no reason, the only-untransferable collection added as a collection; their pages show no mark and no line. Pass.
6. Copy as new list from "utl exist P2", bound have on the same profile: preview "Carry over: 3 · Left out: 6 (copies)", result and toast the same, the new list held the 3 transferable tokens. Copy into from the composer's Copy from a list…: "Adds 2 · Leaves out 6 · Already there 1 (copies)", result the same. To another profile (expand, API): `list.copy` and `list.copyInto` from an unbound list of SoHyun 105Z and 101Z to `0x6021…fe13` carried 1 and left out 1 (collections), taking #2490 and #2869 only. Pass.
7. List page: the mark on exactly the 6 untransferable tiles for the owner, `localtest2` and a signed-out visitor; hidden serials: the mark on JinSoul A106Z with no serial; Combine: ChaeWon A2 310Z (one of two untransferable) unmarked, Choerry D339Z (both) marked. The owner's line read "6 of these can't be transferred, so they can't be traded." and on the hidden list "One of these can't be transferred, so it can't be traded.", each with "Remove the ones that can't be transferred"; no line for either visitor, none while comparing (`cmp_type=list`), none on a list with no untransferable entry. Pass.
8. Filters: with ARTMS selected (4 tiles), ChaeWon selected (2 tiles), and tripleS plus JiWoo, the line said 6. Remove under the ARTMS filter sent all 6 entry ids, the 3 tripleS ones included. Pass.
9. Remove: title "Remove what can't be transferred?", text "They leave this list and stay in your Cosmo profile."; Cancel sent no request and left 9 entries and the line. Confirm removed entries 4445192, 4445193, 4445194, 4445196, 4445198 and 4445200, leaving 4445195, 4445197 and 4445199 (the three transferable); toast "6 objekts removed from list"; the dialog closed; `document.activeElement` was the `h1#list-title`; the line went away; a selection of KimLip A108Z #4336 and Choerry E338Z #136 became "1 selected", Choerry. Pass.
10. Composer: Add objekts on a bound have side showed "JooBin D2 102Z #351, Not transferable" with the badge, `aria-disabled`, cursor not-allowed; click, Enter and Space left it unticked and Add disabled, and Space left the sheet's `scrollTop` at 3349.5 (a transferable tile ticked and unticked with Space). A want side's grid had no disabled tile and no badge. A hand-sent add of an untransferable token to the side counted 1 and added nothing. On the post-only side (2 untransferable, 1 transferable, 1 held by another profile of the owner, 1 held by another account): the note said 3 won't show, Remove sent exactly the 2 untransferable entry ids, focus went to "Add objekts to Have", and the note then read "One of these won't show on Trade…" with no button. Pass.
11. Discord format for "utl exist P2" from the list page (en, ko, ja), the Lists page dialog (en) and the account menu's Lists submenu (ja): "## Have" then JiWoo C320Z, ChaeWon AA310Z, Choerry E338Z: ChaeWon kept for its one transferable copy, the four all-untransferable collections left out, English in ko and ja. The hidden list's `have` held only ARTMS A2 325Z. Pass.
12. ko and ja (and en), at 1440 and 390 px: the line, button, dialog title and text, chip names and hint, toast reason, tile badge (전송 불가, 送付できません) and the composer's tile name and button read as the table in tasks 6.1 says; no text overflowed or was clipped (no element past the viewport, no element whose `scrollWidth` exceeded its width, screenshots checked). The console showed no hydration warning or error on the list pages, the profile page and the composer in any locale. Pass, with one note: the dev server's overflow guard logged `[overflow]` five times for the profile page at 390 px, its tab bar's scroll area (`scrollWidth` 352 > 339); that bar is outside this change.

Not proved locally: production-scale data (12,603 existing entries, the largest list of 1,446), the deploy checks in tasks 7.1, old and new pages against old and new API (Decision 8), and the profile page's Combine add sent as `collections` from a partially loaded profile. The local rows were left in place. A cleanup draft (not run), the step log, the scripts and the screenshots are in the git-excluded folder `.claude/worktrees/prototypes/untransferable-local/`.

## Open Questions

1. **Delete the 12,603 existing entries once?** Recommendation: no. The owner can't see which entries vanished from 224 users' lists, sale entries lose their prices and notes, and Trade already hides them. If the owner wants it: a worker script in `apps/worker/src/script/` with a dry-run count and `--apply`, run once after the deploy with the owner's approval; the mark and Remove still cover later closures.
2. **Remove an entry automatically when its objekt stops being transferable?** This is the owner's "just filter them out" applied to the data, and it fits the promise that bound lists "auto-remove on transfer". It is cheap: the weekly `cleanupStaleListEntries` (`drain.ts:185-235`) already reads every bound token's owner from the indexer, and would read `transferable` too; its first run would remove the 12,603 entries. Recommendation: no, for now. It deletes without telling the owner, and it turns any wrong `transferable` write (re-mints, held transfers and corrections have all moved this column in December) into permanent loss. With this change only 5% of cases arise after the add. If the owner picks it: Decisions 3 and 4 shrink to the composer and list marks for the week between sweeps, and the cleanup log's `info` line gains a count.
3. **Hide untransferable entries from visitors instead of marking them?** Recommendation: mark. A visitor sees why an objekt they want is not offered, and the list row's count still matches what they see. If the owner picks hide: `list-view.tsx` drops them for non-owners, and the row count and previews then disagree with the page.
4. **Let the owner add an untransferable copy on purpose?** Recommendation: no (Decision 2). If yes: the server keeps adding them, the pickers keep the mark but allow the pick, and the toast says how many added can't be transferred.
5. **Mark want entries on the hand-kept unobtainable list?** Recommendation: not yet (Decision 7). If the owner wants it, first prune `unobtainables.ts` to collections with no transferable copy outside the spin address (48 of 82 today), then pass `unobtainable` to the list page's tiles on want lists, web only.
