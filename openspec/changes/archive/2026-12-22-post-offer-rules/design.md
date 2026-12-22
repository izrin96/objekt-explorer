# Design

## Context

The motivation is in proposal.md. Today's code is described in `packages/api/docs/trade.md` (Trade posts), `packages/db/AGENTS.md` (Trade posts; Post-only lists and post numbers), `packages/api/docs/lists.md` and `packages/api/docs/offers.md` (The recipient's offer rules). Line numbers below were checked against the tree on 2026-12-02 (`9013430b`). The offer services, the planner (`lib/trade-post-rows.ts`), the account services and the offer builder have not changed since this change was first written against `4fc20800`; the post writers, the feed and the composer have.

Origin: this was phase 1 of `openspec/changes/trade-rework/`, written 2026-11-23 and lifted out on 2026-11-25 to ship alone. That change stays on hold, untouched. Nothing here depends on it. `trade-entries` deploys A and B shipped since (live on production 2026-12-02); this document is written against them.

**Posts today.** A post is a `trade_post` row (`packages/db/src/schema.ts:268-306`): `lead_list_id` (a have, sale or want list), at most one `want_list_id`, per-side Trade state and bumps, Open to (`match_have`, `match_sale`, `takes_swaps`), and `number`, the owner's running post number shown as `#P-001`, set on every insert by trigger `trade_post_number_fill` from the counter table `trade_post_number`. `planPostChange` (`packages/api/src/lib/trade-post-rows.ts:481`) plans every write and `rowStateOf` (`:405-472`) gives each row its state from the write's `SideIntent`s (`:291-299`). `writePosts` (`services/list/shared.ts:220-263`) writes the plan: `writeStates` (`:149-174`) as one `UPDATE … FROM unnest(…)`, inserts (`:252-260`) spreading each row's `state`. `lockPosts` (`:91-131`) takes `lockTradeLists` (`:56-74`), then reads the person's lists and rows in a statement of its own (`:93-113`, `FROM lists LEFT JOIN trade_post`). Five writers call `writePosts`: `savePost` (`services/trade/post.ts:73`), `takeDownPost` (`:155`), `deletePost` (`:190`), `writeList` (`services/list/create.ts:227`) and `deleteList` (`services/list/edit.ts:149`).

**Posts made in the composer (`trade-entries` deploy B).** A new post's sides are post-only lists (`lists.post_only`), kept off every list listing:

- `trade.startSide` (`services/trade/side.ts:22-65`) makes one side's post-only list at its first edit, through `writeList`, off Trade with no partner, so the planner writes no row.
- A **draft** is the owner's post-only lists in no row that share one `created_at`; `trade.myDrafts` (`services/trade/feed/drafts.ts:11-60`, grouped by `notPostedOf`, `lib/trade-drafts.ts:116`) lists drafts and new posts taken off Trade under Your posts' Not on Trade, with Continue or Post again.
- `trade.savePost` (`services/trade/post.ts:36-144`) takes an optional `description` (`savePostInputSchema`, `schemas/trade.ts:327-339`) and makes one `writePosts` call (`:73-87`): the plan's `on` and `off` sides, and the post-only lists the plan drops as `removed`, so a dropped side never gets a row (and a number) of its own; it then names the row's post-only lists by the label and deletes the dropped ones. A draft's first Post inserts its row; Edit post and Post again keep the row (and its number).
- `trade.deletePost` (`:169-196`) removes every list of a post-only row, or a draft's item, through `writePosts({ removed })` and a list delete.
- `list.copyInto` (`services/list/copy.ts:142-192`, called from `routers/list-crud.ts:105`) adds a list's entries and rules into a side's list. It writes no `trade_post` row.
- A side dropped from a draft (a kind change, Also swap off) goes at once through `list.delete` (`deleteList`); on Edit post, Save drops it through `savePost`'s `removed`.

The composer page (`apps/web/src/features/trade/composer/page.tsx`) holds the post-level choices in page state and sends them with Post: kind, Also pay, Also swap, and the description, which it sends only when the owner typed in it (`typed`, `:86-92`, sent at `:278-288`), so an untouched field keeps the stored text. Each side's list settings (`composer/side-settings.tsx`: profile, currency, Hide serials, Remove on receive) save to the side's list at once once it is started. The preview (`composer/preview.tsx`, `ComposerPreview` `:81`, `UnstartedSide` `:286`, `PickedSide` `:388`) draws the sides `previewSides` returns (`composer/preview-sides.ts`): Has and Wants for Swap, Selling (and Wants with Also swap) for Sell, Wants for Buy. The new composer has no list dropdown: an existing post opens on its own lists, and a side's list is the post's own, so the composer can no longer pair a list that leads another post. A merge through `savePost` still happens: from a composer tab opened before `trade-entries` deploy B, a direct `/rpc` call, or an edit that picks a shelf list leading its own off-Trade row (Decision 3).

**The offer rules today** live on `user` (`packages/db/src/auth-schema.ts:24-25`): `only_wanted_offers` and `allow_collection_asks`, both `NOT NULL DEFAULT false`. `multi_post_asks` was dropped on 2026-11-25 (`20261124163756_drop_multi_post_asks`, commit `a94545ec`). The two columns are:

- read by `offerRulesOf` (`services/offer/core.ts:409-418`), which `createOffer`'s first batch runs (`services/offer/index.ts:133-148`; `rules.onlyWantedOffers` at `:179-194`, `rules.allowCollectionAsks` into `placeAsks` at `:161-168`), and which `offer.candidates` runs for side `theirs-collection` (`picker/index.ts:80-88`) and in `partnerRulesOf` (`:117-129`);
- read in raw SQL by `fetchOffers`, the offer view's hydrate (`services/offer/view.ts:87`, `JOIN "user" ru` at `:117`), for the decline nudge;
- put on the Better Auth session through `additionalFields` (`services/account/auth.ts:159-172`), which Account › Trade reads (`apps/web/src/features/account/sections/trade.tsx`);
- written by `user.setOfferRules` and `user.updateAccount` (`services/account/user.ts:34-61`), each one `UPDATE "user"` outside a transaction;
- read by every whole-row `select().from(user)`, since Drizzle names every column of `auth-schema.ts`: `loadIdentities` (`services/account/identities.ts:19`), which the worker reaches through `partyNames` (`services/offer/notes.ts:97`) in the `trade-verifier/*` jobs, and, web only, `feed/posts.ts:112`, `feed/post-cards.ts:173` and `moderation/core.ts:103`.

### Production counts (read-only, 2026-12-02)

Read on 2026-12-02 at about 04:50 UTC, plain `SELECT`s in a read-only transaction. The 2026-11-23 figures they replace: 87 rule users (81 posters, 269 rows), 19 with collection asks (4 with no have or sale post on Trade), and 1,455 of 1,760 accepted on-post offers with gives (83%) holding an off-Want give.

Offer rules:

- `only_wanted_offers` is on for 96 users, 89 of them posters, across 324 rows (286 with a side on Trade). 7 of the 96 have no row.
- `allow_collection_asks` is on for 27 users, 20 of them posters. 9 of the 27 have no have or sale post on Trade, the one case where the switch acts.
- No list sits in two rows (0), which Decision 4 relies on.
- `trade_post` holds 2,103 rows (1,814 with a side on Trade) of 825 owners. Only 2 lists are post-only: one leads a posted row, one is a draft.

Offers taken on posts, the 30 days to 2026-12-02 (the basis for the item and its default):

