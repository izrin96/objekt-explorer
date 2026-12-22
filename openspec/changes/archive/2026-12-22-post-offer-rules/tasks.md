These rules hold for every task:

- **Git.** No task commits, pushes or uses `git stash`. A checkpoint is a WIP commit, made only with the owner's approval.
- **Production.** The root `.env` is production, and every local run uses `.env.local`.
  - A production read runs only with the owner's go-ahead for that run. It uses `PGOPTIONS='-c default_transaction_read_only=on'` (or `set default_transaction_read_only = on` first) and never prints a connection string or secret.
  - Production migrations and deploys are the owner's.
- **Local data.** Applying a migration to the local database, and each local test row (a list, a post, an offer), needs the owner's approval for that action. A mutation against production is verified up to the request boundary and recorded as "read-only verified".
- **"Checks pass"** means lint, typecheck and build for the touched package:
  - for `@repo/api` and `@repo/db`: `bun run lint --filter=<pkg>`, `bun run typecheck --filter=<pkg>` and `bun run build --filter=web`, which bundles them;
  - for `web`: `bun run lint --filter=web`, `bun run typecheck --filter=web` and `bun run build --filter=web`.
- **Tests** cover pure modules only, never the database.
- **`.tsx` changes** load `vercel-react-best-practices` first (the hook requires it).
- **Comments** state only a non-obvious why.
- **Open Questions 1 to 7** in design.md were answered by the owner on 2026-11-23, every recommendation taken, and later that day the owner replaced the switch with the Want item "Open to other offers", default on (design Decision 1). **Open Question 8** was answered on 2026-12-02: "Let people ask for anything I hold" stays removed, as the tasks specify. Decisions 3a and 3b (drafts, where the item sits) are the 2026-12-02 refresh's; the owner may change them before 6.1 starts.
- Line numbers are as of 2026-12-02 (`9013430b`). Read the code before trusting one.

Part A (groups 1 to 3) ships as deploy A. Part B (groups 4 to 8) is written after A is live and ships as deploy B. Part C (group 9) ships at least 24 h after B, once the worker rebuilt from B is live.

## 1. Baseline, column and migration A

- [x] 1.1 With the owner's go-ahead, just before deploy A, re-read on production, read-only, the counts design.md quotes from 2026-12-02 (Production counts), by the same definitions: `only_wanted_offers` users, how many are posters and their row count; `allow_collection_asks` users and how many have no have or sale post on Trade; lists in two rows; and, for the last 30 days, accepted offers on a post owned by their recipient with gives, how many held a give off the row's want list read as it is today, and the same over gives no verified trade leg has delivered yet. Record them with the date in design.md under "As built". The row count is the baseline for task 3.2. If the undelivered reading has fallen far below 72%, tell the owner before going on: it is the reason posts start open.
- [x] 1.2 In `packages/db/src/schema.ts` `tradePost` (`:268`), add `openToOffers: boolean("open_to_offers").notNull().default(true)`, with a one-line doc comment: the Want item "Open to other offers"; false holds gives to the post's want side. Extend the table's doc comment (`:259-266`) with one clause naming it. Checks pass for `@repo/db`.
- [x] 1.3 From `packages/db`, run `bun run db:generate --name trade_post_open_to_offers` (drizzle-kit 1.0.0-rc.6; the snapshot is version 10). Confirm that `migration.sql` holds only the `ADD COLUMN`, then add by hand:
  - at the top, `SELECT set_config('lock_timeout', '3s', true);`, with the comment `20261124163756_drop_multi_post_asks` gives for it;
  - after the `ADD COLUMN`, the backfill from design Decision 2, with a comment saying that the live build still writes only `user`, so `trade_post_open_to_offers_reconcile` runs it again.

  Verify by reading that the snapshot diff adds only that column and that nothing touches `trade_post_number_fill`.

## 2. Dual-write (web A)

- [x] 2.1 In `packages/api/src/lib/trade-post-rows.ts`, add `openToOffers` to `PostState` (`:11-19`) and `STATE_KEYS` (`:276-284`), and `openToOffers?: boolean` to `SideIntent` (`:291-299`), read only from the intent of a row's lead. Make `rowStateOf` (`:405-472`) give each row its value by design Decision 3: the lead's intent when it carries one; else a surviving row's own value; a merge's surviving row, found through `planned.moves` (`from` → `to`, `movesOf`, `:175-205`), closed when either row was closed; a row inserted for a list that leaves another row inherits through `sideBefore` (`:412-422`); a new `defaultOpenToOffers` input to `planPostChange` (`:481`; A: the inverse of the user's flag; B: true) covers any other insert. Lists in `removed` get no row. In `trade-post-rows.test.ts`, add one case per bullet of Decision 3, including a lead in `removed` (the row survives under its want list with its value) and a first Post with no value. Verify that `bun test packages/api/src/lib/trade-post-rows.test.ts` passes.
- [x] 2.2 In `trade-post-rows.model.test.ts`, store each row's `openToOffers` and assert Decision 3 after every write. A random `openToOffers` goes on a lead's intent at a low rate. Break the inherit step on purpose once, confirm the model test fails, then restore it. Verify that the test passes.
- [x] 2.3 In `packages/api/src/services/list/shared.ts`:
  - `lockPosts`' fresh read (`:93-113`) also reads each row's `open_to_offers` and the user's `only_wanted_offers`, in the same statement. It reads `FROM lists LEFT JOIN trade_post` today, so a person with no have, sale or want list gets no row back: a first `writeList` (`services/list/create.ts:156`, its `lockPosts` at `:163`) would lose the flag. Start the statement from the user's row instead (`FROM "user" u LEFT JOIN lists ON lists.user_id = u.id AND lists.list_type IN ('have', 'want', 'sale') LEFT JOIN trade_post …`, a plain read, no lock): the list filters move from `WHERE` into the `ON`, or the user-only row is dropped again. Skip the null list in the mapping (`:115-123`), and return the flag beside `bumpAt`;
  - `writePosts` (`:220-263`) passes `defaultOpenToOffers: NOT flag` to `planPostChange`. Its writes need no edit of their own: `writeStates` (`:149-174`) gains the column in its `UPDATE … FROM unnest(…)` through `PostState`, and the insert (`:252-260`) spreads `state`.

  Every caller of `writePosts` (`savePost`, `takeDownPost`, `deletePost`, `writeList` through `startSide` too, `deleteList`) gets the flag through `lockPosts`; confirm by reading that none builds a `LockedPosts` another way. Checks pass for `@repo/api`.
- [x] 2.4 In `services/account/user.ts`, move `setOfferRules`' write (`:52-61`) into one helper. Whenever `onlyWantedOffers` is sent, it runs one transaction, in the lock order of design Decision 7: `UPDATE "user"` (the user's flags), then `lockTradeLists`, then `UPDATE trade_post SET open_to_offers = NOT $flag WHERE user_id = $userId`. `setOfferRules` calls it, and so does `updateAccount` (`:34-50`) for the two offer-rule keys its input takes (`updateAccountInputSchema` extends `offerRulesInputSchema`, `schemas/user.ts:54-65`), writing its other fields in the same `UPDATE "user"`. Without `onlyWantedOffers`, both write as today. Reads stay on `user`. Checks pass for `@repo/api`.

## 3. Local proof and deploy A

- [x] 3.1 With approval, apply migration A locally. Run a read-only scratch query: every row's `open_to_offers` is the inverse of its user's `only_wanted_offers`. Then, with approval for each local row:
  - toggle the switch on Account › Trade and re-run the query;
  - send `user.updateAccount` with `onlyWantedOffers` from a scratch call and re-run the query;
  - as a rule user (`only_wanted_offers` on), make a draft in the composer (Add objekts on Has, Add rule on Wants) and Post it: the new row is closed;
  - as that user, Edit post, switch Swap to Buy and Save (the have list goes as `removed`): the row keeps its number and stays closed;
  - create the first list of a user with no list, with Show on Trade, as a rule user, and confirm its row is closed;
  - unpair a closed existing post and confirm both rows are closed;
  - create a post as any other user and confirm it is open;
  - Delete post on the proof posts and drafts, and confirm the drift script reads 0.

  Record the results in design.md under "As built".