- 2,713 accepted offers sat on a post owned by their recipient (`offer.post_id` set, the row's `user_id` the `to_user_id`), accepted by 378 owners. 2,486 of them had gives, accepted by 347 owners.
- Read against each row's want list as it is today, 2,135 of the 2,486 (86%) held at least one give whose collection is not on it, 364 of them on posts with no want list; 335 of the 347 owners accepted one. 870 of the 5,163 gives are on the post's want list. Counting a Buy post's lead as its want list: 2,126 (86%), 290 on posts with no want list.
- **That reading overstates.** A collection a trade delivers leaves the receiver's want list afterwards, through `remove_on_receive` (`removeReceived`, `services/list/received.ts`) or the trade page's take-off, so a give that was on the Want at accept reads as off it now. The rule users show it: their gives were held to the post's Want when sent, yet 510 of their 581 accepted offers with gives (88%) read as off-Want. On want lists with `remove_on_receive` on, 882 of 966 non-rule offers read as off-Want, and 17 once delivered collections are counted as wanted.
- **The reading that holds:** only gives no verified leg has delivered yet still meet the want list as it was. Of the 58 such accepted offers to users without the rule (44 owners), 42 (72%, from 31 owners) held a give off the post's Want, 14 of them on posts with no want list; 91 of their 141 gives were off it. The sample is small and leans to trades still in progress, but it keeps the 2026-11-23 conclusion: most offers owners take give something off the post's Want, so posts start open. For the 16 such offers to rule users, 6 held an off-Want give (3 on posts with no want list): switches turned on after the offer, and counters keeping what the owner asked for, which every case exempts.

Task 1.1 reads them again just before deploy A, by the same definitions, and the deploy gates compare against that read.

## Goals / Non-Goals

**Goals:** the offer rule lives on each post as the Want item "Open to other offers"; every ask comes from a post; Account › Trade goes; the `user` columns leave in expand, deploy, contract order, each deploy with a stated rollback floor.

**Non-goals:** anything else from `trade-rework`; one open offer per post (Open Question 7); a per-post version of "Let people ask for anything I hold" (Open Question 8, answered: removed); deleting data; storing the item on a draft (Decision 3a).

## Decisions

### 1. The column

`trade_post.open_to_offers boolean NOT NULL DEFAULT true`, with a one-line doc comment: the post takes any give; false holds gives to its want side. It stores the Want item "Open to other offers" (owner, 2026-11-23, replacing the switch "Only take offers that give what's on Want"), so its name follows the item. A post with it true is **open**, and one with it false is **closed**. It is not the Want side's Open to (`match_have`, `match_sale`), which says what kind of trade the want side takes. It is the inverse of the user column, so every statement that reads both writes the inverse out (`NOT u.only_wanted_offers`). It sits on the row, and `rowStateOf` carries it (Decision 3).

It sits on the row, not on a post-only list, though `trade-entries` keeps a new post's other settings on its lists: an existing post has shelf lists, and a list setting would follow the list into another post, where the item belongs to the post. `whole-post-ratio` puts its columns on the row for the same reason.

### 2. Three deploys

The migrate runs while the old build is live. That build creates rows and toggles the user switch after the backfill, so the house pattern of `trade_post_state` and `trade_post_state_reconcile` applies:

- **A:** migration `trade_post_open_to_offers` adds the column and backfills it: `UPDATE trade_post p SET open_to_offers = false FROM "user" u WHERE u.id = p.user_id AND u.only_wanted_offers` (324 rows of 89 posters on 2026-12-02). Every other row stays open, so nothing changes for anyone on deploy. It takes `trade_post` ACCESS EXCLUSIVE for the `ADD COLUMN` (a constant default, so no rewrite) and the backfill, under a 3 s `lock_timeout`; it locks no `lists`, so the lists-first order of `post_only_lists` does not apply. The `trade_post_number_fill` trigger is untouched. Web A dual-writes:
  - `user.setOfferRules({ onlyWantedOffers })`, and `user.updateAccount` given the same key, write the user column and `open_to_offers = NOT onlyWantedOffers` on every row of the user's, in one transaction, in the order Decision 7 gives;
  - `writePosts`' inserts take the inverse of the user's flag, which `lockPosts`' fresh read reads (task 2.3 says how it reaches a person with no list yet). A draft's first Post is such an insert, so a rule user's new post is closed in A;
  - all reads stay on the user column. No visible change.
- **B:** migration `trade_post_open_to_offers_reconcile` sets every row to the inverse of its user's flag (`WHERE p.open_to_offers IS DISTINCT FROM (NOT u.only_wanted_offers)`), under `LOCK TABLE lists IN EXCLUSIVE MODE` with a 3 s `lock_timeout`, so no post writer (all of them take `lockTradeLists` first) inserts a row mid-statement. While A is live, every row already holds that inverse, so it changes only rows the old build wrote in A's migrate window. Then comes `retire_user_offer_rules`, written once no code reads the two columns: generated so the snapshot drops `user.only_wanted_offers` and `allow_collection_asks`, with its SQL replaced by a no-op (`20261024135516_retire_privacy_columns`). Web B:
  - reads the row everywhere;
  - drops both fields from Better Auth's `additionalFields` (`services/account/auth.ts`) and from `auth-schema.ts`; `NOT NULL DEFAULT false` keeps Better Auth's user insert working;
  - ships every spec in this change.
- **C:** a custom migration `drop_user_offer_rules`: `DROP COLUMN IF EXISTS` for `only_wanted_offers` and `allow_collection_asks` on `"user"`, with `lock_timeout` 3 s, in a migrate run of its own: `DROP COLUMN` takes `"user"` ACCESS EXCLUSIVE, which every signed-in request queues behind, and it must not share a transaction with a later migration (as `drop_multi_post_asks` ran). It runs once web B and a worker rebuilt from B are both live, as `drop_contract_columns` waited for both (`packages/db/AGENTS.md`). The worker reads the columns today through `loadIdentities` (Context), so a worker built before B fails each `partyNames` call once they are gone. The worker is not built in CI, so the owner rebuilds it on the VPS with deploy B.

**Drizzle 1.0.0-rc.6** (since `fe4ae2a2`) keeps what these migrations rely on, checked in `drizzle-orm/up-migrations/pg-program.js` and `migrator.utils.js`: every migration folder whose name is not recorded runs, in folder order, all pending ones in one atomic batch (`runner.atomically`), so B's reconcile and retire share one transaction and C needs a run of its own; a migration written after a column left `schema.ts` still needs `drizzle-kit generate --custom`. New snapshots are version 10 (rc.6 refuses to generate from version 9, and `fe4ae2a2` converted all 127). The last migration is `20261124170215_post_only_lists`, and production records 127 (2026-12-02).

The alternative, one deploy with a measured window, was rejected. Rows created in the window by rule users can be found by `created_at`, but a user who turned the switch off in the window cannot be told apart.

### 3. Which row keeps the item (`rowStateOf`)

The item belongs to the row's identity, not to a list. A post's lead can change while it stays one post (Swap to Buy re-leads the row to its want list; deleting a paired lead does the same), so the value is the row's.

- **The value a save sends rides on the lead's intent.** `SideIntent` gains `openToOffers?: boolean`, read only from the intent of the list that leads a row after the write. `savePost` puts the input's `openToOffers`, when sent, on `plan.lead`'s intent (its entry among `plan.on`, `post.ts:79-84`). That one carrier names the post being saved for every save: Edit post (the row keeps its id, maybe under a new lead), Post again (the off-Trade row its lists still hold), and a draft's first Post (the row the planner inserts). `whole-post-ratio` carries its `listed` setting on the lead's intent the same way.
- **Otherwise a surviving row keeps its own value.** That covers Edit post's re-lead, Take off Trade and Post again (the row stays), a lead dropped on Edit post (`savePost` passes it as `removed`; the row survives under its want list, number and value kept, as `trade-entries`' local proof saw), `deleteList` re-leading a row to its want list, and every row the write does not name.
- **A merge's surviving row**, when its lead's intent sends no `openToOffers`, is closed when a row the write deletes was closed: a merge never loosens a rule its owner set. `planPostRows` already names each row and the row that survives it as a `moves` entry (`from` → `to`, `movesOf`, `trade-post-rows.ts:175-205`); the state step reads only the entries whose `from` row the plan deletes. A `from` row that survives (a takeover, where the old row loses its lead to the row that takes it) is no merge: both rows keep their own values. A tab from before `trade-entries` deploy B or a direct call can reach a merge, and so can the current composer when it picks a shelf list that leads its own off-Trade row; such a save sends no value unless the owner changed the item.
- **A row the planner inserts for a list that leaves another row** takes that row's value, found as `rowStateOf`'s `sideBefore` (`:412-422`) finds a side: a split's freed want list (Unpair, still offered for an existing post), or a displaced lead's parked row (a shelf list dropped from an existing post goes off Trade in a row of its own).
- **Any other inserted row** takes a `defaultOpenToOffers` input to `planPostChange`: true in web B; in web A the inverse of the user's flag, which `lockPosts` reads. A draft's first Post that sends no value is such an insert.
- **Lists `removed` get no row**, so no value: `deletePost` deletes the row with its lists, and a post-only list `savePost` drops leaves its row without one of its own.
- The model test (`trade-post-rows.model.test.ts`) asserts these rules on every random write.

`writeList` (`services/list/create.ts:156`) passes no value. `trade.startSide` reaches it with the side off Trade and no partner, so the planner inserts no row and the default never applies; a list created with Show on Trade from the list form gets a row, which starts open in B. `list.copyInto` writes no row and leaves the item alone, though copying rules into a closed post's want list widens what it takes.

### 3a. A draft's item lives in the composer until Post

A draft is post-only lists in no row (Context), so it has nowhere to store the item.

| Option | Cost |
| --- | --- |
| **Composer state, sent with Post** | a draft left before Post forgets a removed item: Continue shows "Open to other offers" again |
| A `lists` column on the draft's post-only lists, copied to the row at Post | a migration on `lists`, a second place for one value, and a setting the rework removes with post-only lists |
| A `trade_post` row per draft | `trade-entries` Open Question 5 put drafts in no row; a row takes a post number |

Chosen: composer state, as the description is (`trade-entries` decision 6c). The composer seeds the item and sends `openToOffers` with Post or Save only when the owner changed it, so an untouched item never overwrites a value changed elsewhere (the decline nudge, another tab):

- New post and Continue of a draft seed it held (open), and a draft's first Post without a change inserts the row through `defaultOpenToOffers`.
- Edit post and Post again seed it from the row the post's lead sits in: the viewer's own lists (`fetchOwnedLists`, `services/list/read.ts:192-237`, the read behind `user.currentUser` and `usePlanLists`) gain `openToOffers`, the value of the row the list leads or wants in (null in none), read through the `postLed` and `postWanted` relations the read already loads (`pairWith`, `:87-90`), so no statement is added.
- Removing or adding the item counts as a change for leaving (`picksChanged`, `composer/link.ts:94`), so leaving asks first. A draft's lists stay, so the only thing lost by leaving is the item.

`trade.startSide`, `trade.deletePost`, the drop-side path and `list.copyInto` neither read nor write the item (Decision 3).

### 3b. Where the item sits

The item is a post-level choice saved with Post, like Also pay and the description, not a list setting. `composer/side-settings.tsx` holds list settings that save to a started side's list at once, so the item stays out of it, and out of the settings column's options.

- **In the composer, on the preview's Wants** (`composer/preview.tsx`): the preview is the post as Trade will show it, and the post block shows the item on its Want. The Wants side shows the item with Remove, unstarted (`UnstartedSide`) or started (`PickedSide`); once removed, the line for a closed post (with or without a want list) and Add "Open to other offers". A post kind with no Wants side (Sell without Also open to swaps) gets a Wants box in the preview holding only the item, as the post block shows one. A Wants side not started yet counts as no want list: the line says the post takes only a top-up until Wants holds something.
- **On the post block** (Trade rows, the person and post pages): as Open Question 6 answered, unchanged (`web-trade-browse` Offer rule shown on a post).
- **In Your posts** (`web-trade-browse` Offer rule in Your posts): each closed post's row (`my-posts.tsx`, `MyPostRow`, its `details` line) says "Takes only what's on Want", or "Takes no objekts in offers, only a top-up" with no want list, and an open one says nothing, since open is the default and the post block shows the item. A new post taken off Trade, under Not on Trade (`NotPostedRow`), says the same from its row: `trade.myDrafts` gains `openToOffers` from the row it already joins (`tp`, `drafts.ts:39`), null for a draft. A draft says nothing.

### 4. Which rule holds an offer (`givesRuleOf`)

The order of cases follows the `web-trade-offers` delta, Recipients who take only what they want. `givesRuleOf` (`lib/offer-recipient-rules.ts:255-276`) returns `check` as `{ post, row? }`, `{ want }` or `"every"` (case 4). `resolvePostRow` (`core.ts:455-477`) can't carry the item: it reads only `input.postId`'s row, and `check` has no `row` in three cases: an old tab that sends the `post` slug, an offer that names no post (`onPost ??= chosen` in `placeAsks`, `:222`), and a request naming a Buy post that also asks from a have post.

- **One read of the partner's rows.** `createOffer`'s first batch reads `(id, lead_list_id, want_list_id, lead_on_trade, want_on_trade, open_to_offers)` for every `trade_post` row the partner owns, in one statement (on `trade_post_user_id_idx`). It takes `offerRulesOf`'s place in the batch, so the batch keeps its ten entries.
- **Decided in memory.** No list sits in two rows (0 on production on 2026-12-02, and `planPost` refuses one), so the row holding the offer is the one whose `lead_list_id` or `want_list_id` is `check.post` or `check.want` (by id when `check.row` is set):
  - cases 1 to 3: an open row sets no rule; a closed row holds gives to its want list, the row's `want_list_id`, or its lead when the lead is a want list (a Buy post);
  - case 4 (`"every"`): the want lists of the closed rows with their want side on Trade (`want_on_trade`, or `lead_on_trade` for a Buy post); with every row open, no rule;
  - `partnerRules.wantedOnly`: some row on Trade (either side) is closed.