- [x] 3.2 Owner: push, CI, migrate, web A. Then a read-only gate on production (design.md Migration Plan, step 2): once web A is live, record the ids the disagreement query lists (rows whose `open_to_offers` equals their user's `only_wanted_offers`: rows the old build wrote in A's migrate window, which B's reconcile fixes); re-run it before B, and every id must be in the recorded set. The count of closed rows matches task 1.1's baseline, any difference explained by user writes since. A user with no have, sale or want list who flips the switch while creating a first list can leave one disagreeing row (`lockPosts` reads the flag before the switch's transaction commits); B's reconcile fixes it, so a new id from such a user is explained, not an alarm. Record it in design.md under "As built".

## 4. Reconcile migration

- [x] 4.1 Run `bun run db:generate --custom --name trade_post_open_to_offers_reconcile`, holding `lock_timeout` 3 s, `LOCK TABLE lists IN EXCLUSIVE MODE` (design Decision 2, with the comment `20261120085525_trade_post_state_reconcile` gives for that lock) and `UPDATE trade_post p SET open_to_offers = NOT u.only_wanted_offers FROM "user" u WHERE u.id = p.user_id AND p.open_to_offers IS DISTINCT FROM (NOT u.only_wanted_offers)`. Verify by reading.

## 5. Server: the rule on the post

- [x] 5.1 In `lib/offer-recipient-rules.ts`, add the pure `wantRuleOf(check, rows)` of design Decision 4: from `givesRuleOf`'s `check` (`GivesCheck`, `:241`) and the partner's rows (`id`, `leadListId`, `wantListId`, `leadOnTrade`, `wantOnTrade`, `openToOffers`), the want list ids gives are held to, `"none"`, or null (an open holding row, or no closed row in case 4). It finds the holding row by `check.row`, else by the list `check.post` or `check.want` names in either column. Update `offer-recipient-rules.test.ts` to the scenarios of the `web-trade-offers` delta's Recipients who take only what they want, one test each, plus the three rowless checks: an old tab's `post` slug, an offer naming no post that asks from a have post, and a named Buy post with an ask. Verify that `bun test packages/api/src/lib/offer-recipient-rules.test.ts` passes.
- [x] 5.2 Collection asks (design Decision 5; comes before 5.3, which then no longer needs `rules.allowCollectionAsks`):
  - in `createOffer`, delete the no-lists branch: `collectionAddrs` (`index.ts:195`), its `refusedCollectionAsks` block (`:206-219`), and its cases in `checkItems`' `holders` and `getScope` (`:241-252`);
  - keep `refusedCollectionAsks` on `byCollection` asks (`:196-205`), passed `[...partnerAddresses]`: move `const partnerAddresses = addresses.get(partnerId)!` (`:234`) above it, so the extra `collectionAddresses` read goes. Keep `services/offer/collection.ts`, `collectionAskAllowed` and their tests;
  - in `placeAsks` (`lib/offer-recipient-rules.ts:132`), drop the `hasLists` guard (`:154`) so any ask that matches no entry and is not kept is refused `not_listed`; delete `closedCollectionAsks` (`:99-105`) with its tests (`offer-recipient-rules.test.ts:143-166`), and `placeAsks`' `allowCollectionAsks` input with the call site's (`index.ts:166`);
  - in `offerCandidates` (`picker/index.ts:78-88`), side `theirs-collection` answers `candidatesPage({ listed: false })` without reading the partner's rules, and `sidePage`'s branch for it (`:104-106`) goes; delete `theirCollectionPage`, `keptObjekts` and `keptCollections` (`picker/theirs.ts:379-470`), then `collectionAddresses` (`core.ts:400-407`), which nothing reads any more.

  Update the `placeAsks` tests for an unlisted ask to a recipient with no lists. Checks pass for `@repo/api`.
- [x] 5.3 In `services/offer/core.ts` and `services/offer/index.ts` (design Decision 4):
  - in `createOffer`'s first batch (`index.ts:133-148`), one statement reading `(id, lead_list_id, want_list_id, lead_on_trade, want_on_trade, open_to_offers)` for every `trade_post` row the partner owns takes `offerRulesOf`'s place; put the read in `core.ts` as `partnerRowsOf`, since 5.4 reuses it. `offerRulesOf` stays until 5.4 removes its last caller, `partnerRulesOf`;
  - after `givesRuleOf` (`:171-177`), `wantRuleOf` decides in memory, replacing `if (rules.onlyWantedOffers)` (`:179`);
  - only when it returns want list ids, the existing second batch (`:182-189`) runs: `counteredAsks` beside `wantListWantedAmong` for one list, or `wantedOn` over the closed rows' want lists for case 4 (export it from `picker/shared.ts`, `:204`, or add a `wantListsWantedAmong(ids, slugs)` there; it stays two statements in sequence). `createOffer` then calls neither `wantedAmong` nor `postWantedAmong`. A null from the want read means no objekts in cases 1 to 3 and any give in case 4, as today.

  Confirm by reading that the first batch still has ten entries and that no `await` is added before `checkMessageRate` (`:268`). Checks pass for `@repo/api`.
- [x] 5.4 Partner rules, posts and the mine picker (design Decision 6), in `services/offer/picker/`:
  - `partnerRulesOf` (`index.ts:117-129`) reads `partnerRowsOf` (5.3) in place of `offerRulesOf`; it sets `asksClosed` from "no have or sale post on Trade" alone, `wantedOnly` from "some row on Trade is closed", and `wantsOnTrade` from whether the want lists of the closed rows, on Trade, hold an entry (`wantedOn` over those lists, in place of `wantedAmong(partnerId, [])`). Then delete `offerRulesOf` (`core.ts:409-418`), which nothing reads any more;
  - `postChoices` (`theirs.ts:263-305`) selects `openToOffers: tradePost.openToOffers` beside `postId`, and `PartnerPost` (`schemas/offer.ts:313`) gains `openToOffers: boolean`;
  - `pickerNarrowingSchema` (`schemas/offer.ts:240`) gains `wantedOnly: z.boolean().optional()`; with `matchOnly`, no `wantList` and `wantedOnly`, `mineCandidates` (`mine.ts:96`) keeps to the want slugs of the closed rows' want lists on Trade, in place of `wantSlugsOf(partnerId, true)` (`:113`).

  State in the PR that an open tab sends no `wantedOnly` and validates. Checks pass for `@repo/api`.
- [x] 5.5 The offer view (`services/offer/view.ts`, design Decision 6):
  - in `fetchOffers`' hydrate (`:73-119`), select `o.post_id`, and replace `rule_suggestable` (`:87-90`) with the per-post test on the row it already joins (`op`, `:114`): `op.user_id = o.to_user_id AND op.open_to_offers` and a want side on Trade with an entry (`op.want_list_id`'s list while `op.want_on_trade`, or the lead while it is a want list and `op.lead_on_trade`). Drop `JOIN "user" ru` (`:117`);
  - `toOfferView` (`:179`) puts `id: row.post_id` on `post`, and `offerViewSchema`'s `post` (`schemas/offer.ts:380`) gains `id: z.number().nullable().optional()`;
  - `suggestsWantedOnly` (`:144-149`) keeps its shape.

  Checks pass for `@repo/api`.
- [x] 5.6 Write paths:
  - `savePostInputSchema` (`schemas/trade.ts:327-339`) gains `openToOffers: z.boolean().optional()`, beside `description`; `savePost` (`services/trade/post.ts:36`) takes it out of the choice as it takes `description` (`:38`) and puts it on `plan.lead`'s side intent (`:79-84`), design Decision 3;
  - add `trade.setOpenToOffers` (`authed`, `{ postId, openToOffers }`; design Decision 7) in `routers/trade.ts`, rate-limited by `limitPostWrites` (`:85`) as `savePost` is, and a service in `services/trade/post.ts` that runs one transaction, `lockTradeLists` then `UPDATE trade_post SET open_to_offers = $2 WHERE id = $1 AND user_id = $3`, answers NOT_FOUND when no row changed, and then calls `bumpTradeVersions([userId])`;
  - the helper of 2.4 writes only every row's `open_to_offers` (the inverse of `onlyWantedOffers`), under `lockTradeLists`, and no user column, so `user.setOfferRules` and `user.updateAccount` both keep `onlyWantedOffers` that way, and then calls `bumpTradeVersions([userId])`, as `setOpenToOffers` does (design Decision 7); web A's helper leaves the bump out, since nothing reads the column yet;
  - `allowCollectionAsks` leaves `offerRulesInputSchema`, and so `updateAccountInputSchema`: Zod strips the unknown key, so an open tab's input still validates, as `multiPostAsks` is already stripped;
  - `lockPosts` stops reading `only_wanted_offers` (back to `FROM lists`), and `writePosts` passes `defaultOpenToOffers: true`.

  Update `schemas/user.test.ts`. State in the PR what an open tab sends to each input and confirm that it validates (`packages/api/AGENTS.md`, `/rpc` stays compatible). Checks pass for `@repo/api`.
- [x] 5.7 Feed, Your posts and the composer's seed (design Decisions 3a, 3b and 8):
  - `postRowColumns` (`services/trade/lists.ts:62-73`) gains `openToOffers`, `PostRow` (`lib/trade-post-state.ts:5-16`) gains `openToOffers?: boolean` (absent reads as open), and `postFromRow` (`lib/trade-posts.ts:84`) and `postOfFeedRow` (`feed/entries.ts:85`) carry it on `Post`; the output objects are written out field by field, so add `openToOffers` to `loadPosts`' post (`feed/posts.ts:180`) for `trade.people` (`feedPostSchema`, `schemas/trade.ts:223`, with an OpenAPI description) and to `fetchMyPosts`' (`feed/mine.ts:57-83`) for `trade.myPosts`;
  - `fetchMyDrafts` (`feed/drafts.ts:27-41`) selects `tp.open_to_offers`; `DraftRow` (`lib/trade-drafts.ts:6-22`) and `NotPosted` (`:24-38`) carry it, the row's for an item with a number and null for a draft; update `trade-drafts.test.ts`;
  - `fetchOwnedLists` (`services/list/read.ts:192-237`) reads `openToOffers` in the `postLed` and `postWanted` relations (`pairWith`, `:87-90`) and returns it on own lists only, beside `postOnly` (`:231`), null for a list in no row; `ownListSchema` (`schemas/list.ts:100-103`) and `PlanList` (`schemas/trade-post.ts:166-175`) gain it as optional. Confirm by reading that `pairWith`'s other readers (`listWith`, `:100`) output no new field.

  Chat post cards (`fetchPostCards`) keep `PostCardView` as it is. No cache key changes (Decision 8 records the check); confirm by reading that no new cache under `trade:` stores a built post, and record that in design.md under "As built". Checks pass for `@repo/api`.
- [x] 5.8 Docs: in `packages/api/docs/offers.md`, rewrite The recipient's offer rules (the per-post Want item "Open to other offers", case 4 over closed posts, `partnerRowsOf`, the builder's "Not on their Want" read, no collection asks, `setOfferRules` for open tabs) and the two bullets of Where a get item comes from that name `allow_collection_asks`, `collectionAddresses` and the `theirs-collection` grid read. Add `open_to_offers` to the row-state sentences of `packages/api/docs/trade.md`, Trade posts (carried on the lead's intent, kept by a surviving row, closed on a merge, a draft's first Post open unless sent). Verify by reading that no sentence still names `user.only_wanted_offers` or `allow_collection_asks` as live.

## 6. Web

- [x] 6.1 Composer (design Decisions 3a and 3b; `features/trade/composer/`):
  - `page.tsx` holds the item in page state, as it holds the description (`typed`, `:86-92`): null until the owner changes it, seeded from the plan lists' `openToOffers` for the list the post's lead is (Edit post, Post again), else held (New post, Continue). Post sends `openToOffers` only when it changed (`:278-288`);
  - the preview (`preview.tsx`) shows the item on Wants, started or not (`UnstartedSide` `:286`, `PickedSide` `:388`), with Remove; once removed, the line for a closed post (with no want list, or Wants not started: no objekts, only a top-up) and Add "Open to other offers". `previewSides` (`preview-sides.ts`) gives a Sell post without Also open to swaps a Wants entry that shows only the item, with no Add objekts, Copy or Add rule. `side-settings.tsx` and the settings column hold nothing about it;
  - `picksChanged` (`link.ts:94-106`) counts the item, so leaving warns; update `link.test.ts`, and `preview-sides.test.ts` for the Sell entry.

  Checks pass for `web`.
- [x] 6.2 Post block (`features/trade/post-block.tsx`, `post-side.tsx`, `post-side-strip.tsx`, and the person and post pages): draw the item "Open to other offers" or one of the two lines of `web-trade-browse` Offer rule shown on a post, on the Want side, which a post with no want list shows for them too. A post-only Want side reads its role alone, as it does today. Checks pass for `web`.
- [x] 6.3 Builder (`features/offers/builder/post-choice.ts`, `form.tsx`):
  - `giveRule` (`post-choice.ts:230`) reads the chosen post's `openToOffers` (a closed post locks; `Post` gains it from `posts[]`), and case 4 reads `partnerRules.wantedOnly`; its `"all"` reads `partnerRules.wantsOnTrade`, now case 4's set;
  - while `giveRule` is `"all"`, You give's picker sends `wantedOnly: true` with `matchOnly` (`offer-picker-grids.tsx`, `queries.ts`);
  - the "Not on their Want" mark (design Decision 6): a query beside `myObjektsOptions` sends the give picks as `objektIds` with the post's `wantList` (or `matchOnly` and `wantedOnly` in case 4 with a rule), and no query on a post without a want list; a pure `giveMarks` in `post-choice.ts` takes its answer and the countered offer's asks, and gives a warning on an open post and a refusal on a closed one, never to a give the recipient asked for in the countered offer; a refusal disables Send;
  - the "Add from {name}'s collection" picker goes, and the no-lists state stays. `GetSource`'s `"collection"` (`features/offers/get-source.ts`, from `partnerLists === false`) is also what marks a partner with no have or sale list: `form.tsx` reads it for the closed You get and `offer_rule_asks_closed` (`:340`, `:438`). Rename it `"none"`, keep those two cases (`asksClosed` is now always true there), and drop its `THEIR_TEXT` entry and the strings it names, with `get-source.test.ts`. `theirCollectionOptions` (`queries.ts:110`), its grid (`offer-picker-grids.tsx:369`) and `offer-picker.tsx`'s collection branch (`:181`) go, since no Add button opens them.

  Update the `post-choice` tests for the scenarios "Setting off", "Counter asking for nothing new", "Warning on an open post", "Gives already on the side", "Counter keeps a give they asked for" and "A post for one set". Checks pass for `web`.