- **Exemptions:** `counteredAsks` and the kept items stay exempt.
- **Reads only while a rule holds.** With the holding row open, or no closed row in case 4, no want list is read, as today a recipient with the switch off skips that read. Otherwise the existing second batch (`counteredAsks` beside the want read, `index.ts:182-189`) runs: `wantListWantedAmong` (`picker/shared.ts:196`) for the one want list the rows named (the row read already found it, so `postWantedAmong`'s own lookup, `:177-193`, is not needed), or `wantedOn` (`:204-219`, two statements in sequence, as today) over the closed rows' want lists for case 4. A null from the want read keeps today's two meanings: held by one post (cases 1 to 3) it means no objekts (`?? new Set()`); in case 4 it means any give.
- **Rules count as their expansion.** A want list's rules are entries (`list_entries.rule_id`), so a closed post whose Want holds only a set rule takes exactly the collections that rule expands to, which is the "one post per set" use in proposal.md. A rule with Skip owned on (the default, `schemas/list-rule.ts:30`) leaves out collections the owner already holds, so such a post refuses a give of a set collection the owner has; the rule form already says so.
- A post-only side is an ordinary want list to all of this: nothing here reads `post_only`.

The pure rule stays in `lib/offer-recipient-rules.ts`: a new `wantRuleOf(check, rows)` returns the want list ids gives are held to, `"none"` for a closed post without a want list, or null for no rule. `unwantedGives` (`:30-37`) keeps returning nothing for `wanted === null`, which now means "no closed post holds the offer".

### 5. Collection asks removed

Open Question 8, answered (a) on 2026-12-02: "Let people ask for anything I hold" goes, and every ask comes from a post.

- **Removed:** the no-lists branch of `createOffer` (`collectionAddrs` at `index.ts:195`, its `refusedCollectionAsks` call at `:206-218`, and its cases in `checkItems`' `holders` and `getScope` at `:241-252`), `closedCollectionAsks` (`offer-recipient-rules.ts:99-105`), `placeAsks`' `allowCollectionAsks` input, and `collectionAddresses` (`core.ts:400-407`) once nothing reads it. With the `theirs-collection` side answered empty, `theirCollectionPage` (`picker/theirs.ts:409-470`) and the two helpers only it calls, `keptObjekts` and `keptCollections`, go too.
- **Off-list asks:** `placeAsks` (`:132-226`) refuses any ask that matches no entry and is not kept as `not_listed`, a code open tabs already know: its `hasLists` guard on that refusal (`:154`) goes. `checkItems` is unchanged.
- **Kept:** `refusedCollectionAsks` on `byCollection` asks (a token reached only through a collection entry on a list, `index.ts:196-205`), with `collectionAskAllowed` (`lib/offer-rules.ts:583`), `services/offer/collection.ts` and their tests. It checks that the token is of the asked collection and held at one of the partner's linked addresses, now passed `[...partnerAddresses]`: `linkedAddresses` already read them in the first batch, as a `Set`, so its declaration (`index.ts:234`) moves above this check and the extra `collectionAddresses` read goes. `checkItems`' `holders` would also refuse such a token, but as `not_owned`; keeping the check keeps such a request refused as unlisted, as it is today.
- **Kept for open tabs:** `offer.candidates` still accepts side `theirs-collection` and answers `candidatesPage({ listed: false })`, an empty page, without reading the partner's rules.
- **Web:** "Add from {name}'s collection" and its picker go: the collection texts of `get-source.ts` and its test, `theirCollectionOptions` (`features/offers/queries.ts:110`), and the collection branch of `offer-picker.tsx` (`:181`) and of `offer-picker-grids.tsx` (`:369`). The no-lists state stays: `GetSource`'s `"collection"` value also marks a partner with no have or sale list, which `form.tsx` reads for the closed You get and `offer_rule_asks_closed` (`:340`, `:438`), so it is renamed, not removed.
- `partnerRules.asksClosed` becomes "no have or sale post on Trade".

### 6. Builder

- `offer.candidates`' whole theirs page puts `openToOffers` on each `posts[]` entry. Those entries come from `postChoices` (`picker/theirs.ts:263-305`, one statement, through `partnerListChoices`), so the column joins that select and `PartnerPost` (`schemas/offer.ts:313`). `giveRule` (`builder/post-choice.ts:230`) reads the chosen post's: a closed post locks "Only what they want" on, as the old switch did.
- `partnerRules.wantedOnly` keeps its name (open tabs read it) and means case 4: some row on Trade is closed. A tab from before B reads it as today's global switch, and the server stays the judge.
- `partnerRules.wantsOnTrade` keeps its name and means case 4's set: the want lists of the partner's closed rows, on Trade, hold an entry. Today it is `wantedAmong(partnerId, [])` over every want list on Trade.
- The mine picker gains a `wantedOnly` scope (optional, default false). With `matchOnly`, no `wantList` and `wantedOnly`, `mineCandidates` (`picker/mine.ts:96`) keeps to case 4's set; today `matchOnly` alone reads `wantSlugsOf(partnerId, true)` (`:113`), every want list on Trade. `giveRule`'s `"all"` sends it, so "Counter asking for nothing new" shows only the want lists of closed posts. A tab from before B sends no scope and sees every want list on Trade; the server judges at Send.
- **The "Not on their Want" mark.** The builder learns which give picks are on the offer's Want through a read the mine side already serves: `objektIds` (the give picks, as `myObjektsOptions` sends for a counter's flags) with `wantList` (the post's want list) returns only the picks whose collection is on it (`giveNarrowing` narrows the slugs, and `objektIds` skips the list-first section). It runs when the picks or Offer on change, and never on a post without a want list, where every give is off it. In case 4 with a rule, the same read takes `matchOnly` and `wantedOnly` in place of `wantList`. Each give the read leaves out carries "Not on their Want":
  - on an open post, a warning: the offer can still be sent, and the server takes it;
  - on a closed post, or in case 4 with a rule, a refusal: Send is disabled until the give is removed or Offer on changes, as the server refuses it `not_wanted`. The locked "Only what they want" and its filtered picker stay, so a refusal meets only gives picked before Offer on changed, added as matches, or taken off the want list since;
  - in case 4 with every post open, no mark;
  - a give the recipient asked for in the countered offer, never: every case exempts it (`counteredAsks`), so the builder leaves it out of the marks.

  `createOffer` still reads no want list while the holding post is open: the mark is the builder's read, never the server's check.
- The offer view's `suggestWantedOnly` keeps its name and answers per post: true when the declined offer's `post_id` is the viewer's row, that row is open, and it has a want side on Trade with an entry. The hydrate already joins that row (`LEFT JOIN trade_post op`, `view.ts:114`), so the test moves onto it and `JOIN "user" ru` goes.
- The nudge must name the post and save it by id, and the view carries neither today: `post` is `{ slug, name }` (`schemas/offer.ts:380`), and the hydrate selects no `o.post_id`. The hydrate selects it, and `post` gains an optional `id`, the row, null once the row is gone (a post deleted with `trade.deletePost` included). The nudge names `post.name` (a new post's label, `#P-004`) and calls `trade.setOpenToOffers({ postId: post.id, openToOffers: false })`.

### 7. Inputs and outputs

| Surface | Change | Open tab after B |
| --- | --- | --- |
| `user.setOfferRules` (`/rpc`) | `onlyWantedOffers` sets `open_to_offers` to its inverse on every row of the caller's; `allowCollectionAsks` and `multiPostAsks` are stripped | validates; the old Account page and nudge still work |
| `trade.savePost` (`/rpc`) | new optional `openToOffers` (`savePostInputSchema`, `schemas/trade.ts:327`, beside `description`), put on the lead's intent (Decision 3); when absent, the row keeps its value, and a new row is open | validates; Edit post keeps the item |
| `user.updateAccount` (`/rpc`) | its input extends `offerRulesInputSchema` (`schemas/user.ts:54-65`), so it takes both keys too. A: `onlyWantedOffers` goes through `setOfferRules`' path (user and every row); B: every row only, and `allowCollectionAsks` leaves the schema | validates; a General page from before `fd055574` (2026-11-16) still sets every row |
| `trade.setOpenToOffers` (`/rpc`, new, `authed`) | `{ postId, openToOffers }`; `UPDATE trade_post … WHERE id = $1 AND user_id = $2`; NOT_FOUND for another user's row; rate-limited by `limitPostWrites` (`routers/trade.ts:85`), as `savePost` | — |
| `offer.candidates` (`/rpc`) | `posts[].openToOffers` added; `theirs-collection` returns an empty page; `partnerRules.asksClosed` is true whenever the partner has no have or sale post; `wantedOnly` and `wantsOnTrade` read the closed rows (case 4); the mine side takes `wantedOnly` | the collection picker shows empty. An old builder reads `wantedOnly` as a global lock: on an open post it locks "Only what they want" on and its picker hides valid gives until reload. It shows no "Not on their Want" mark. The server still takes the gives |
| `offer.create` (`/rpc`) | asks outside a post refused `not_listed` | the refusal shows through `refusalText` |
| offer views (`offer.views` and the chat and offer reads that build them) | `post` gains optional `id`; `suggestWantedOnly` is per post | an old card ignores `id`; its nudge saves through `setOfferRules`, which closes every post (Open Question 3) |
| `trade.people` / `GET /api/v1/trade/people`, `trade.myPosts` | `posts[].openToOffers` added | additive |
| `trade.myDrafts` (`/rpc`) | each item gains `openToOffers`: the row's for a new post taken off Trade, null for a draft | additive |
| `user.currentUser` (`/rpc`) own lists | each gains `openToOffers`, the value of the row the list sits in, null in none (Decision 3a) | additive; an old composer ignores it |
| Better Auth session `user`, and `user.currentUser` (`/rpc`, which returns it) | `onlyWantedOffers` and `allowCollectionAsks` are removed | the old Account page falls back to `RULE_DEFAULTS` |

`trade.startSide`, `trade.deletePost` and `list.copyInto` keep their inputs and outputs.

`user.updateAccount` routes rather than drops the two keys: `web-account` No offer rules on the account accepts a save from any tab opened before this change, and the old General page is one, so both procedures call one helper. The cost is one call site.

`/api/v1` gains one field and loses none: of the procedures above, only `trade.people` is on it (`openApiRouter`, `routers/index.ts:60`; `user` exposes `search` only).

**Lock order.** `setOpenToOffers` and the helper's every-row write take `lockTradeLists` before their `UPDATE trade_post`, as `bumpPerson` does for its multi-row update (`feed/mine.ts:106-146`). Without it, a statement misses a row a post writer inserts while it waits, and its row locks can deadlock against `writePosts`, which locks lists before rows. In web A the helper also writes the `"user"` row, and that write comes first: `UPDATE "user"`, then `lockTradeLists`, then `UPDATE trade_post`. Every writer takes `"user"` rows before anything else (`packages/api/AGENTS.md`, Cosmo links), and `anonymizeUser` takes the user row (`anonymize.ts:41`) long before `lockTradeLists` (`:95`); taking lists first would wait on it in the opposite order. The reconcile in B stays safe: its `UPDATE … FROM "user"` only reads the user row, so a helper holding that row and queued on `lists` does not block it, and the helper's row write then lands after the reconcile, from its own committed flag. Neither writes an insert, so neither touches `trade_post_number`. A row that `writePosts` deleted makes `setOpenToOffers` update nothing and answer NOT_FOUND. Both bump the owner's trade version (`bumpTradeVersions`), as Unhide does.

### 8. Feed and caches

`postRowColumns` (`services/trade/lists.ts:62-73`) gains the column, so `fetchPostRows` (`feed/entries.ts:71-79`) and the recount's row read (`matches/recount.ts:53`) carry it, and `PostRow` (`lib/trade-post-state.ts:5-16`) gains `openToOffers`, optional and read as open when absent, so the fixtures of `trade-rank.ts` and `services/moderation/report.ts` need no change. `postFromRow` (`lib/trade-posts.ts:84`) and `postOfFeedRow` (`feed/entries.ts:85`) put it on each post of `trade.people` (`loadPosts`' post, `feed/posts.ts:180`) and, through `fetchOwnPosts` (`feed/mine.ts:26`), of `trade.myPosts` (`fetchMyPosts`, `:45-84`).

No cache needs a new key. Checked 2026-12-02: `trade:person:12` (`matches/index.ts:29-47`) stores match counts and matched slugs only, and `trade:post:4` (`feed/entries.ts:184-185`) stores a list's entries only. Neither holds a post field.

Chat post cards (`fetchPostCards`, `services/trade/feed/post-cards.ts:118`) build their posts through `fetchPostRows` and `postFromRow`, so the column reaches them, but `PostCardView` does not gain `openToOffers`: a chat card is not the post block (`features/trade/post-block.tsx`, which chat may not import under the feature order), and the item and its lines show on Trade rows, the person and post pages, and Your posts only.

### 9. Strings

New `m.*` strings in `en`, `ko` (합니다체) and `ja` (full-width ？, 。 as in `en`): the composer's Want item "Open to other offers" with its Remove and Add "Open to other offers", and its lines for a closed post with and without a want list; the post's item and its two lines, which Your posts reuses; the per-post nudge; the builder's "Not on their Want" warning and lines.

- Reworded: `offer_flag_not_wanted` ("Not on their wants") to "Not on their Want", the refusal; `offer_nudge_wanted_title`, `offer_nudge_wanted_desc` and `offer_rule_turn_on` to the per-post nudge (Remove "Open to other offers" from {post}); `offer_rule_wanted_on` and `offer_rule_wanted_on_error` to the per-post save.
- Deleted: `auth_account_offers_heading`, `auth_account_only_wanted_label`, `auth_account_only_wanted_desc`, `auth_account_collection_asks_label`, `auth_account_collection_asks_desc`, and the collection-picker strings `offer_add_theirs_collection`, `offer_picker_theirs_collection_desc` and `offer_picker_theirs_collection_empty`. `offer_rule_asks_closed` stays, for a partner with no have or sale post. `nav_trade` stays (the Trade section of the site uses it).

### 10. Other changes in flight

- **`whole-post-ratio`** (`openspec/changes/whole-post-ratio/`, not edited here) ships after this change (owner, 2026-12-02); its Context and Open Question 1 read "not open to other offers" as `open_to_offers` false in that case. Once this change is live, it must read:
  - its `listed_short` check where `wantRuleOf` (Decision 4) returns the listed post's row's want list, that is when the row the asks land on (`chosen`) is closed, not inside `if (rules.onlyWantedOffers)`, which is gone; the want read it needs (`wanted`) is the second batch's, which runs only then, so an open whole post never refuses `listed_short`;
  - the row's `open_to_offers` from `partnerRowsOf` (task 5.3), which reads the partner's rows in the same first batch as its `listedPostsOf` and on the same index; the two could be one statement;
  - in the builder, the chosen post's `posts[].openToOffers` to gate Send on unmet terms, not `partnerRules.wantedOnly`, which now means case 4;
  - in the planner, its three fields beside `openToOffers` in `PostState`, `STATE_KEYS`, `lockPosts`' select and `writeStates`, both carried on the lead's `SideIntent`; its `listed` follows the lead (off once the lead is a want list) where `openToOffers` follows the row;
  - its migration generated after `trade_post_open_to_offers`, from the snapshot that holds the column; in web A, `lockPosts`' fresh read starts from `"user"` (task 2.3) and goes back to `FROM lists` in web B.
- **Multiple Want** (owner's order, 2026-11-29, after `whole-post-ratio` and post pages by number) would give a post several want sides. The item stays one per post, and a closed post's gives would be held to the union of its want lists. That change states it.
- **`trade-entries`** is live but not archived. This change's `web-trade-browse` delta adds requirements beside its delta (Sides without lists, Side settings in the composer, Description in the composer, Not on Trade in Your posts) and modifies none of the same requirements; archive `trade-entries` first.

## Alternatives considered

- **No-post offers take any give** (no rule off-post). Kept as the alternative in Open Question 1.
- **Strict for everyone** (every post takes only what's on its Want, with no item to open it). The owner considered it first and dropped it on 2026-11-23. On 2026-12-02, 42 of the 58 accepted offers to non-rule owners whose gives had not yet been delivered (72%) held a give off the post's Want (Production counts). It would block most trades people accept.
- **The item off by default** (the old switch's default inverted). Rejected for the same counts: a new post would refuse what most owners take.
- **The account switch kept as the default a new post inherits** (the backlog's open question). Rejected with Open Question 2: a second place for one rule, and new posts start open either way.
- **The item stored on a draft's post-only lists.** Rejected in Decision 3a.

## Risks / Trade-offs

- [Counters and no-post offers to the rule users change] → Under Decision 4 they stay held to the same want lists while every post of theirs stays closed. They loosen only for posts the owner opens.
- [Deploy B changes how every post looks] → Every post on Trade gains "Open to other offers" on its Want, or a line saying it takes only what's on Want, though no offer is taken or refused differently.
- [The "Not on their Want" mark adds a read to most builder sessions] → It is the mine side's existing `objektIds` read (two batches of several statements, as counters already run it), run when the picks or Offer on change, and never on a post without a want list. Deploy B's gates time it read-only on production for a heavy user.
- [The few users who rely on asks outside a post lose them (9 on 2026-12-02, up from 4)] → They can post a have or sale list. Offers already open stay.
- [A tab opened before B shows the global switch] → The save maps to every row (Decision 7). The nudge from such a tab does the same.
- [A worker built before B runs after C] → Every `trade-verifier/*` note write fails at `partyNames`. Deploy C waits until the worker rebuilt from B is live, and the floor names it.
- [Rollback from B to A loses per-post changes] → This is the stated floor. Run the drift query before rolling back, to list rows whose `open_to_offers` is not the inverse of their user's flag.
- [Deploy C locks `"user"`] → `DROP COLUMN` takes ACCESS EXCLUSIVE on a table every signed-in request reads. `lock_timeout` 3 s fails it rather than queue them, and it runs alone at a quiet time.
- [A draft forgets a removed item] → Decision 3a: Continue shows the item again, and the preview shows it before Post. Accepted by the owner, 2026-12-02.
- [A set rule with Skip owned refuses gives the owner already holds] → Decision 4. A closed one-set post takes only the set's collections its owner lacks, which is what Skip owned says; the owner turns it off on the rule to take them. Kept by the owner, 2026-12-02.
- [The off-Want share cannot be read exactly] → Production counts: a delivered collection leaves the want list, so the only clean sample is small. Task 1.1 reads it again by the same definitions.

## Migration Plan

1. Read-only baseline on production (task 1.1), just before deploy A: `only_wanted_offers` users and their rows, `allow_collection_asks` users with no have or sale post on Trade, and the share of accepted on-post offers with an off-Want give (both readings), compared with the 2026-12-02 counts.
2. Deploy A: migrate, then web A. Rows the old build wrote in A's migrate window may disagree with their user's flag until B's reconcile, and a switch toggled in the window can't be told apart (Decision 2), so the gate is a set that must not grow: once web A is live, record the ids of rows whose `open_to_offers` equals their user's `only_wanted_offers` (a disagreement, since one is the inverse of the other); re-run the query before B, and every id it lists must be in the recorded set. New rows of rule users made after web A, a draft's first Post included, are closed.
3. Deploy B: migrate the reconcile and the retire (one run, one transaction), then web B, and the worker rebuilt from B. Gates:
   - before web B, the same query lists no row;
   - before web B, the mark's read (`objektIds` with `wantList`) timed read-only on production for a heavy user with a large want list, as the 2026-11-21 incident rule asks;
   - after it, a read-only sample of the next offers to rule users: their gives fall on the offer post's want list, or the offer's post is open. Refusals leave no row, so the sample reads only sent offers.
4. Deploy C, at least 24 h after B and once the worker rebuilt from B is live: the drop migration, in a migrate run of its own.

**Rollback floor:**

- Before B: any web image at or above `trade-entries` deploy B (`eee160e2`), which production's post-only lists already require; any worker image the database already allows (`8b05487c` or later).
- Between B and C: web A (per-post changes made under B are lost, since A reads the user column); any such worker image.
- After C: web and worker from B or later. Web A reads the dropped columns through Better Auth's `additionalFields`, `offerRulesOf`, `fetchOffers`' raw SQL (`ru.only_wanted_offers`) and `lockPosts`' read, and every build before B reads them through each whole-row `select().from(user)`, `loadIdentities` included, which the worker runs. Going lower needs a migration that re-adds both columns first.

## Open Questions

**Every question is answered.** On 2026-11-23 the owner took every recommendation in Questions 1 to 7, as well as a yes to this change's `/rpc` breaks (Decision 7, with `/api/v1` gaining `posts[].openToOffers` only). Later that day the owner replaced the switch with the Want item "Open to other offers", default on (Production counts). Questions 1, 2 and 6 are restated below in the item's terms, and 3 names the inverse.

**2026-11-25:** the owner lifted this phase out of `trade-rework` to ship alone, and said: "I want to move the 'Only offers with what I want' and 'Let people ask for anything I hold' to per post". The first half is this change. The second half conflicted with the 2026-11-23 decision to remove the second switch; Question 8 asked which was meant, and on 2026-12-02 the owner kept the removal.

**2026-12-02:** refreshed against `trade-entries` deploys A and B. Decisions 3a and 3b are this refresh's answers for drafts and the new composer; the owner can change either before task 6.1 starts.

1. **Offers on no post** (counters asking only kept objekts; offers to someone with no have or sale post that name no Buy post; tabs that name no post). Today these are held to every want list on Trade while the global switch is on. **Recommend:** hold them to the want lists of the recipient's posts that are not open to other offers; if every post is open, there is no rule. For the users carried over, no post is open, so nothing loosens. The alternative is no rule off-post: simpler, but 59 non-counter and 44 counter offers on no post from 2026-11-17 to 2026-11-23 would have gone unchecked. *Answered 2026-11-23: as recommended.*
2. **Do new posts start open to other offers, carried-over users' included?** For the old switch the owner said "default off"; under the item the default is open, which is the same behaviour (no restriction). **Recommend:** yes, everywhere, including rows made by `writeList` and a draft's first Post. The composer shows the item on Want, and the post shows it. *Answered 2026-11-23: as recommended.*
3. **An open tab's `setOfferRules({ onlyWantedOffers })`.** **Recommend:** write every row of the caller's, which is what the switch meant on the page that sent it: on sets `open_to_offers = false` on every row, off sets it true. The alternative is to store nothing, which would make the old nudge do nothing. *Answered 2026-11-23: as recommended.*
4. **The collection-asks break on `/rpc`:** `theirs-collection` answers empty, `offer.create` refuses `not_listed`, `partnerRules.asksClosed` no longer reads a switch, and the session loses two fields. **Recommend:** yes. The switch was on for 27 users on 2026-12-02, but it acts only while its owner has no have or sale post on Trade, which was true for 9 of them. How many offers were collection asks could not be counted: a get item with no `list_id` also comes from a list deleted later. *Answered 2026-11-23: yes.*
5. **Account › Trade removed, and `/account/trade` redirected to the first section.** **Recommend:** yes. The page would otherwise be empty. A pointer line ("Offer rules are on each post") is the alternative. *Answered 2026-11-23: as recommended.*
6. **What a post shows**, to every viewer, signed out included: an open post shows the item "Open to other offers" on its Want; a closed post shows "Takes only what's on Want", or "Takes no objekts in offers, only a top-up" with no want list. **Recommend:** yes. Senders otherwise learn the rule only in the builder. *Answered 2026-11-23: as recommended.*
7. **One open offer per pair (decided 2026-11-16) or one per post.** **Recommend:** keep it per pair. `offer_one_open` is on the conversation, and the chat deal view assumes one open offer. One per post needs a new index and a chat model change. *Answered 2026-11-23: one open offer per pair stays.*
8. **"Let people ask for anything I hold": removed, or moved to each post?** Two readings of the owner's 2026-11-25 words:
   - **(a) Removed** (the 2026-11-23 decision): every ask comes from a post, and an offer to someone with no have or sale post asks for nothing.
   - **(b) Per post:** a post carries a second item letting people also ask for objekts its owner holds that are not in it, by serial only. It would have added a column with its own backfill from `allow_collection_asks`, the collection picker kept per post, the hidden-serial rule for such asks, and five `web-trade-offers` requirements written again.

   **Recommend (a).** The switch acts only while its owner has no have or sale post on Trade (9 of 27 users on 2026-12-02), so "per post" would be a new rule letting asks go past a post's own entries, not a move of what exists; and since `trade-entries` a post can be made from Add objekts in a minute. *Answered 2026-12-02: (a), collection asks stay removed.* Decision 5, tasks 5.2 and the collection parts of 6.3, 6.6 and 6.9 ship in deploy B as written, and deploy C drops `allow_collection_asks` with `only_wanted_offers`.

## As built

The 2026-12-02 production read is under Production counts; task 1.1 reads again before deploy A. Tasks 1.1, 3.1, 3.2, 5.7, 7.1 and 8.1 record their results here.

### Caches checked for deploy B (task 5.7, 2026-12-05)

Read in the B server code: no cache under `trade:` stores a built post, so none needs a new key. `trade:person:12` holds match counts and matched slugs, `trade:post:4` a list's entries, `trade:people-order:3` the people order, `trade:mutual-people:12`, `trade:mutual-count:10` and `trade:oneway-people:8` ids and counts, `trade:counts` and `trade:filter-slugs:1` counts and slugs, and `trade:have-lists` the viewer's own lists. `openToOffers` reaches `trade.people` and `trade.myPosts` from `fetchPostRows`, read live on every load.

### Production re-read before deploy A (task 1.1, 2026-12-05)

Read on 2026-12-05 at about 01:35 UTC, plain `SELECT`s in a read-only transaction, by the definitions of Production counts. The 2026-12-02 figure follows each in brackets.

- `only_wanted_offers` is on for 99 users (96), 92 of them posters (89), across 351 rows (324), 304 with a side on Trade (286). **351 is the baseline for task 3.2.**
- `allow_collection_asks` is on for 30 users (27), 24 of them posters (20). 9 have no have or sale post on Trade (9).
- No list sits in two rows: 0 (0).
- `trade_post` holds 2,240 rows (2,103), 1,865 with a side on Trade (1,814), of 849 owners (825). 414 lists are post-only (2).
- The 30 days to 2026-12-05: 2,923 accepted offers on a post owned by their recipient (2,713), from 395 owners (378); 2,646 with gives (2,486), from 363 owners (347). Read against each row's want list as it is today, 2,267 (86%) held an off-Want give (2,135, 86%), 382 of them on posts with no want list (364); 938 of the 5,401 gives are on the post's want list (870 of 5,163).
- Over gives no verified leg has delivered yet, to users without the rule: 43 of 62 offers (69%) held an off-Want give (42 of 58, 72%), from 32 of 49 owners, 12 on posts with no want list; 94 of their 155 gives were off it (91 of 141). To rule users: 8 of 20 (6 of 16), 3 on posts with no want list.

The undelivered reading is 69% against 72%, not far below, so posts still start open. "Accepted in the last 30 days" is read by `offer.responded_at`, and a give counts as delivered when a leg of the offer's trade from the sender with the same collection has `verified_at` set; the totals track the 2026-12-02 ones, so the definitions agree.

### Deploy A on production (task 3.2, 2026-12-05)

Main was pushed at `10a00fca`. The owner ran the migrate and pulled web A. Read on production at 01:39 UTC, plain `SELECT`s in a read-only transaction, one minute after the migration:

- `20261202051626_trade_post_open_to_offers` is recorded as migration 215, applied 2026-12-05 01:38:49 UTC.
- `trade_post` holds 2,240 rows, 351 of them closed (304 with a side on Trade). The 99 rule users own 351 rows. That is task 1.1's baseline exactly.
- **The disagreement query lists no row**: no row's `open_to_offers` equals its user's `only_wanted_offers`. The recorded set for the gate before B is empty, so any id the query lists then is new and needs explaining.
- No row was created between the migration and this read, so web A's dual-write on a new row is not yet seen on production. The re-run before B covers it.

The running web image was not inspected; that web A is live is the owner's word.

### Local proof of deploy B (task 7.1, 2026-12-05)

Run against the local `prodcopy` database and the dev server on port 3113, from the uncommitted deploy B code on `post-offer-rules-b`, with Local Test 1 (T1, linked to luveioon, 55 transferable objekts) and Local Test 2 (T2, linked to heartbreaking, 7 untransferable objekts), each signed in through `/api/auth/sign-in/email` in its own browser context. Every scenario below passed unless it says otherwise.

- **Migrations.** `db:migrate` applied `20261205020117_trade_post_open_to_offers_reconcile` and `20261205022151_retire_user_offer_rules` (131 recorded afterwards). Before and after: 2,099 rows, 324 closed, 0 disagreeing; both `user` columns still exist. `bun run check` passed.
- **Composer.** New post (Swap) shows the item on Wants. Removed, then Post: the row is closed. Edit post shows "This post will take only what's on Want." with Add, and Save without touching keeps it closed. Add, then Cancel asks "Leave without saving?", and Discard keeps it closed. Add and Save opens it; Remove and Save closes it again. Swap to Buy keeps the row's id and number and stays closed. Post again from Not on Trade shows the line and keeps it closed. A draft left with the item removed holds the item again on Continue. A Sell post without swaps shows a Want box holding only the item; removed, it shows the top-up line, and Post stays enabled.
- **Post block, signed out.** "WANT · Takes no objekts in offers, only a top-up" on a closed Sell post, "WANT · Takes only what's on Want" on a closed swap or Buy post, and "WANT · Open to other offers" once `trade.setOpenToOffers` opened it. `setOpenToOffers` answers 200 for one's own post, 404 for another user's and 401 signed out.
- **Your posts.** On Trade: "Updated now · Takes only what's on Want"; a closed Sell post with no want list reads "Takes no objekts in offers, only a top-up"; an open post adds nothing. Off Trade: "Rules 1 · Takes only what's on Want". A draft row adds nothing.
- **Builder lock.** T1 to T2, whose posts were `#P-001` "doubles" (closed, Want: YeJoon A26 105Z), `#P-002` "spares" (open, Want: DoHun A26 302Z), `#P-003` "oneset" (closed, Want: only a rule for idntt Autumn26 Basic) and `#P-004` "extras" (a Sell post, closed, no want list). On doubles, the give picker's "Only what they want" was on and disabled and listed only YeJoon A26 105Z; on spares it was off and free.
- **Marks.** With gives YeJoon A26 105Z, DoHun A26 302Z and DoHun W26 101Z: on spares the two off its Want carried the warning "Not on their Want" and Send stayed enabled; on doubles the two off its Want were refused ("2 can't be offered", Remove them) and Send was disabled; on oneset YeJoon A26 105Z passed while DoHun A26 302Z (not Basic) and DoHun W26 101Z were refused; on extras all three were refused under "#P-004 has no want list…". The offer sent on spares with all three gives (the warnings) was stored on row 1002819.
- **Server refusals.** `offer.create` on doubles giving DoHun W26 101Z, on oneset giving DoHun A26 302Z, and on extras giving YeJoon A26 105Z were each refused `not_wanted` naming the token. An offer naming no post (case 4) giving JuHo Su26 225Z was refused `not_wanted`; giving YeJoon A26 104Z, which oneset's rule wants, was sent.
- **Counters.** T2 asked T1 for DoHun W26 101Z (from T1's Sell post) for a top-up. T1's counter builder held it under You give with no mark although no closed post of T2's wants it, with Send enabled, under the line "heartbreaking only takes objekts on their want lists." and the picker locked to what the closed posts want (it listed YeJoon A26 104Z through oneset's rule). With every post of T2's open, the lock lifted and an off-Want give carried no mark. **Not sent:** a counter of an offer that gives no objekts is refused `not_open` by `offer.create` (`counteredGives`, `packages/api/src/services/offer/picker/shared.ts:114`, inner-joins give items, so `kept` is null at `services/offer/index.ts:159`). The code is the same on `main`, so it is not this change's; T2 holds only untransferable objekts, so no counter with gives could be built. Case 4 on a counter is proven in the builder and by the no-post `offer.create` above, and in the server by 5.1's tests.
- **Nudge.** T2 declined the spares offer holding off-Want gives. After the undo window the notice read "Remove “Open to other offers” from #P-002?" and set `offer-rule-only-wanted-nudge` in the context's `web:notices`. Remove closed spares only ("#P-002 now takes only what's on Want"); doubles, oneset and extras stayed as they were. The notice names `offer.post.name`, the lead list's name, which for a post-only side is the label `#P-002`, not the post's optional name "spares".
- **Account.** `/account/trade` lands on `/account/general`; the account menu has no Trade entry.
- **Older tabs.** As T2: `user.setOfferRules({ onlyWantedOffers: true, allowCollectionAsks: true })` closed all four rows, `false` opened all four, and `user.updateAccount` with the account's own name and settings did the same both ways. `{ allowCollectionAsks: true, multiPostAsks: false }` was accepted and changed nothing. The `user` columns stayed false throughout. Signed out, `setOfferRules` answered 401 and changed no row.
- **Unlisted asks.** To a local user with no lists, a specific ask and an any-copy ask were both refused `not_listed`, with no conversation, offer or message written. A collection entry (inserted by SQL, since `list.addToList` skips an unowned token on a have list) on spares' have list did not let T1 ask a token of that collection held elsewhere: refused `not_listed`.

Restored afterwards: conversation 13289 deleted with its five offers (18663 to 18667), items, messages and members; T1's and T2's nine offer notifications deleted; their six `trade_post` rows and nine lists deleted (with entries and rules); the collection entry deleted; `user_address` 7164342 and 279199 set back to unlinked with their former `linked_at` and `is_default` false; T1's `trade_post_number` set back to 4 and T2's row deleted. Both accounts signed out (0 sessions). The table is back at 2,099 rows, 324 closed, 0 disagreeing.

### Local proof of deploy A (task 3.1, 2026-12-02)

Run against the local `prodcopy` database (a scrubbed copy of production from 2026-12-02, with `trade-entries` deploy A) and the dev server on port 3200, from the uncommitted deploy A code on `post-offer-rules-a`. Every bullet passed.

- **Migration.** `db:migrate` applied only `20261202051626_trade_post_open_to_offers`: 128 migrations recorded afterwards, that one last. The read-only check found 2,099 rows, 324 of them closed, all belonging to the 89 users who have `only_wanted_offers` on, and 0 rows whose `open_to_offers` equals their user's flag. That matches the production counts.
- **Account › Trade switch.** Turning it on for `localtest1` set the user flag, and the check still found 0 disagreeing rows. With three rows in place later, turning it off from the page opened all three rows in the same write, again with 0 disagreeing.
- **`user.updateAccount`.** A scratch `/rpc` call with `onlyWantedOffers: true`, sending the account's existing name and settings, closed all three rows. A second call with `false` opened them again. The check found 0 disagreeing rows each time.
- **First list of a user with no list.** With the rule on and no list, a want list was created with `discoverable: true` through `list.create`, as an open tab would send it. The list form no longer offers Show on Trade, since `trade-entries`. The new row (number 1) was closed, so `lockPosts`' user-first read reached a person with no list.
- **Draft in the composer, then Post.** As the rule user: Swap, Add objekts on Has (one owned objekt), Add rule on Wants, then Post. The new row (number 2) was closed.
- **Swap to Buy.** Edit post, Buy (the composer asks to remove Has), then Save. Row 2 kept its id and number, was re-led to its want list, and stayed closed. The post-only have list was deleted with no row of its own.
- **Unpairing a closed existing post.** Two shelf lists were paired through `trade.savePost` with shelf slugs and `replaces`, as an old tab would send it, giving row 1 (have lead, want list) closed. That post was then edited as Buy with only the want list. Row 1 was re-led to the want list, and the dropped have lead was parked in a new off-Trade row (number 3). Both rows were closed.
  - The explicit `unpair: true` path behaved as designed. Without the flag it was refused (`trade_post_list_paired`). With it, the post was saved, and the freed want list, being off Trade with no partner, got no row.
  - For a rule user, inheriting the old row's value and falling back to `defaultOpenToOffers` both give a closed row, so this proof cannot tell the two apart. The unit and model tests (2.1, 2.2) cover that difference.
- **A post by any other user.** With the switch off, a Buy post made in the composer (number 4) was open.
- **Cleanup through the app.** One draft (a Buy post left before Post) was removed with Your posts' Delete post. Posts 2 and 4 were removed with Edit post › Delete post. The three shelf lists were removed with the list menu's Delete. `localtest1` was left with 0 lists, rows, entries and linked addresses, and `only_wanted_offers` back at false. The table returned to 2,099 rows, 324 closed, 0 disagreeing.
- **Drift script.** It read "in step" with 0 drift. Its informational line still lists 28 offers on a list that leads a row with no post id. Those offers were already in the copy and are unrelated to this proof.

Profile for the Has side. The address named for the proof already had an unlinked `user_address` row, and the address column is unique, so no new row could be inserted for it. That row's `user_id`, `linked_at` and `is_default` were set to link `localtest1`, then restored to null, null and false at the end. No `address_link_event` row was written. No bugs were found.

### Review of deploy B (2026-12-05)

An independent review of the whole deploy B diff found no offer taken or refused wrongly on the server, and the deploy safe in the planned order (migrate, web B, worker). Fixed after it, checked by lint, typecheck, tests and the web build, not in the browser:

- **The composer's item on a new post.** It read its starting value from the list the page opened on, so a shelf list picked later, leading a closed row of its own, showed "Open to other offers" while Post kept the row closed. It now reads the lead picked now, and a new post always sends the value shown (`composer/page.tsx`). Edit post still sends only a change.
- **`savePost` and a kept lead.** A Swap that names only a paired want list keeps its partner as the lead, with no intent of its own, so the planner dropped `openToOffers`. `savePost` now writes the row in that case (`services/trade/post.ts`).

Left for later, each real and none in this change's scope:

- Your posts says "Takes only what's on Want" for a closed post whose want list is empty, where the post block says it takes only a top-up: `trade.myPosts` carries no counts for a list.
- Countering an offer that gives no objekts is refused `not_open` (`counteredGives`, `services/offer/picker/shared.ts`, unchanged from before this change). Closed posts with no want list take money only, so such offers become more common.
- "Offer on" and the decline nudge name a post by its label, not its optional name (`services/offer/view.ts` reads the lead list's name).

**For task 8.1:** the reconcile must never run after web B is live. Web B stops writing `user.only_wanted_offers`, so a reconcile run later would reset every post to the stale account flag. If the migrate fails on its 3 s lock timeout, rerun it before deploying web B, never after.

### Deploy B on production (tasks 7.2 and 8.1, 2026-12-07)

Main was pushed at `77ce2d61`. Every read below ran in a read-only transaction.

**Gates before the migrate (about 05:30 UTC):**

- The disagreement query listed no row. `trade_post` held 2,375 rows, 388 of them closed; 105 users had `only_wanted_offers` on.
- The mark's read, timed for the linked address holding the most objekts (6,102) against the largest want list on Trade (11,625 collections). The want-list read (`wantListOf`) took 7.4 ms. The objekt read took 15 ms cold and 3.7 ms warm with 10 picks, and 4.2 ms with 50, with 10 to 20 ms of planning for the 11,625-value list. The plan is an index scan on `idx_objekt_owner_received_id` and a nested loop into `collection` by primary key, with row estimates matching. The statement was rebuilt by hand from `ownedQuery` (same tables, filters, order and limit), not captured from the app.

**After the owner ran the migrate and pulled web B (read at 05:42 UTC):**

- Migrations 217 (`trade_post_open_to_offers_reconcile`) and 218 (`retire_user_offer_rules`) are recorded. The table still holds 2,375 rows, 388 closed, none differing from its user's old flag, so the reconcile changed no row. Both `user` columns still exist.
- Sentry shows no unresolved issue first seen in the three hours before 05:45 UTC.

**Task 7.2, the builder on production, signed in as the owner's account. No offer was sent.**

- Post page, signed out: a closed post with no want list reads "Takes no objekts in offers, only a top-up", and a closed post with a want list reads "Takes only what's on Want".
- Closed post with no want list (post 2 of the owner of post 1000952): the give side has no Add button and says the post takes no objekts and a top-up can be offered.
- Closed post with a want list (post 1000952): the line names the post's want list, and in the picker "Only what they want" is on and disabled.
- Open post (1003119): one objekt off the post's Want was picked in the form. The line says the post is open to other offers but may decline objekts not on Want, and the pick carries "Not on their Want". The picker's switch is off and free.
- Not reached: the refusal mark and the Send of a refused give. The account holds nothing on post 1000952's want list, the lock stops any other pick, and no user on production has both an open and a closed post on Trade, so "Offer on" could not be switched from one to the other. That path is proven locally only (task 7.1), and 7.2 stays unticked.

**Still owed for 8.1:** the worker rebuilt on the VPS from `77ce2d61` (not confirmed here), and the read-only sample of the next offers to rule users. Deploy C waits for the worker and for at least 24 h after B.

### Task 7.2 finished on production (2026-12-22)

Read-only verified, signed in as the owner's account, on web `b74a117e`. No offer was sent: production holds no offer from the account, and none to the recipient, in the two hours around the pass.

- Production now has 125 users with both an open and a closed post on Trade. The pass used one of them: an open have post (1004222) with a want list, and a closed have post (1000747) whose want list holds 4 entries.
- Offer on the open post: the picker's "Only what they want" started on and could be turned off. With it off, one objekt off the post's Want was picked. The line said the recipient is open to other offers on this post but may decline objekts not on their Want, the pick carried "Not on their Want" as a warning, and Send stayed enabled.
- Offer on changed to the closed post, with the pick kept: the line reads that the recipient only takes objekts on the want list of that post. The card is outlined and marked "Not on their Want" as refused. You give's banner reads "1 can't be offered", with Remove them. Send is disabled, and the footer reads "Remove the objekts that can't be offered." This is the request boundary: a disabled Send sends nothing.
- The picker on the closed post: "Only what they want" is on and disabled, and it lists nothing, as the account holds nothing on that want list.
- Offer on changed back to the open post: the banner went away, the mark returned to a warning, the warning line came back, and Send was enabled again.
- The pick was removed and the tab closed without sending.

### Offer sample for task 8.1 (2026-12-22)

Read-only, on production's main and indexer databases. The worker on the VPS runs `b74a117` (read 2026-12-22), a build later than B, so that part of 8.1 holds.

The sample came 15 days after B, not with the next offers, and the database keeps no time for either change that moves the answer: a post's `open_to_offers` (the per-post nudge closes a post right after its owner declines an unwanted offer) and a want entry's removal (rule expansion, remove-on-receive, a removal by hand and the worker's drain all delete rows without touching `lists.updated_at`). So it reads today's posts and want lists, and it can't settle each offer on its own.

- All offers since web B went live (05:42 UTC on 2026-12-07) on a post with a want list, the share whose gives include one not on that want list today. Accepted offers are left out of the comparison, since remove-on-receive takes a received collection off the Want: they miss at 70 to 82% in every group, open posts included.

  | Post today | Offers with gives, not accepted | With a give off the Want |
  | --- | --- | --- |
  | Open | 2,770 | 41.5% |
  | Closed since B (created before B, its owner's old flag on, closed now) | 694 | 17.4% |
  | Closed later | 315 | 47.9% |

  Posts closed later miss at about the open rate, as offers that came while they were still open would. Posts closed since B miss at well under half of it.
- Posts closed since B, every offer not accepted (counters included): 715 offers with gives, 129 with a give off today's Want. The server's exemption for what the recipient asked for in an open offer in the same conversation (`counteredAsks`) clears 7 of them, leaving 122 offers and 193 gives. For 155 of those gives, the recipient now holds a copy of that collection received after the offer, which takes it off a remove-on-receive Want. That clears 97 offers entirely.
- 25 offers (3.5% of the 715) keep a give that nothing above explains: 16 declined, 4 countered, 3 withdrawn and 2 cancelled, none still open. Their ids: 21391, 21440, 21678, 21746, 21788, 22078, 22247, 22323, 22354, 23024, 23170, 23180, 23227, 23551, 23766, 24006, 24104, 24196, 24524, 24544, 25777, 26074, 26442, 26885 and 27018. A post opened and closed again, or an entry removed by hand, after the offer would each produce this, and neither leaves a trace. Settling them would take request logs from the time, which the redeploys have since dropped, or a refused send on production, which is a write and was not tried.
- Reading: consistent with the server holding offers to closed posts, not proof for each offer. The web build blocks Send on a closed post's unwanted give (task 7.2), and web A blocked the same gives under the old account flag, so an offer that slipped past would have needed a client other than the site.