- [x] 6.4 The nudge (`features/offers/wanted-rule.ts`, called from `offer-body.tsx:96`) names the post (`offer.post.name`) and calls `trade.setOpenToOffers({ postId: offer.post.id, openToOffers: false })` in place of `user.setOfferRules`; with no `post.id` (a server from before, or a deleted post), it shows nothing. It keeps its once-per-browser mark (`WANTED_RULE_NUDGE`, `:10`). Checks pass for `web`.
- [x] 6.5 Account:
  - delete `features/account/sections/trade.tsx`;
  - remove its entry from `account-nav.tsx` (`:37`) and `TradePanel` from `panels.tsx` (`:60-66`, with its import);
  - make `routes/(container)/account/trade.tsx` redirect in `beforeLoad` to `/account/general`, the first section.

  Checks pass for `web`.
- [x] 6.6 Strings (design Decision 9): add the new messages in `apps/web/messages/en.json`, `ko.json` (합니다체) and `ja.json` (full-width ？; 。 as in `en`); reword `offer_flag_not_wanted`, `offer_nudge_wanted_title`, `offer_nudge_wanted_desc`, `offer_rule_turn_on`, `offer_rule_wanted_on` and `offer_rule_wanted_on_error`; delete `auth_account_offers_heading`, `auth_account_only_wanted_label`, `auth_account_only_wanted_desc`, `auth_account_collection_asks_label`, `auth_account_collection_asks_desc`, `offer_add_theirs_collection`, `offer_picker_theirs_collection_desc` and `offer_picker_theirs_collection_empty`, in all three. Run `bun run paraglide:compile` from `apps/web`. Checks pass for `web`.
- [x] 6.7 Your posts (`features/trade/my-posts.tsx`, design Decision 3b): `MyPostRow`'s `details` (`:268-275`) and `NotPostedRow` (`:401`, for an item with a number) add the closed post's line from the post's `openToOffers`; an open post and a draft add nothing. Checks pass for `web`.
- [x] 6.8 Docs: update the Offer builder section of `apps/web/docs/offers.md` (per-post `giveRule`, the "Not on their Want" mark, no collection picker, per-post nudge) and the Post composer section of `apps/web/docs/trade.md` (the Want item in the preview, page state sent with Post only when changed, a draft's item not stored). Verify by reading.
- [x] 6.9 Now that groups 5 and 6 leave no reader, remove `onlyWantedOffers` and `allowCollectionAsks` from `packages/db/src/auth-schema.ts` (`:24-25`), and their `additionalFields` from `packages/api/src/services/account/auth.ts` (`:159-172`). Run `bun run db:generate --name retire_user_offer_rules`, and replace its SQL with a no-op comment, as in `20261024135516_retire_privacy_columns`. Verify that the snapshot drops both columns and the SQL drops nothing. Verify that `grep -rn "onlyWantedOffers\|allowCollectionAsks\|only_wanted_offers\|allow_collection_asks" packages/api/src packages/db/src apps/web/src apps/worker/src` finds no `allowCollectionAsks` and no snake_case name, and `onlyWantedOffers` only in `offerRulesInputSchema` (`schemas/user.ts`, which `updateAccountInputSchema` extends), its test, and the helper of 2.4 in `services/account/user.ts`. Checks pass for `@repo/db`, `@repo/api` and `web`.
- [x] 6.10 In `packages/db/AGENTS.md`, Migrations run before the deploy: after the sentence on `user.multi_post_asks`, add that `user.only_wanted_offers` and `allow_collection_asks` are kept the same way (`NOT NULL DEFAULT false`, so Better Auth's insert of a user without them works) since `retire_user_offer_rules`, until `drop_user_offer_rules` drops them.

## 7. Local proof B

- [x] 7.1 With approval, apply migrations B locally, and run `bun run check`. Then, against the local database, through the dev server and `browser-testing-with-devtools`, cover every scenario of the five deltas:
  - the composer's Want item on a new post, a draft left and continued, a Sell post without Wants, Edit post and Post again keeping it, Swap to Buy keeping it, and the item and the post lines signed out;
  - Your posts' line for a closed post, on Trade and taken off;
  - the builder lock following Offer on, the "Not on their Want" warning on an open post and refusal on a closed one, no mark on a counter's give the recipient asked for, case 4 on a counter, and a closed post whose Want is only a set rule;
  - the per-post nudge, `/account/trade` redirecting, the account menu without Trade, and old-tab `setOfferRules` and `updateAccount` calls writing every row;
  - an unlisted ask to a recipient with no lists refused, and a token reached through a collection entry but held elsewhere refused as unlisted.

  Record each scenario with its result in design.md under "As built".
- [x] 7.2 Against production, read-only: open the builder on a closed post of a rule user and confirm the lock, the line and the refusal mark, and on an open post the warning mark. Verify the Send of a refused give up to the request boundary, and record it as "read-only verified".

## 8. Deploy B

- [x] 8.1 Owner: push, CI, migrate (reconcile and retire, one run), then web B, then rebuild and restart the worker on the VPS from the B commit (CI builds no worker image). Before web B, read-only gates: the disagreement query lists no row, and the mark's read is timed for a heavy user (design.md Migration Plan, step 3). After it, a sample of the next offers to rule users (design.md Migration Plan, step 3), and Sentry shows no new issue. Record both in design.md under "As built", with the worker image's commit.

## 9. Drop and docs (deploy C)

- [x] 9.1 No earlier than 24 h after web B is live, and only once the worker rebuilt from B or later is live (the owner confirms its image commit), as `drop_contract_columns` waited for web and the worker both (`packages/db/AGENTS.md`): run `bun run db:generate --custom --name drop_user_offer_rules`, holding a comment on why (the `"user"` ACCESS EXCLUSIVE, as `20261124163756_drop_multi_post_asks` words it), `SELECT set_config('lock_timeout', '3s', true);` and `ALTER TABLE "user" DROP COLUMN IF EXISTS "only_wanted_offers", DROP COLUMN IF EXISTS "allow_collection_asks";`. Owner: migrate, in a run of its own, with no other pending migration (drizzle runs every pending folder in one transaction). Afterwards, confirm read-only on production that the columns are gone. Checks pass for `@repo/db`.
- [x] 9.2 Update `design/backlog.md`: remove "Offer rules per post", now shipped, and mark "Trade only within the same set" answered by this change. Update the `AGENTS.md` files this change alters:
  - `packages/db/AGENTS.md`: the two user columns are dropped (replace 6.10's sentence), and Trade posts gains `open_to_offers` and the rollback floor (no web or worker build older than B after C: web A reads the dropped columns through Better Auth, `offerRulesOf`, `fetchOffers` and `lockPosts`, and every older build through `loadIdentities`);
  - `packages/api/AGENTS.md`, `apps/web/AGENTS.md` and `apps/worker/AGENTS.md`: nothing changes beyond the docs groups 5 and 6 updated. Confirm by reading, and say so in the PR.

  Checks pass for every touched package.

  As done (2026-12-22): the backlog edits are made. `packages/db/AGENTS.md` was deleted in `3d51bf1a` (2026-12-10, the agent-text pruning), so its bullet is dropped; the rollback floor stays in design.md (Rollback floor) and nowhere else. The other three `AGENTS.md` files name neither the dropped columns nor the offer rule, so they need no change. No package was touched, so no package checks apply.

## Workflow follow-up

- Archive this change once deploy C is live, after `trade-entries` is archived (design Decision 10).
